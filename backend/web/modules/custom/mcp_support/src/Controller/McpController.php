<?php

namespace Drupal\mcp_support\Controller;

use Drupal\Core\Controller\ControllerBase;
use Drupal\node\Entity\Node;
use Drupal\user\Entity\User;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;

/**
 * Controller for MCP API endpoints.
 */
class McpController extends ControllerBase {

  /**
   * Returns the status of the MCP API.
   */
  public function status() {
    return new JsonResponse([
      'status' => 'ok',
      'version' => '1.0.0',
      'application' => 'Innovación Alimentaria',
      'protocol' => 'mcp',
      'endpoints' => [
        'status' => '/api/mcp/status',
        'schema' => '/api/mcp/schema',
        'entities' => '/api/mcp/entities/{entity_type}',
        'jsonapi' => '/jsonapi',
      ],
    ]);
  }

  /**
   * Returns the schema information for the application.
   */
  public function schema() {
    $roles = [
      'administrador_sistema' => 'System Administrator',
      'gestor' => 'Gestor/Administrador Medio',
      'regente' => 'Regente (Ingeniero de Alimentos)',
      'supervisor' => 'Supervisor',
      'operario' => 'Operario',
    ];

    $content_types = [
      'registro_limpieza' => 'Registro de Limpieza y Desinfección',
      'norma_procedimiento' => 'Norma y Procedimiento',
      'reporte_calidad' => 'Reporte de Calidad',
      'registro_temperatura' => 'Registro de Temperatura',
    ];

    return new JsonResponse([
      'application' => 'Innovación Alimentaria',
      'description' => 'Sistema de gestión de calidad e inocuidad alimentaria',
      'user_hierarchy' => $roles,
      'content_types' => $content_types,
      'permissions' => [
        'create_content' => 'Create content',
        'edit_content' => 'Edit content',
        'view_content' => 'View content',
        'manage_users' => 'Manage users',
        'export_data' => 'Export data',
      ],
    ]);
  }

  /**
   * Returns entities of a specific type.
   */
  public function entities($entity_type, Request $request) {
    $entity_storage = \Drupal::entityTypeManager()->getStorage($entity_type);
    $entities = $entity_storage->loadMultiple();

    $data = [];
    foreach ($entities as $entity) {
      $data[] = [
        'id' => $entity->id(),
        'uuid' => $entity->uuid(),
        'label' => $entity->label(),
        'type' => $entity->getEntityTypeId(),
        'bundle' => $entity->bundle(),
      ];
    }

    return new JsonResponse([
      'entity_type' => $entity_type,
      'count' => count($data),
      'data' => $data,
    ]);
  }

  /**
   * Returns users with their roles for the gestor management.
   */
  public function users() {
    $current_user = \Drupal::currentUser();
    
    // Check if user has permission (for now, any authenticated user)
    if ($current_user->isAnonymous()) {
      return new JsonResponse(['error' => 'Access denied'], 403);
    }

    $user_storage = \Drupal::entityTypeManager()->getStorage('user');
    
    // Load all users except anonymous (uid > 0)
    $query = $user_storage->getQuery()
      ->condition('uid', 0, '>')
      ->accessCheck(FALSE);

    // Filter by creator if current user is gestor (not admin)
    $user_roles = $current_user->getRoles();
    if (in_array('gestor', $user_roles) && !in_array('administrator', $user_roles)) {
      $query->condition('field_created_by', $current_user->id());
    }

    $uids = $query->execute();
    $users = $user_storage->loadMultiple($uids);

    $data = [];
    foreach ($users as $user) {
      $roles = array_diff($user->getRoles(), ['authenticated']);
      $primary_role = empty($roles) ? 'authenticated' : reset($roles);

      // Get assigned sede information
      $assigned_sede = null;
      if ($user->hasField('field_assigned_sede') && !$user->get('field_assigned_sede')->isEmpty()) {
        $sede_ref = $user->get('field_assigned_sede')->entity;
        if ($sede_ref) {
          $assigned_sede = [
            'id' => $sede_ref->id(),
            'name' => $sede_ref->getTitle(),
            'codigo' => $sede_ref->hasField('field_sede_codigo') && !$sede_ref->get('field_sede_codigo')->isEmpty()
              ? $sede_ref->get('field_sede_codigo')->value : ''
          ];
        }
      }

      $data[] = [
        'id' => $user->id(),
        'uuid' => $user->uuid(),
        'name' => $user->getDisplayName(),
        'email' => $user->getEmail(),
        'role' => $primary_role,
        'roles' => $roles,
        'isActive' => $user->isActive(),
        'assignedSede' => $assigned_sede,
        'createdBy' => $user->hasField('field_created_by') && !$user->get('field_created_by')->isEmpty()
          ? $user->get('field_created_by')->target_id : null,
        'createdAt' => date('c', $user->getCreatedTime()),
        'updatedAt' => date('c', $user->getChangedTime()),
        'lastAccess' => $user->getLastAccessedTime() ? date('c', $user->getLastAccessedTime()) : null,
      ];
    }

    return new JsonResponse([
      'count' => count($data),
      'users' => $data,
    ]);
  }

  /**
   * Returns sedes for the gestor management.
   */
  public function sedes() {
    $current_user = \Drupal::currentUser();

    if ($current_user->isAnonymous()) {
      return new JsonResponse(['error' => 'Access denied'], 403);
    }

    $node_storage = \Drupal::entityTypeManager()->getStorage('node');

    $query = $node_storage->getQuery()
      ->condition('type', 'sede')
      ->condition('status', 1)
      ->accessCheck(FALSE);

    // Filter by creator if current user is gestor (not admin)
    $user_roles = $current_user->getRoles();
    if (in_array('gestor', $user_roles) && !in_array('administrator', $user_roles)) {
      $query->condition('field_created_by', $current_user->id());
    }

    $nids = $query->execute();
    $sedes = $node_storage->loadMultiple($nids);

    $data = [];
    foreach ($sedes as $sede) {
      // Count users assigned to this sede
      $user_query = \Drupal::entityTypeManager()->getStorage('user')->getQuery()
        ->condition('uid', 0, '>')
        ->condition('field_assigned_sede', $sede->id())
        ->accessCheck(FALSE);
      $assigned_user_count = count($user_query->execute());

      $data[] = [
        'id' => $sede->id(),
        'uuid' => $sede->uuid(),
        'name' => $sede->getTitle(),
        'codigo' => $sede->hasField('field_sede_codigo') && !$sede->get('field_sede_codigo')->isEmpty()
          ? $sede->get('field_sede_codigo')->value : '',
        'direccion' => $sede->hasField('field_sede_direccion') && !$sede->get('field_sede_direccion')->isEmpty()
          ? $sede->get('field_sede_direccion')->value : '',
        'telefono' => $sede->hasField('field_sede_telefono') && !$sede->get('field_sede_telefono')->isEmpty()
          ? $sede->get('field_sede_telefono')->value : '',
        'logo' => $sede->hasField('field_sede_logo') && !$sede->get('field_sede_logo')->isEmpty()
          ? file_create_url($sede->get('field_sede_logo')->entity->getFileUri()) : null,
        'userCount' => $assigned_user_count,
        'createdBy' => $sede->hasField('field_created_by') && !$sede->get('field_created_by')->isEmpty()
          ? $sede->get('field_created_by')->target_id : $sede->getOwnerId(),
        'createdAt' => date('c', $sede->getCreatedTime()),
        'updatedAt' => date('c', $sede->getChangedTime()),
      ];
    }

    return new JsonResponse([
      'count' => count($data),
      'sedes' => $data,
    ]);
  }

  /**
   * Create a new sede.
   */
  public function createSede(Request $request) {
    $current_user = \Drupal::currentUser();

    if ($current_user->isAnonymous()) {
      return new JsonResponse(['error' => 'Access denied'], 403);
    }
    $data = json_decode($request->getContent(), TRUE);

    if (empty($data['name']) || empty($data['codigo'])) {
      return new JsonResponse(['error' => 'Name and codigo are required'], 400);
    }

    try {
      $node = Node::create([
        'type' => 'sede',
        'title' => $data['name'],
        'field_sede_codigo' => $data['codigo'],
        'field_sede_direccion' => $data['direccion'] ?? '',
        'field_sede_telefono' => $data['telefono'] ?? '',
        'field_created_by' => $current_user->id(), // Track who created it
        'uid' => $current_user->id(),
        'status' => 1,
      ]);

      $node->save();

      return new JsonResponse([
        'success' => true,
        'sede' => [
          'id' => $node->id(),
          'uuid' => $node->uuid(),
          'name' => $node->getTitle(),
          'codigo' => $data['codigo'],
          'direccion' => $data['direccion'] ?? '',
          'telefono' => $data['telefono'] ?? '',
          'logo' => null, // Logo can be uploaded later via PUT
          'createdAt' => date('c', $node->getCreatedTime()),
          'updatedAt' => date('c', $node->getChangedTime()),
        ]
      ]);
    } catch (\Exception $e) {
      return new JsonResponse(['error' => 'Failed to create sede: ' . $e->getMessage()], 500);
    }
  }

  /**
   * Get, update or delete a sede by ID.
   */
  public function sedeById($id, Request $request) {
    $current_user = \Drupal::currentUser();

    if ($current_user->isAnonymous()) {
      return new JsonResponse(['error' => 'Access denied'], 403);
    }

    $node = Node::load($id);
    if (!$node || $node->getType() !== 'sede') {
      return new JsonResponse(['error' => 'Sede not found'], 404);
    }

    // Handle different HTTP methods
    if ($request->isMethod('GET')) {
      return new JsonResponse([
        'sede' => [
          'id' => $node->id(),
          'uuid' => $node->uuid(),
          'name' => $node->getTitle(),
          'codigo' => $node->hasField('field_sede_codigo') && !$node->get('field_sede_codigo')->isEmpty()
            ? $node->get('field_sede_codigo')->value : '',
          'direccion' => $node->hasField('field_sede_direccion') && !$node->get('field_sede_direccion')->isEmpty()
            ? $node->get('field_sede_direccion')->value : '',
          'telefono' => $node->hasField('field_sede_telefono') && !$node->get('field_sede_telefono')->isEmpty()
            ? $node->get('field_sede_telefono')->value : '',
          'logo' => $node->hasField('field_sede_logo') && !$node->get('field_sede_logo')->isEmpty()
            ? file_create_url($node->get('field_sede_logo')->entity->getFileUri()) : null,
          'createdAt' => date('c', $node->getCreatedTime()),
          'updatedAt' => date('c', $node->getChangedTime()),
        ]
      ]);
    }

    // Handle PUT for updating sede
    if ($request->isMethod('PUT')) {
      $data = json_decode($request->getContent(), TRUE);

      if (empty($data['name']) || empty($data['codigo'])) {
        return new JsonResponse(['error' => 'Name and codigo are required'], 400);
      }

      try {
        $node->setTitle($data['name']);
        if ($node->hasField('field_sede_codigo')) {
          $node->set('field_sede_codigo', $data['codigo']);
        }
        if ($node->hasField('field_sede_direccion')) {
          $node->set('field_sede_direccion', $data['direccion'] ?? '');
        }
        if ($node->hasField('field_sede_telefono')) {
          $node->set('field_sede_telefono', $data['telefono'] ?? '');
        }
        $node->save();

        return new JsonResponse([
          'success' => true,
          'sede' => [
            'id' => $node->id(),
            'uuid' => $node->uuid(),
            'name' => $node->getTitle(),
            'codigo' => $node->hasField('field_sede_codigo') && !$node->get('field_sede_codigo')->isEmpty()
              ? $node->get('field_sede_codigo')->value : '',
            'direccion' => $node->hasField('field_sede_direccion') && !$node->get('field_sede_direccion')->isEmpty()
              ? $node->get('field_sede_direccion')->value : '',
            'telefono' => $node->hasField('field_sede_telefono') && !$node->get('field_sede_telefono')->isEmpty()
              ? $node->get('field_sede_telefono')->value : '',
            'logo' => $node->hasField('field_sede_logo') && !$node->get('field_sede_logo')->isEmpty()
              ? file_create_url($node->get('field_sede_logo')->entity->getFileUri()) : null,
            'createdAt' => date('c', $node->getCreatedTime()),
            'updatedAt' => date('c', $node->getChangedTime()),
          ]
        ]);
      } catch (\Exception $e) {
        return new JsonResponse(['error' => 'Failed to update sede: ' . $e->getMessage()], 500);
      }
    }

    // Handle DELETE for soft deleting sede
    if ($request->isMethod('DELETE')) {
      $data = json_decode($request->getContent(), TRUE);

      // Verify password
      if (empty($data['password'])) {
        return new JsonResponse(['error' => 'Password confirmation is required'], 400);
      }

      // Check current user password
      $current_user_entity = User::load($current_user->id());
      $password_checker = \Drupal::service('password');
      if (!$password_checker->check($data['password'], $current_user_entity->getPassword())) {
        return new JsonResponse(['error' => 'Invalid password'], 401);
      }

      try {
        // Soft delete: unpublish instead of actually deleting
        $node->setUnpublished();
        $node->save();

        return new JsonResponse(['success' => true, 'message' => 'Sede deleted successfully']);
      } catch (\Exception $e) {
        return new JsonResponse(['error' => 'Failed to delete sede: ' . $e->getMessage()], 500);
      }
    }

    return new JsonResponse(['error' => 'Method not implemented'], 501);
  }

  /**
   * Create a new user (regente).
   */
  public function createUser(Request $request) {
    $current_user = \Drupal::currentUser();

    if ($current_user->isAnonymous()) {
      return new JsonResponse(['error' => 'Access denied'], 403);
    }

    $data = json_decode($request->getContent(), TRUE);

    if (empty($data['name']) || empty($data['email']) || empty($data['password'])) {
      return new JsonResponse(['error' => 'Name, email and password are required'], 400);
    }

    try {
      // Check if user already exists
      $existing_users = \Drupal::entityTypeManager()
        ->getStorage('user')
        ->loadByProperties(['mail' => $data['email']]);

      if (!empty($existing_users)) {
        return new JsonResponse(['error' => 'User with this email already exists'], 409);
      }

      $user = User::create([
        'name' => $data['username'] ?? $data['name'],
        'mail' => $data['email'],
        'pass' => $data['password'],
        'status' => 1,
        'roles' => [$data['role'] ?? 'regente'],
      ]);

      // Set custom fields
      if (!empty($data['assigned_sede'])) {
        $user->set('field_assigned_sede', $data['assigned_sede']);
      }
      $user->set('field_created_by', $current_user->id());

      $user->save();

      $roles = array_diff($user->getRoles(), ['authenticated']);
      $primary_role = empty($roles) ? 'authenticated' : reset($roles);

      return new JsonResponse([
        'success' => true,
        'user' => [
          'id' => $user->id(),
          'uuid' => $user->uuid(),
          'name' => $user->getDisplayName(),
          'email' => $user->getEmail(),
          'role' => $primary_role,
          'isActive' => $user->isActive(),
          'createdAt' => date('c', $user->getCreatedTime()),
          'updatedAt' => date('c', $user->getChangedTime()),
        ]
      ]);
    } catch (\Exception $e) {
      return new JsonResponse(['error' => 'Failed to create user: ' . $e->getMessage()], 500);
    }
  }

  /**
   * Get, update or delete a user by ID.
   */
  public function userById($id, Request $request) {
    $current_user = \Drupal::currentUser();

    if ($current_user->isAnonymous()) {
      return new JsonResponse(['error' => 'Access denied'], 403);
    }

    $user = User::load($id);
    if (!$user || $user->id() == 0) {
      return new JsonResponse(['error' => 'User not found'], 404);
    }

    // Handle different HTTP methods
    if ($request->isMethod('GET')) {
      $roles = array_diff($user->getRoles(), ['authenticated']);
      $primary_role = empty($roles) ? 'authenticated' : reset($roles);

      // Get assigned sede information
      $assigned_sede = null;
      if ($user->hasField('field_assigned_sede') && !$user->get('field_assigned_sede')->isEmpty()) {
        $sede_ref = $user->get('field_assigned_sede')->entity;
        if ($sede_ref) {
          $assigned_sede = [
            'id' => $sede_ref->id(),
            'name' => $sede_ref->getTitle(),
            'codigo' => $sede_ref->hasField('field_sede_codigo') && !$sede_ref->get('field_sede_codigo')->isEmpty()
              ? $sede_ref->get('field_sede_codigo')->value : ''
          ];
        }
      }

      return new JsonResponse([
        'user' => [
          'id' => $user->id(),
          'uuid' => $user->uuid(),
          'name' => $user->getDisplayName(),
          'email' => $user->getEmail(),
          'role' => $primary_role,
          'roles' => $roles,
          'isActive' => $user->isActive(),
          'assignedSede' => $assigned_sede,
          'createdBy' => $user->hasField('field_created_by') && !$user->get('field_created_by')->isEmpty()
            ? $user->get('field_created_by')->target_id : null,
          'createdAt' => date('c', $user->getCreatedTime()),
          'updatedAt' => date('c', $user->getChangedTime()),
          'lastAccess' => $user->getLastAccessedTime() ? date('c', $user->getLastAccessedTime()) : null,
        ]
      ]);
    }

    // Handle PUT for updating user
    if ($request->isMethod('PUT')) {
      $data = json_decode($request->getContent(), TRUE);

      try {
        if (!empty($data['name'])) {
          // For Drupal users, update the username (machine name)
          $user->set('name', $data['name']);
        }
        if (!empty($data['email'])) {
          $user->setEmail($data['email']);
        }
        if (!empty($data['password'])) {
          $user->setPassword($data['password']);
        }
        // Handle assigned_sede field
        if (isset($data['assigned_sede'])) {
          if ($data['assigned_sede'] === null || $data['assigned_sede'] === '') {
            $user->set('field_assigned_sede', null);
          } else {
            $user->set('field_assigned_sede', $data['assigned_sede']);
          }
        }
        // Handle user status (active/blocked)
        if (isset($data['isActive'])) {
          if ($data['isActive']) {
            $user->activate();
          } else {
            $user->block();
          }
        }

        $user->save();

        $roles = array_diff($user->getRoles(), ['authenticated']);
        $primary_role = empty($roles) ? 'authenticated' : reset($roles);

        return new JsonResponse([
          'success' => true,
          'user' => [
            'id' => $user->id(),
            'uuid' => $user->uuid(),
            'name' => $user->getDisplayName(),
            'email' => $user->getEmail(),
            'role' => $primary_role,
            'isActive' => $user->isActive(),
            'createdAt' => date('c', $user->getCreatedTime()),
            'updatedAt' => date('c', $user->getChangedTime()),
          ]
        ]);
      } catch (\Exception $e) {
        return new JsonResponse(['error' => 'Failed to update user: ' . $e->getMessage()], 500);
      }
    }

    // Handle DELETE for soft deleting user
    if ($request->isMethod('DELETE')) {
      $data = json_decode($request->getContent(), TRUE);

      // Verify password
      if (empty($data['password'])) {
        return new JsonResponse(['error' => 'Password confirmation is required'], 400);
      }

      // Check current user password
      $current_user_entity = User::load($current_user->id());
      $password_checker = \Drupal::service('password');
      if (!$password_checker->check($data['password'], $current_user_entity->getPassword())) {
        return new JsonResponse(['error' => 'Invalid password'], 401);
      }

      try {
        // Soft delete: deactivate user instead of actually deleting
        $user->block();
        $user->save();

        return new JsonResponse(['success' => true, 'message' => 'User deleted successfully']);
      } catch (\Exception $e) {
        return new JsonResponse(['error' => 'Failed to delete user: ' . $e->getMessage()], 500);
      }
    }

    return new JsonResponse(['error' => 'Method not implemented'], 501);
  }

  /**
   * Get supervisors created by the current regente.
   */
  public function getSupervisors() {
    $current_user = \Drupal::currentUser();

    if ($current_user->isAnonymous()) {
      return new JsonResponse(['error' => 'Access denied'], 403);
    }

    // Get current user entity to check role and assigned sedes
    $current_user_entity = User::load($current_user->id());
    $user_roles = $current_user_entity->getRoles();

    // Only regentes can access this endpoint
    if (!in_array('regente', $user_roles)) {
      return new JsonResponse(['error' => 'Access denied - regente role required'], 403);
    }

    // Get regente's assigned sedes
    $assigned_sedes = [];
    if ($current_user_entity->hasField('field_assigned_sede') && !$current_user_entity->get('field_assigned_sede')->isEmpty()) {
      foreach ($current_user_entity->get('field_assigned_sede') as $sede_ref) {
        if ($sede_ref->target_id) {
          $assigned_sedes[] = $sede_ref->target_id;
        }
      }
    }

    try {
      // Get all supervisors created by this regente
      $query = \Drupal::entityTypeManager()
        ->getStorage('user')
        ->getQuery()
        ->accessCheck(TRUE)
        ->condition('roles', 'supervisor')
        ->condition('field_created_by', $current_user->id());

      $supervisor_ids = $query->execute();
      $supervisors = User::loadMultiple($supervisor_ids);

      $supervisor_data = [];
      foreach ($supervisors as $supervisor) {
        // Get assigned sede information
        $assigned_sede_info = null;
        if ($supervisor->hasField('field_assigned_sede') && !$supervisor->get('field_assigned_sede')->isEmpty()) {
          $sede_id = $supervisor->get('field_assigned_sede')->target_id;
          if ($sede_id) {
            $sede_node = \Drupal::entityTypeManager()->getStorage('node')->load($sede_id);
            if ($sede_node) {
              $assigned_sede_info = [
                'id' => $sede_node->id(),
                'name' => $sede_node->getTitle(),
                'codigo' => $sede_node->hasField('field_sede_codigo') && !$sede_node->get('field_sede_codigo')->isEmpty()
                  ? $sede_node->get('field_sede_codigo')->value : ''
              ];
            }
          }
        }

        // Count operarios under this supervisor
        $operario_query = \Drupal::entityTypeManager()
          ->getStorage('user')
          ->getQuery()
          ->accessCheck(TRUE)
          ->condition('roles', 'operario')
          ->condition('field_created_by', $supervisor->id());
        $operario_count = count($operario_query->execute());

        $supervisor_data[] = [
          'id' => $supervisor->id(),
          'uuid' => $supervisor->uuid(),
          'name' => $supervisor->getDisplayName(),
          'email' => $supervisor->getEmail(),
          'phone' => '', // TODO: Add phone field if needed
          'isActive' => $supervisor->isActive(),
          'assignedSede' => $assigned_sede_info,
          'operatorCount' => $operario_count,
          'createdAt' => date('c', $supervisor->getCreatedTime()),
          'updatedAt' => date('c', $supervisor->getChangedTime()),
          'lastLogin' => $supervisor->getLastLoginTime() ? date('c', $supervisor->getLastLoginTime()) : null,
        ];
      }

      return new JsonResponse([
        'count' => count($supervisor_data),
        'supervisors' => $supervisor_data,
        'regenteSedes' => $assigned_sedes
      ]);

    } catch (\Exception $e) {
      return new JsonResponse(['error' => 'Failed to fetch supervisors: ' . $e->getMessage()], 500);
    }
  }

  /**
   * Create a new supervisor under the current regente.
   */
  public function createSupervisor(Request $request) {
    $current_user = \Drupal::currentUser();

    if ($current_user->isAnonymous()) {
      return new JsonResponse(['error' => 'Access denied'], 403);
    }

    // Get current user entity to check role
    $current_user_entity = User::load($current_user->id());
    $user_roles = $current_user_entity->getRoles();

    // Only regentes can create supervisors
    if (!in_array('regente', $user_roles)) {
      return new JsonResponse(['error' => 'Access denied - regente role required'], 403);
    }

    $data = json_decode($request->getContent(), TRUE);

    if (empty($data['name']) || empty($data['email']) || empty($data['password'])) {
      return new JsonResponse(['error' => 'Name, email and password are required'], 400);
    }

    try {
      // Check if user already exists
      $existing_users = \Drupal::entityTypeManager()
        ->getStorage('user')
        ->loadByProperties(['mail' => $data['email']]);

      if (!empty($existing_users)) {
        return new JsonResponse(['error' => 'User with this email already exists'], 409);
      }

      // Validate that assigned sede belongs to this regente
      if (!empty($data['assigned_sede'])) {
        $regente_sedes = [];
        if ($current_user_entity->hasField('field_assigned_sede') && !$current_user_entity->get('field_assigned_sede')->isEmpty()) {
          foreach ($current_user_entity->get('field_assigned_sede') as $sede_ref) {
            if ($sede_ref->target_id) {
              $regente_sedes[] = $sede_ref->target_id;
            }
          }
        }

        if (!in_array($data['assigned_sede'], $regente_sedes)) {
          return new JsonResponse(['error' => 'Cannot assign supervisor to sede not assigned to you'], 403);
        }
      }

      $supervisor = User::create([
        'name' => $data['username'] ?? strtolower(str_replace(' ', '.', $data['name'])),
        'mail' => $data['email'],
        'pass' => $data['password'],
        'status' => 1,
        'roles' => ['supervisor'],
      ]);

      // Set custom fields
      if (!empty($data['assigned_sede'])) {
        $supervisor->set('field_assigned_sede', $data['assigned_sede']);
      }
      $supervisor->set('field_created_by', $current_user->id());

      $supervisor->save();

      return new JsonResponse([
        'success' => true,
        'supervisor' => [
          'id' => $supervisor->id(),
          'uuid' => $supervisor->uuid(),
          'name' => $supervisor->getDisplayName(),
          'email' => $supervisor->getEmail(),
          'role' => 'supervisor',
          'isActive' => $supervisor->isActive(),
          'createdAt' => date('c', $supervisor->getCreatedTime()),
          'updatedAt' => date('c', $supervisor->getChangedTime()),
        ]
      ]);
    } catch (\Exception $e) {
      return new JsonResponse(['error' => 'Failed to create supervisor: ' . $e->getMessage()], 500);
    }
  }

  /**
   * Get documents accessible by current user.
   */
  public function getDocuments() {
    $current_user = \Drupal::currentUser();
    $user_roles = $current_user->getRoles();

    if (!$current_user->isAuthenticated()) {
      return new JsonResponse(['error' => 'Authentication required'], 401);
    }

    try {
      $query = \Drupal::entityTypeManager()
        ->getStorage('node')
        ->getQuery()
        ->accessCheck(TRUE)
        ->condition('type', 'documento')
        ->condition('status', 1);

      // Filter based on user role
      if (in_array('gestor', $user_roles) || in_array('regente', $user_roles)) {
        // Gestores and regentes can see documents they created
        $query->condition('field_created_by', $current_user->id());
      } elseif (in_array('supervisor', $user_roles)) {
        // Supervisors can see documents assigned to them
        $query->condition('field_supervisor_access', $current_user->id());
      } elseif (in_array('operario', $user_roles)) {
        // Operarios can see documents where operator_access is true and their supervisor has access
        $current_user_entity = User::load($current_user->id());
        $supervisor_id = null;

        if ($current_user_entity->hasField('field_created_by') && !$current_user_entity->get('field_created_by')->isEmpty()) {
          $supervisor_id = $current_user_entity->get('field_created_by')->target_id;
        }

        if ($supervisor_id) {
          $group = $query->orConditionGroup()
            ->condition('field_supervisor_access', $supervisor_id)
            ->condition('field_operator_access', 1);
          $query->condition($group);
        } else {
          // Operario without supervisor can't see any documents
          $query->condition('nid', 0); // This will return no results
        }
      } else {
        // Other roles can't see documents
        $query->condition('nid', 0); // This will return no results
      }

      $nids = $query->execute();
      $documents = [];

      foreach ($nids as $nid) {
        $node = Node::load($nid);
        if ($node) {
          $created_by = null;
          if ($node->hasField('field_created_by') && !$node->get('field_created_by')->isEmpty()) {
            $created_by_user = $node->get('field_created_by')->entity;
            if ($created_by_user) {
              $created_by = [
                'id' => $created_by_user->id(),
                'name' => $created_by_user->getDisplayName(),
              ];
            }
          }

          $supervisor_access = [];
          if ($node->hasField('field_supervisor_access') && !$node->get('field_supervisor_access')->isEmpty()) {
            foreach ($node->get('field_supervisor_access') as $supervisor_ref) {
              if ($supervisor_ref->entity) {
                $supervisor_access[] = [
                  'id' => $supervisor_ref->entity->id(),
                  'name' => $supervisor_ref->entity->getDisplayName(),
                ];
              }
            }
          }

          $attachments = [];
          if ($node->hasField('field_document_attachments') && !$node->get('field_document_attachments')->isEmpty()) {
            foreach ($node->get('field_document_attachments') as $file_ref) {
              if ($file_ref->entity) {
                $attachments[] = [
                  'id' => $file_ref->entity->id(),
                  'filename' => $file_ref->entity->getFilename(),
                  'url' => $file_ref->entity->createFileUrl(),
                  'size' => $file_ref->entity->getSize(),
                ];
              }
            }
          }

          $documents[] = [
            'id' => $node->id(),
            'uuid' => $node->uuid(),
            'title' => $node->getTitle(),
            'body' => $node->hasField('field_document_body') ? $node->get('field_document_body')->value : '',
            'operatorAccess' => $node->hasField('field_operator_access') ? (bool)$node->get('field_operator_access')->value : false,
            'createdBy' => $created_by,
            'supervisorAccess' => $supervisor_access,
            'attachments' => $attachments,
            'createdAt' => date('c', $node->getCreatedTime()),
            'updatedAt' => date('c', $node->getChangedTime()),
          ];
        }
      }

      return new JsonResponse([
        'count' => count($documents),
        'documents' => $documents,
      ]);
    } catch (\Exception $e) {
      return new JsonResponse(['error' => 'Failed to fetch documents: ' . $e->getMessage()], 500);
    }
  }

  /**
   * Create a new document.
   */
  public function createDocument(Request $request) {
    $current_user = \Drupal::currentUser();
    $user_roles = $current_user->getRoles();

    if (!$current_user->isAuthenticated()) {
      return new JsonResponse(['error' => 'Authentication required'], 401);
    }

    // Only gestores and regentes can create documents
    if (!in_array('gestor', $user_roles) && !in_array('regente', $user_roles)) {
      return new JsonResponse(['error' => 'Access denied - insufficient permissions'], 403);
    }

    $content = $request->getContent();
    $data = json_decode($content, TRUE);

    if (!$data || !isset($data['title']) || empty(trim($data['title']))) {
      return new JsonResponse(['error' => 'Title is required'], 400);
    }

    try {
      $node = Node::create([
        'type' => 'documento',
        'title' => trim($data['title']),
        'status' => 1,
        'uid' => $current_user->id(),
      ]);

      // Set document body if provided
      if (isset($data['body'])) {
        $node->set('field_document_body', [
          'value' => $data['body'],
          'format' => 'full_html',
        ]);
      }

      // Set operator access
      $node->set('field_operator_access', isset($data['operatorAccess']) ? (bool)$data['operatorAccess'] : false);

      // Set supervisor access
      if (isset($data['supervisorAccess']) && is_array($data['supervisorAccess'])) {
        $node->set('field_supervisor_access', $data['supervisorAccess']);
      }

      // Set created by
      $node->set('field_created_by', $current_user->id());

      $node->save();

      return new JsonResponse([
        'success' => true,
        'document' => [
          'id' => $node->id(),
          'uuid' => $node->uuid(),
          'title' => $node->getTitle(),
          'body' => $node->hasField('field_document_body') ? $node->get('field_document_body')->value : '',
          'operatorAccess' => (bool)$node->get('field_operator_access')->value,
          'createdAt' => date('c', $node->getCreatedTime()),
          'updatedAt' => date('c', $node->getChangedTime()),
        ]
      ]);
    } catch (\Exception $e) {
      return new JsonResponse(['error' => 'Failed to create document: ' . $e->getMessage()], 500);
    }
  }

  /**
   * Handle document operations by ID (GET, PUT, DELETE).
   */
  public function documentById($id, Request $request) {
    $current_user = \Drupal::currentUser();

    if (!$current_user->isAuthenticated()) {
      return new JsonResponse(['error' => 'Authentication required'], 401);
    }

    $method = $request->getMethod();
    $node = Node::load($id);

    if (!$node || $node->getType() !== 'documento') {
      return new JsonResponse(['error' => 'Document not found'], 404);
    }

    switch ($method) {
      case 'GET':
        return $this->getDocumentById($node);
      case 'PUT':
        return $this->updateDocument($node, $request);
      case 'DELETE':
        return $this->deleteDocument($node, $request);
      default:
        return new JsonResponse(['error' => 'Method not allowed'], 405);
    }
  }

  /**
   * Get a specific document by ID.
   */
  private function getDocumentById($node) {
    $current_user = \Drupal::currentUser();
    $user_roles = $current_user->getRoles();

    // Check access permissions
    $has_access = false;

    if (in_array('gestor', $user_roles) || in_array('regente', $user_roles)) {
      // Check if user created this document
      if ($node->hasField('field_created_by') && !$node->get('field_created_by')->isEmpty()) {
        $has_access = $node->get('field_created_by')->target_id == $current_user->id();
      }
    } elseif (in_array('supervisor', $user_roles)) {
      // Check if supervisor has access
      if ($node->hasField('field_supervisor_access') && !$node->get('field_supervisor_access')->isEmpty()) {
        foreach ($node->get('field_supervisor_access') as $supervisor_ref) {
          if ($supervisor_ref->target_id == $current_user->id()) {
            $has_access = true;
            break;
          }
        }
      }
    } elseif (in_array('operario', $user_roles)) {
      // Check if operario has access through supervisor
      $current_user_entity = User::load($current_user->id());
      $supervisor_id = null;

      if ($current_user_entity->hasField('field_created_by') && !$current_user_entity->get('field_created_by')->isEmpty()) {
        $supervisor_id = $current_user_entity->get('field_created_by')->target_id;
      }

      if ($supervisor_id && $node->hasField('field_operator_access') && $node->get('field_operator_access')->value) {
        if ($node->hasField('field_supervisor_access') && !$node->get('field_supervisor_access')->isEmpty()) {
          foreach ($node->get('field_supervisor_access') as $supervisor_ref) {
            if ($supervisor_ref->target_id == $supervisor_id) {
              $has_access = true;
              break;
            }
          }
        }
      }
    }

    if (!$has_access) {
      return new JsonResponse(['error' => 'Access denied'], 403);
    }

    // Build response with full document data
    $created_by = null;
    if ($node->hasField('field_created_by') && !$node->get('field_created_by')->isEmpty()) {
      $created_by_user = $node->get('field_created_by')->entity;
      if ($created_by_user) {
        $created_by = [
          'id' => $created_by_user->id(),
          'name' => $created_by_user->getDisplayName(),
        ];
      }
    }

    $supervisor_access = [];
    if ($node->hasField('field_supervisor_access') && !$node->get('field_supervisor_access')->isEmpty()) {
      foreach ($node->get('field_supervisor_access') as $supervisor_ref) {
        if ($supervisor_ref->entity) {
          $supervisor_access[] = [
            'id' => $supervisor_ref->entity->id(),
            'name' => $supervisor_ref->entity->getDisplayName(),
          ];
        }
      }
    }

    $attachments = [];
    if ($node->hasField('field_document_attachments') && !$node->get('field_document_attachments')->isEmpty()) {
      foreach ($node->get('field_document_attachments') as $file_ref) {
        if ($file_ref->entity) {
          $attachments[] = [
            'id' => $file_ref->entity->id(),
            'filename' => $file_ref->entity->getFilename(),
            'url' => $file_ref->entity->createFileUrl(),
            'size' => $file_ref->entity->getSize(),
          ];
        }
      }
    }

    return new JsonResponse([
      'document' => [
        'id' => $node->id(),
        'uuid' => $node->uuid(),
        'title' => $node->getTitle(),
        'body' => $node->hasField('field_document_body') ? $node->get('field_document_body')->value : '',
        'operatorAccess' => $node->hasField('field_operator_access') ? (bool)$node->get('field_operator_access')->value : false,
        'createdBy' => $created_by,
        'supervisorAccess' => $supervisor_access,
        'attachments' => $attachments,
        'createdAt' => date('c', $node->getCreatedTime()),
        'updatedAt' => date('c', $node->getChangedTime()),
      ]
    ]);
  }

  /**
   * Update a document.
   */
  private function updateDocument($node, Request $request) {
    $current_user = \Drupal::currentUser();
    $user_roles = $current_user->getRoles();

    // Only gestores and regentes can update documents, and only their own
    if (!in_array('gestor', $user_roles) && !in_array('regente', $user_roles)) {
      return new JsonResponse(['error' => 'Access denied - insufficient permissions'], 403);
    }

    // Check if user created this document
    if ($node->hasField('field_created_by') && !$node->get('field_created_by')->isEmpty()) {
      if ($node->get('field_created_by')->target_id != $current_user->id()) {
        return new JsonResponse(['error' => 'Access denied - you can only update your own documents'], 403);
      }
    } else {
      return new JsonResponse(['error' => 'Access denied'], 403);
    }

    $content = $request->getContent();
    $data = json_decode($content, TRUE);

    if (!$data) {
      return new JsonResponse(['error' => 'Invalid JSON data'], 400);
    }

    try {
      // Update fields if provided
      if (isset($data['title']) && !empty(trim($data['title']))) {
        $node->setTitle(trim($data['title']));
      }

      if (isset($data['body'])) {
        $node->set('field_document_body', [
          'value' => $data['body'],
          'format' => 'full_html',
        ]);
      }

      if (isset($data['operatorAccess'])) {
        $node->set('field_operator_access', (bool)$data['operatorAccess']);
      }

      if (isset($data['supervisorAccess']) && is_array($data['supervisorAccess'])) {
        $node->set('field_supervisor_access', $data['supervisorAccess']);
      }

      $node->save();

      return new JsonResponse([
        'success' => true,
        'document' => [
          'id' => $node->id(),
          'uuid' => $node->uuid(),
          'title' => $node->getTitle(),
          'body' => $node->hasField('field_document_body') ? $node->get('field_document_body')->value : '',
          'operatorAccess' => (bool)$node->get('field_operator_access')->value,
          'updatedAt' => date('c', $node->getChangedTime()),
        ]
      ]);
    } catch (\Exception $e) {
      return new JsonResponse(['error' => 'Failed to update document: ' . $e->getMessage()], 500);
    }
  }

  /**
   * Delete a document.
   */
  private function deleteDocument($node, Request $request) {
    $current_user = \Drupal::currentUser();
    $user_roles = $current_user->getRoles();

    // Only gestores and regentes can delete documents, and only their own
    if (!in_array('gestor', $user_roles) && !in_array('regente', $user_roles)) {
      return new JsonResponse(['error' => 'Access denied - insufficient permissions'], 403);
    }

    // Check if user created this document
    if ($node->hasField('field_created_by') && !$node->get('field_created_by')->isEmpty()) {
      if ($node->get('field_created_by')->target_id != $current_user->id()) {
        return new JsonResponse(['error' => 'Access denied - you can only delete your own documents'], 403);
      }
    } else {
      return new JsonResponse(['error' => 'Access denied'], 403);
    }

    // Verify password for deletion
    $content = $request->getContent();
    $data = json_decode($content, TRUE);

    if (!$data || !isset($data['password'])) {
      return new JsonResponse(['error' => 'Password confirmation required for deletion'], 400);
    }

    $password_service = \Drupal::service('password');
    $current_user_entity = User::load($current_user->id());

    if (!$password_service->check($data['password'], $current_user_entity->getPassword())) {
      return new JsonResponse(['error' => 'Invalid password'], 401);
    }

    try {
      $node->delete();
      return new JsonResponse(['success' => true, 'message' => 'Document deleted successfully']);
    } catch (\Exception $e) {
      return new JsonResponse(['error' => 'Failed to delete document: ' . $e->getMessage()], 500);
    }
  }

  /**
   * Get templates accessible by current user.
   */
  public function getTemplates() {
    $current_user = \Drupal::currentUser();
    $user_roles = $current_user->getRoles();

    if (!$current_user->isAuthenticated()) {
      return new JsonResponse(['error' => 'Authentication required'], 401);
    }

    try {
      $query = \Drupal::entityTypeManager()
        ->getStorage('node')
        ->getQuery()
        ->accessCheck(TRUE)
        ->condition('type', 'plantilla')
        ->condition('status', 1);

      // Filter based on user role
      if (in_array('gestor', $user_roles) || in_array('regente', $user_roles)) {
        // Gestores and regentes can see templates they created
        $query->condition('field_created_by', $current_user->id());
      } elseif (in_array('supervisor', $user_roles)) {
        // Supervisors can see templates assigned to them
        $query->condition('field_supervisor_access', $current_user->id());
      } elseif (in_array('operario', $user_roles)) {
        // Operarios can see templates where operator_access is true and their supervisor has access
        $current_user_entity = User::load($current_user->id());
        $supervisor_id = null;

        if ($current_user_entity->hasField('field_created_by') && !$current_user_entity->get('field_created_by')->isEmpty()) {
          $supervisor_id = $current_user_entity->get('field_created_by')->target_id;
        }

        if ($supervisor_id) {
          $group = $query->orConditionGroup()
            ->condition('field_supervisor_access', $supervisor_id)
            ->condition('field_operator_access', 1);
          $query->condition($group);
        } else {
          // Operario without supervisor can't see any templates
          $query->condition('nid', 0);
        }
      } else {
        // Other roles can't see templates
        $query->condition('nid', 0);
      }

      $nids = $query->execute();
      $templates = [];

      foreach ($nids as $nid) {
        $node = Node::load($nid);
        if ($node) {
          $created_by = null;
          if ($node->hasField('field_created_by') && !$node->get('field_created_by')->isEmpty()) {
            $created_by_user = $node->get('field_created_by')->entity;
            if ($created_by_user) {
              $created_by = [
                'id' => $created_by_user->id(),
                'name' => $created_by_user->getDisplayName(),
              ];
            }
          }

          $supervisor_access = [];
          if ($node->hasField('field_supervisor_access') && !$node->get('field_supervisor_access')->isEmpty()) {
            foreach ($node->get('field_supervisor_access') as $supervisor_ref) {
              if ($supervisor_ref->entity) {
                $supervisor_access[] = [
                  'id' => $supervisor_ref->entity->id(),
                  'name' => $supervisor_ref->entity->getDisplayName(),
                ];
              }
            }
          }

          $attachments = [];
          if ($node->hasField('field_template_attachments') && !$node->get('field_template_attachments')->isEmpty()) {
            foreach ($node->get('field_template_attachments') as $file_ref) {
              if ($file_ref->entity) {
                $attachments[] = [
                  'id' => $file_ref->entity->id(),
                  'filename' => $file_ref->entity->getFilename(),
                  'url' => $file_ref->entity->createFileUrl(),
                  'size' => $file_ref->entity->getSize(),
                ];
              }
            }
          }

          // Parse template fields JSON
          $template_fields = [];
          if ($node->hasField('field_template_fields') && !$node->get('field_template_fields')->isEmpty()) {
            $fields_json = $node->get('field_template_fields')->value;
            $template_fields = json_decode($fields_json, TRUE) ?: [];
          }

          $templates[] = [
            'id' => $node->id(),
            'uuid' => $node->uuid(),
            'title' => $node->getTitle(),
            'description' => $node->hasField('field_template_description') ? $node->get('field_template_description')->value : '',
            'fields' => $template_fields,
            'operatorAccess' => $node->hasField('field_operator_access') ? (bool)$node->get('field_operator_access')->value : false,
            'createdBy' => $created_by,
            'supervisorAccess' => $supervisor_access,
            'attachments' => $attachments,
            'createdAt' => date('c', $node->getCreatedTime()),
            'updatedAt' => date('c', $node->getChangedTime()),
          ];
        }
      }

      return new JsonResponse([
        'count' => count($templates),
        'templates' => $templates,
      ]);
    } catch (\Exception $e) {
      return new JsonResponse(['error' => 'Failed to fetch templates: ' . $e->getMessage()], 500);
    }
  }

  /**
   * Create a new template.
   */
  public function createTemplate(Request $request) {
    $current_user = \Drupal::currentUser();
    $user_roles = $current_user->getRoles();

    if (!$current_user->isAuthenticated()) {
      return new JsonResponse(['error' => 'Authentication required'], 401);
    }

    // Only gestores and regentes can create templates
    if (!in_array('gestor', $user_roles) && !in_array('regente', $user_roles)) {
      return new JsonResponse(['error' => 'Access denied - insufficient permissions'], 403);
    }

    $content = $request->getContent();
    $data = json_decode($content, TRUE);

    if (!$data || !isset($data['title']) || empty(trim($data['title']))) {
      return new JsonResponse(['error' => 'Title is required'], 400);
    }

    if (!isset($data['fields']) || !is_array($data['fields'])) {
      return new JsonResponse(['error' => 'Template fields are required'], 400);
    }

    try {
      $node = Node::create([
        'type' => 'plantilla',
        'title' => trim($data['title']),
        'status' => 1,
        'uid' => $current_user->id(),
      ]);

      // Set template description if provided
      if (isset($data['description'])) {
        $node->set('field_template_description', $data['description']);
      }

      // Set template fields as JSON
      $node->set('field_template_fields', json_encode($data['fields']));

      // Set operator access
      $node->set('field_operator_access', isset($data['operatorAccess']) ? (bool)$data['operatorAccess'] : false);

      // Set supervisor access
      if (isset($data['supervisorAccess']) && is_array($data['supervisorAccess'])) {
        $node->set('field_supervisor_access', $data['supervisorAccess']);
      }

      // Set created by
      $node->set('field_created_by', $current_user->id());

      $node->save();

      return new JsonResponse([
        'success' => true,
        'template' => [
          'id' => $node->id(),
          'uuid' => $node->uuid(),
          'title' => $node->getTitle(),
          'description' => $node->hasField('field_template_description') ? $node->get('field_template_description')->value : '',
          'fields' => $data['fields'],
          'operatorAccess' => (bool)$node->get('field_operator_access')->value,
          'createdAt' => date('c', $node->getCreatedTime()),
          'updatedAt' => date('c', $node->getChangedTime()),
        ]
      ]);
    } catch (\Exception $e) {
      return new JsonResponse(['error' => 'Failed to create template: ' . $e->getMessage()], 500);
    }
  }

  /**
   * Handle template operations by ID (GET, PUT, DELETE).
   */
  public function templateById($id, Request $request) {
    $current_user = \Drupal::currentUser();

    if (!$current_user->isAuthenticated()) {
      return new JsonResponse(['error' => 'Authentication required'], 401);
    }

    $method = $request->getMethod();
    $node = Node::load($id);

    if (!$node || $node->getType() !== 'plantilla') {
      return new JsonResponse(['error' => 'Template not found'], 404);
    }

    switch ($method) {
      case 'GET':
        return $this->getTemplateById($node);
      case 'PUT':
        return $this->updateTemplate($node, $request);
      case 'DELETE':
        return $this->deleteTemplate($node, $request);
      default:
        return new JsonResponse(['error' => 'Method not allowed'], 405);
    }
  }

  /**
   * Get a specific template by ID.
   */
  private function getTemplateById($node) {
    $current_user = \Drupal::currentUser();
    $user_roles = $current_user->getRoles();

    // Check access permissions (similar to documents)
    $has_access = false;

    if (in_array('gestor', $user_roles) || in_array('regente', $user_roles)) {
      // Check if user created this template
      if ($node->hasField('field_created_by') && !$node->get('field_created_by')->isEmpty()) {
        $has_access = $node->get('field_created_by')->target_id == $current_user->id();
      }
    } elseif (in_array('supervisor', $user_roles)) {
      // Check if supervisor has access
      if ($node->hasField('field_supervisor_access') && !$node->get('field_supervisor_access')->isEmpty()) {
        foreach ($node->get('field_supervisor_access') as $supervisor_ref) {
          if ($supervisor_ref->target_id == $current_user->id()) {
            $has_access = true;
            break;
          }
        }
      }
    } elseif (in_array('operario', $user_roles)) {
      // Operators can access templates with operatorAccess enabled
      if ($node->hasField('field_operator_access') && $node->get('field_operator_access')->value) {
        $has_access = true;
      }
    }

    if (!$has_access) {
      return new JsonResponse(['error' => 'Access denied'], 403);
    }

    // Build response with full template data
    $created_by = null;
    if ($node->hasField('field_created_by') && !$node->get('field_created_by')->isEmpty()) {
      $created_by_user = $node->get('field_created_by')->entity;
      if ($created_by_user) {
        $created_by = [
          'id' => $created_by_user->id(),
          'name' => $created_by_user->getDisplayName(),
        ];
      }
    }

    $supervisor_access = [];
    if ($node->hasField('field_supervisor_access') && !$node->get('field_supervisor_access')->isEmpty()) {
      foreach ($node->get('field_supervisor_access') as $supervisor_ref) {
        if ($supervisor_ref->entity) {
          $supervisor_access[] = [
            'id' => $supervisor_ref->entity->id(),
            'name' => $supervisor_ref->entity->getDisplayName(),
          ];
        }
      }
    }

    $attachments = [];
    if ($node->hasField('field_template_attachments') && !$node->get('field_template_attachments')->isEmpty()) {
      foreach ($node->get('field_template_attachments') as $file_ref) {
        if ($file_ref->entity) {
          $attachments[] = [
            'id' => $file_ref->entity->id(),
            'filename' => $file_ref->entity->getFilename(),
            'url' => $file_ref->entity->createFileUrl(),
            'size' => $file_ref->entity->getSize(),
          ];
        }
      }
    }

    // Parse template fields JSON
    $template_fields = [];
    if ($node->hasField('field_template_fields') && !$node->get('field_template_fields')->isEmpty()) {
      $fields_json = $node->get('field_template_fields')->value;
      $template_fields = json_decode($fields_json, TRUE) ?: [];
    }

    return new JsonResponse([
      'template' => [
        'id' => $node->id(),
        'uuid' => $node->uuid(),
        'title' => $node->getTitle(),
        'description' => $node->hasField('field_template_description') ? $node->get('field_template_description')->value : '',
        'fields' => $template_fields,
        'operatorAccess' => $node->hasField('field_operator_access') ? (bool)$node->get('field_operator_access')->value : false,
        'createdBy' => $created_by,
        'supervisorAccess' => $supervisor_access,
        'attachments' => $attachments,
        'createdAt' => date('c', $node->getCreatedTime()),
        'updatedAt' => date('c', $node->getChangedTime()),
      ]
    ]);
  }

  /**
   * Update a template.
   */
  private function updateTemplate($node, Request $request) {
    $current_user = \Drupal::currentUser();
    $user_roles = $current_user->getRoles();

    // Only gestores and regentes can update templates, and only their own
    if (!in_array('gestor', $user_roles) && !in_array('regente', $user_roles)) {
      return new JsonResponse(['error' => 'Access denied - insufficient permissions'], 403);
    }

    // Check if user created this template
    if ($node->hasField('field_created_by') && !$node->get('field_created_by')->isEmpty()) {
      if ($node->get('field_created_by')->target_id != $current_user->id()) {
        return new JsonResponse(['error' => 'Access denied - you can only update your own templates'], 403);
      }
    } else {
      return new JsonResponse(['error' => 'Access denied'], 403);
    }

    $content = $request->getContent();
    $data = json_decode($content, TRUE);

    if (!$data) {
      return new JsonResponse(['error' => 'Invalid JSON data'], 400);
    }

    try {
      // Update fields if provided
      if (isset($data['title']) && !empty(trim($data['title']))) {
        $node->setTitle(trim($data['title']));
      }

      if (isset($data['description'])) {
        $node->set('field_template_description', $data['description']);
      }

      if (isset($data['fields']) && is_array($data['fields'])) {
        $node->set('field_template_fields', json_encode($data['fields']));
      }

      if (isset($data['operatorAccess'])) {
        $node->set('field_operator_access', (bool)$data['operatorAccess']);
      }

      if (isset($data['supervisorAccess']) && is_array($data['supervisorAccess'])) {
        $node->set('field_supervisor_access', $data['supervisorAccess']);
      }

      $node->save();

      // Parse template fields JSON for response
      $template_fields = [];
      if (isset($data['fields'])) {
        $template_fields = $data['fields'];
      } elseif ($node->hasField('field_template_fields') && !$node->get('field_template_fields')->isEmpty()) {
        $fields_json = $node->get('field_template_fields')->value;
        $template_fields = json_decode($fields_json, TRUE) ?: [];
      }

      return new JsonResponse([
        'success' => true,
        'template' => [
          'id' => $node->id(),
          'uuid' => $node->uuid(),
          'title' => $node->getTitle(),
          'description' => $node->hasField('field_template_description') ? $node->get('field_template_description')->value : '',
          'fields' => $template_fields,
          'operatorAccess' => (bool)$node->get('field_operator_access')->value,
          'updatedAt' => date('c', $node->getChangedTime()),
        ]
      ]);
    } catch (\Exception $e) {
      return new JsonResponse(['error' => 'Failed to update template: ' . $e->getMessage()], 500);
    }
  }

  /**
   * Delete a template.
   */
  private function deleteTemplate($node, Request $request) {
    $current_user = \Drupal::currentUser();
    $user_roles = $current_user->getRoles();

    // Only gestores and regentes can delete templates, and only their own
    if (!in_array('gestor', $user_roles) && !in_array('regente', $user_roles)) {
      return new JsonResponse(['error' => 'Access denied - insufficient permissions'], 403);
    }

    // Check if user created this template
    if ($node->hasField('field_created_by') && !$node->get('field_created_by')->isEmpty()) {
      if ($node->get('field_created_by')->target_id != $current_user->id()) {
        return new JsonResponse(['error' => 'Access denied - you can only delete your own templates'], 403);
      }
    } else {
      return new JsonResponse(['error' => 'Access denied'], 403);
    }

    // Verify password for deletion
    $content = $request->getContent();
    $data = json_decode($content, TRUE);

    if (!$data || !isset($data['password'])) {
      return new JsonResponse(['error' => 'Password confirmation required for deletion'], 400);
    }

    $password_service = \Drupal::service('password');
    $current_user_entity = User::load($current_user->id());

    if (!$password_service->check($data['password'], $current_user_entity->getPassword())) {
      return new JsonResponse(['error' => 'Invalid password'], 401);
    }

    try {
      $node->delete();
      return new JsonResponse(['success' => true, 'message' => 'Template deleted successfully']);
    } catch (\Exception $e) {
      return new JsonResponse(['error' => 'Failed to delete template: ' . $e->getMessage()], 500);
    }
  }

  /**
   * Upload file for documents or templates.
   */
  public function uploadFile($entity_type, $entity_id, Request $request) {
    $current_user = \Drupal::currentUser();

    if (!$current_user->isAuthenticated()) {
      return new JsonResponse(['error' => 'Authentication required'], 401);
    }

    // Check if file was uploaded
    $files = $request->files->all();
    if (empty($files) || !isset($files['file'])) {
      return new JsonResponse(['error' => 'No file uploaded'], 400);
    }

    $uploaded_file = $files['file'];

    // Validate file
    if (!$uploaded_file->isValid()) {
      return new JsonResponse(['error' => 'Invalid file upload'], 400);
    }

    // Check file size (max 10MB)
    if ($uploaded_file->getSize() > 10 * 1024 * 1024) {
      return new JsonResponse(['error' => 'File size exceeds 10MB limit'], 400);
    }

    // Check file extension
    $allowed_extensions = ['pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'txt', 'rtf', 'jpg', 'jpeg', 'png', 'gif'];
    $file_extension = strtolower($uploaded_file->getClientOriginalExtension());

    if (!in_array($file_extension, $allowed_extensions)) {
      return new JsonResponse(['error' => 'File type not allowed. Allowed types: ' . implode(', ', $allowed_extensions)], 400);
    }

    // Load and validate the entity
    if ($entity_type === 'document') {
      $node = Node::load($entity_id);
      if (!$node || $node->getType() !== 'documento') {
        return new JsonResponse(['error' => 'Document not found'], 404);
      }

      // Check access permissions - user must have created the document or be assigned to it
      $has_access = false;
      $user_roles = $current_user->getRoles();

      if (in_array('gestor', $user_roles) || in_array('regente', $user_roles)) {
        // Check if user created this document
        if ($node->hasField('field_created_by') && !$node->get('field_created_by')->isEmpty()) {
          $has_access = $node->get('field_created_by')->target_id == $current_user->id();
        }
      }

      if (!$has_access) {
        return new JsonResponse(['error' => 'Access denied'], 403);
      }

    } else {
      return new JsonResponse(['error' => 'Invalid entity type'], 400);
    }

    try {
      // Create file entity
      $file_data = file_get_contents($uploaded_file->getPathname());
      $filename = $uploaded_file->getClientOriginalName();

      // Sanitize filename
      $filename = preg_replace('/[^a-zA-Z0-9._-]/', '_', $filename);

      // Determine directory based on entity type
      $directory = $entity_type === 'template' ? 'public://plantillas/documentos' : 'public://documentos/adjuntos';

      // Ensure directory exists
      \Drupal::service('file_system')->prepareDirectory($directory, \Drupal\Core\File\FileSystemInterface::CREATE_DIRECTORY);

      // Save file
      $file = \Drupal::service('file.repository')->writeData($file_data, $directory . '/' . $filename, \Drupal\Core\File\FileSystemInterface::EXISTS_RENAME);

      if ($file) {
        // Associate file with the entity
        if ($entity_type === 'document') {
          $current_attachments = $node->get('field_document_attachments')->getValue();
          $current_attachments[] = ['target_id' => $file->id()];
          $node->set('field_document_attachments', $current_attachments);
          $node->save();
        }

        return new JsonResponse([
          'success' => true,
          'file' => [
            'id' => $file->id(),
            'uuid' => $file->uuid(),
            'filename' => $file->getFilename(),
            'original_filename' => $filename,
            'size' => $file->getSize(),
            'mime_type' => $file->getMimeType(),
            'url' => $file->createFileUrl(),
          ]
        ]);
      } else {
        return new JsonResponse(['error' => 'Failed to save file'], 500);
      }
    } catch (\Exception $e) {
      return new JsonResponse(['error' => 'Failed to upload file: ' . $e->getMessage()], 500);
    }
  }

  /**
   * Delete an uploaded file.
   */
  public function deleteFile($file_id, Request $request) {
    $current_user = \Drupal::currentUser();

    if (!$current_user->isAuthenticated()) {
      return new JsonResponse(['error' => 'Authentication required'], 401);
    }

    try {
      $file = \Drupal\file\Entity\File::load($file_id);

      if (!$file) {
        return new JsonResponse(['error' => 'File not found'], 404);
      }

      // Check if user has permission to delete this file
      // For now, only allow deletion by the file owner or admins
      if ($file->getOwnerId() != $current_user->id() && !in_array('administrator', $current_user->getRoles())) {
        return new JsonResponse(['error' => 'Access denied'], 403);
      }

      $file->delete();

      return new JsonResponse(['success' => true, 'message' => 'File deleted successfully']);
    } catch (\Exception $e) {
      return new JsonResponse(['error' => 'Failed to delete file: ' . $e->getMessage()], 500);
    }
  }

  /**
   * Get template responses for the current user.
   */
  public function getTemplateResponses(Request $request) {
    $current_user = \Drupal::currentUser();
    $user_roles = $current_user->getRoles();

    if (!$current_user->isAuthenticated()) {
      return new JsonResponse(['error' => 'Authentication required'], 401);
    }

    try {
      $query = \Drupal::entityQuery('node')
        ->condition('type', 'respuesta_plantilla')
        ->condition('status', 1)
        ->sort('created', 'DESC')
        ->accessCheck(FALSE);

      // Filter based on role
      if (in_array('supervisor', $user_roles)) {
        // Supervisors see responses from their operators
        $operator_ids = \Drupal::entityQuery('user')
          ->condition('roles', 'operario')
          ->condition('field_created_by', $current_user->id())
          ->accessCheck(FALSE)
          ->execute();

        if (!empty($operator_ids)) {
          $query->condition('field_created_by', array_values($operator_ids), 'IN');
        } else {
          // No operators, return empty
          $query->condition('field_created_by', -1);
        }
      } elseif (in_array('regente', $user_roles)) {
        // Regentes see all responses from operators under their supervisors
        $supervisor_ids = \Drupal::entityQuery('user')
          ->condition('roles', 'supervisor')
          ->condition('field_created_by', $current_user->id())
          ->accessCheck(FALSE)
          ->execute();

        if (!empty($supervisor_ids)) {
          $operator_ids = \Drupal::entityQuery('user')
            ->condition('roles', 'operario')
            ->condition('field_created_by', array_values($supervisor_ids), 'IN')
            ->accessCheck(FALSE)
            ->execute();

          if (!empty($operator_ids)) {
            $query->condition('field_created_by', array_values($operator_ids), 'IN');
          } else {
            $query->condition('field_created_by', -1);
          }
        } else {
          $query->condition('field_created_by', -1);
        }
      } else {
        // Operators and others see only their own responses
        $query->condition('field_created_by', $current_user->id());
      }

      $nids = $query->execute();
      $responses = [];

      foreach ($nids as $nid) {
        $node = Node::load($nid);
        if ($node) {
          // Get template information
          $template_id = null;
          $template_title = 'Plantilla desconocida';
          if ($node->hasField('field_template_reference') && !$node->get('field_template_reference')->isEmpty()) {
            $template_node = $node->get('field_template_reference')->entity;
            if ($template_node) {
              $template_id = $template_node->id();
              $template_title = $template_node->getTitle();
            }
          }

          // Get response data
          $response_data = [];
          if ($node->hasField('field_response_data') && !$node->get('field_response_data')->isEmpty()) {
            $response_data = json_decode($node->get('field_response_data')->value, true) ?: [];
          }

          // Get status
          $status = 'submitted';
          if ($node->hasField('field_response_status') && !$node->get('field_response_status')->isEmpty()) {
            $status = $node->get('field_response_status')->value;
          }

          // Get creator information
          $created_by = null;
          if ($node->hasField('field_created_by') && !$node->get('field_created_by')->isEmpty()) {
            $creator = $node->get('field_created_by')->entity;
            if ($creator) {
              $created_by = [
                'id' => $creator->id(),
                'name' => $creator->getDisplayName(),
                'email' => $creator->getEmail(),
              ];
            }
          }

          $responses[] = [
            'id' => $node->id(),
            'uuid' => $node->uuid(),
            'templateId' => $template_id,
            'templateTitle' => $template_title,
            'responses' => $response_data,
            'status' => $status,
            'createdBy' => $created_by,
            'createdAt' => date('c', $node->getCreatedTime()),
            'updatedAt' => date('c', $node->getChangedTime()),
          ];
        }
      }

      return new JsonResponse([
        'count' => count($responses),
        'responses' => $responses,
      ]);
    } catch (\Exception $e) {
      return new JsonResponse(['error' => 'Failed to fetch template responses: ' . $e->getMessage()], 500);
    }
  }

  /**
   * Create a new template response.
   */
  public function createTemplateResponse(Request $request) {
    $current_user = \Drupal::currentUser();
    $user_roles = $current_user->getRoles();

    if (!$current_user->isAuthenticated()) {
      return new JsonResponse(['error' => 'Authentication required'], 401);
    }

    $content = $request->getContent();
    $data = json_decode($content, TRUE);

    if (!$data || !isset($data['templateId']) || !isset($data['responses'])) {
      return new JsonResponse(['error' => 'Template ID and responses are required'], 400);
    }

    try {
      // Verify template exists and user has access
      $template_node = Node::load($data['templateId']);
      if (!$template_node || $template_node->bundle() !== 'plantilla') {
        return new JsonResponse(['error' => 'Template not found'], 404);
      }

      // Check if user has access to this template
      $has_access = false;
      if (in_array('gestor', $user_roles) || in_array('regente', $user_roles)) {
        $has_access = true;
      } elseif (in_array('supervisor', $user_roles) || in_array('operario', $user_roles)) {
        // Check operator access
        if ($template_node->hasField('field_operator_access') && $template_node->get('field_operator_access')->value) {
          $has_access = true;
        }
      }

      if (!$has_access) {
        return new JsonResponse(['error' => 'Access denied to this template'], 403);
      }

      // Create the response node
      $response_node = Node::create([
        'type' => 'respuesta_plantilla',
        'title' => 'Respuesta: ' . $template_node->getTitle() . ' - ' . date('Y-m-d H:i'),
        'field_template_reference' => ['target_id' => $data['templateId']],
        'field_response_data' => json_encode($data['responses']),
        'field_response_status' => $data['status'] ?? 'submitted',
        'field_created_by' => ['target_id' => $current_user->id()],
        'status' => 1,
        'uid' => $current_user->id()
      ]);

      $response_node->save();

      return new JsonResponse([
        'success' => true,
        'response' => [
          'id' => $response_node->id(),
          'uuid' => $response_node->uuid(),
          'templateId' => $data['templateId'],
          'templateTitle' => $template_node->getTitle(),
          'status' => $data['status'] ?? 'submitted',
          'createdAt' => date('c', $response_node->getCreatedTime()),
          'updatedAt' => date('c', $response_node->getChangedTime()),
        ]
      ]);
    } catch (\Exception $e) {
      return new JsonResponse(['error' => 'Failed to create template response: ' . $e->getMessage()], 500);
    }
  }

  /**
   * Handle template response requests by ID.
   */
  public function handleTemplateResponseById($response_id, Request $request) {
    $current_user = \Drupal::currentUser();

    if (!$current_user->isAuthenticated()) {
      return new JsonResponse(['error' => 'Authentication required'], 401);
    }

    $response_node = Node::load($response_id);
    if (!$response_node || $response_node->bundle() !== 'respuesta_plantilla') {
      return new JsonResponse(['error' => 'Template response not found'], 404);
    }

    // Check access - user must be the creator
    if ($response_node->hasField('field_created_by') && !$response_node->get('field_created_by')->isEmpty()) {
      if ($response_node->get('field_created_by')->target_id != $current_user->id()) {
        return new JsonResponse(['error' => 'Access denied'], 403);
      }
    } else {
      return new JsonResponse(['error' => 'Access denied'], 403);
    }

    switch ($request->getMethod()) {
      case 'GET':
        return $this->getTemplateResponseById($response_node);
      case 'PUT':
        return $this->updateTemplateResponse($response_node, $request);
      case 'DELETE':
        return $this->deleteTemplateResponse($response_node, $request);
      default:
        return new JsonResponse(['error' => 'Method not allowed'], 405);
    }
  }

  /**
   * Get a specific template response by ID.
   */
  private function getTemplateResponseById($response_node) {
    // Get template information
    $template_id = null;
    $template_title = 'Plantilla desconocida';
    if ($response_node->hasField('field_template_reference') && !$response_node->get('field_template_reference')->isEmpty()) {
      $template_node = $response_node->get('field_template_reference')->entity;
      if ($template_node) {
        $template_id = $template_node->id();
        $template_title = $template_node->getTitle();
      }
    }

    // Get response data
    $response_data = [];
    if ($response_node->hasField('field_response_data') && !$response_node->get('field_response_data')->isEmpty()) {
      $response_data = json_decode($response_node->get('field_response_data')->value, true) ?: [];
    }

    // Get status
    $status = 'submitted';
    if ($response_node->hasField('field_response_status') && !$response_node->get('field_response_status')->isEmpty()) {
      $status = $response_node->get('field_response_status')->value;
    }

    return new JsonResponse([
      'response' => [
        'id' => $response_node->id(),
        'uuid' => $response_node->uuid(),
        'templateId' => $template_id,
        'templateTitle' => $template_title,
        'responses' => $response_data,
        'status' => $status,
        'createdAt' => date('c', $response_node->getCreatedTime()),
        'updatedAt' => date('c', $response_node->getChangedTime()),
      ]
    ]);
  }

  /**
   * Update a template response.
   */
  private function updateTemplateResponse($response_node, Request $request) {
    $content = $request->getContent();
    $data = json_decode($content, TRUE);

    if (!$data) {
      return new JsonResponse(['error' => 'Invalid JSON data'], 400);
    }

    try {
      if (isset($data['responses'])) {
        $response_node->set('field_response_data', json_encode($data['responses']));
      }

      if (isset($data['status'])) {
        $response_node->set('field_response_status', $data['status']);
      }

      $response_node->save();

      return new JsonResponse([
        'success' => true,
        'message' => 'Template response updated successfully'
      ]);
    } catch (\Exception $e) {
      return new JsonResponse(['error' => 'Failed to update template response: ' . $e->getMessage()], 500);
    }
  }

  /**
   * Delete a template response.
   */
  private function deleteTemplateResponse($response_node, Request $request) {
    $current_user = \Drupal::currentUser();
    $content = $request->getContent();
    $data = json_decode($content, TRUE);

    if (!$data || !isset($data['password'])) {
      return new JsonResponse(['error' => 'Password is required for deletion'], 400);
    }

    // Verify user password
    $password_service = \Drupal::service('password');
    $user_account = \Drupal\user\Entity\User::load($current_user->id());

    if (!$password_service->check($data['password'], $user_account->getPassword())) {
      return new JsonResponse(['error' => 'Invalid password'], 401);
    }

    try {
      $response_node->delete();

      return new JsonResponse([
        'success' => true,
        'message' => 'Template response deleted successfully'
      ]);
    } catch (\Exception $e) {
      return new JsonResponse(['error' => 'Failed to delete template response: ' . $e->getMessage()], 500);
    }
  }

  /**
   * Approve or review a template response (for supervisors).
   */
  public function reviewTemplateResponse($response_id, Request $request) {
    $current_user = \Drupal::currentUser();

    if (!$current_user->isAuthenticated()) {
      return new JsonResponse(['error' => 'Authentication required'], 401);
    }

    $current_user_entity = User::load($current_user->id());
    $user_roles = $current_user_entity->getRoles();

    // Only supervisors and regentes can approve
    if (!in_array('supervisor', $user_roles) && !in_array('regente', $user_roles)) {
      return new JsonResponse(['error' => 'Access denied - supervisor or regente role required'], 403);
    }

    $response_node = Node::load($response_id);
    if (!$response_node || $response_node->bundle() !== 'respuesta_plantilla') {
      return new JsonResponse(['error' => 'Template response not found'], 404);
    }

    $content = $request->getContent();
    $data = json_decode($content, TRUE);

    if (!$data) {
      return new JsonResponse(['error' => 'Invalid JSON data'], 400);
    }

    // Verify supervisor has access to review this response
    // Check if the response is from an operator under this supervisor
    $operator_id = null;
    if ($response_node->hasField('field_created_by') && !$response_node->get('field_created_by')->isEmpty()) {
      $operator_id = $response_node->get('field_created_by')->target_id;
    }

    if ($operator_id && in_array('supervisor', $user_roles)) {
      $operator = User::load($operator_id);
      if (!$operator || !$operator->hasField('field_created_by') || $operator->get('field_created_by')->isEmpty()) {
        return new JsonResponse(['error' => 'Access denied - operator not found'], 403);
      }

      $operator_supervisor_id = $operator->get('field_created_by')->target_id;
      if ($operator_supervisor_id != $current_user->id()) {
        return new JsonResponse(['error' => 'Access denied - not your operator'], 403);
      }
    }

    try {
      // Update status to reviewed/approved
      $new_status = isset($data['status']) ? $data['status'] : 'reviewed';
      $response_node->set('field_response_status', $new_status);

      // Optionally add reviewer notes
      if (isset($data['reviewNotes']) && $response_node->hasField('field_review_notes')) {
        $response_node->set('field_review_notes', $data['reviewNotes']);
      }

      // Set reviewer and review date
      if ($response_node->hasField('field_reviewed_by')) {
        $response_node->set('field_reviewed_by', $current_user->id());
      }
      if ($response_node->hasField('field_reviewed_at')) {
        $response_node->set('field_reviewed_at', time());
      }

      $response_node->save();

      return new JsonResponse([
        'success' => true,
        'message' => 'Template response reviewed successfully',
        'status' => $new_status
      ]);
    } catch (\Exception $e) {
      return new JsonResponse(['error' => 'Failed to review template response: ' . $e->getMessage()], 500);
    }
  }

  /**
   * Get operators created by the current supervisor.
   */
  public function getOperators() {
    $current_user = \Drupal::currentUser();

    if ($current_user->isAnonymous()) {
      return new JsonResponse(['error' => 'Access denied'], 403);
    }

    // Get current user entity to check role
    $current_user_entity = User::load($current_user->id());
    $user_roles = $current_user_entity->getRoles();

    // Only supervisors can access this endpoint
    if (!in_array('supervisor', $user_roles)) {
      return new JsonResponse(['error' => 'Access denied - supervisor role required'], 403);
    }

    try {
      // Get all operators created by this supervisor
      $query = \Drupal::entityTypeManager()
        ->getStorage('user')
        ->getQuery()
        ->accessCheck(TRUE)
        ->condition('roles', 'operario')
        ->condition('field_created_by', $current_user->id());

      $operator_ids = $query->execute();
      $operators = User::loadMultiple($operator_ids);

      $operator_data = [];
      foreach ($operators as $operator) {
        // Count tasks (template responses) for this operator
        $response_query = \Drupal::entityTypeManager()
          ->getStorage('node')
          ->getQuery()
          ->accessCheck(FALSE)
          ->condition('type', 'template_response')
          ->condition('field_created_by', $operator->id());

        $all_responses = $response_query->execute();
        $total_responses = count($all_responses);

        // Count completed tasks
        $completed_query = \Drupal::entityTypeManager()
          ->getStorage('node')
          ->getQuery()
          ->accessCheck(FALSE)
          ->condition('type', 'template_response')
          ->condition('field_created_by', $operator->id())
          ->condition('field_response_status', 'reviewed');

        $completed_responses = count($completed_query->execute());

        // Count pending tasks
        $pending_query = \Drupal::entityTypeManager()
          ->getStorage('node')
          ->getQuery()
          ->accessCheck(FALSE)
          ->condition('type', 'template_response')
          ->condition('field_created_by', $operator->id())
          ->condition('field_response_status', 'submitted');

        $pending_responses = count($pending_query->execute());

        $operator_data[] = [
          'id' => $operator->id(),
          'uuid' => $operator->uuid(),
          'name' => $operator->getDisplayName(),
          'email' => $operator->getEmail(),
          'phone' => '', // TODO: Add phone field if needed
          'isActive' => $operator->isActive(),
          'createdAt' => date('c', $operator->getCreatedTime()),
          'updatedAt' => date('c', $operator->getChangedTime()),
          'lastLogin' => $operator->getLastLoginTime() ? date('c', $operator->getLastLoginTime()) : null,
          'tasksCompleted' => $completed_responses,
          'tasksPending' => $pending_responses,
        ];
      }

      return new JsonResponse([
        'count' => count($operator_data),
        'operators' => $operator_data,
      ]);

    } catch (\Exception $e) {
      return new JsonResponse(['error' => 'Failed to fetch operators: ' . $e->getMessage()], 500);
    }
  }

  /**
   * Create a new operator under the current supervisor.
   */
  public function createOperator(Request $request) {
    $current_user = \Drupal::currentUser();

    if ($current_user->isAnonymous()) {
      return new JsonResponse(['error' => 'Access denied'], 403);
    }

    // Get current user entity to check role
    $current_user_entity = User::load($current_user->id());
    $user_roles = $current_user_entity->getRoles();

    // Only supervisors can create operators
    if (!in_array('supervisor', $user_roles)) {
      return new JsonResponse(['error' => 'Access denied - supervisor role required'], 403);
    }

    $data = json_decode($request->getContent(), TRUE);

    if (empty($data['name']) || empty($data['email']) || empty($data['password'])) {
      return new JsonResponse(['error' => 'Name, email and password are required'], 400);
    }

    try {
      // Check if user already exists
      $existing_users = \Drupal::entityTypeManager()
        ->getStorage('user')
        ->loadByProperties(['mail' => $data['email']]);

      if (!empty($existing_users)) {
        return new JsonResponse(['error' => 'User with this email already exists'], 409);
      }

      // Create the operator user
      $user = User::create([
        'name' => $data['email'],
        'mail' => $data['email'],
        'pass' => $data['password'],
        'status' => 1,
        'field_full_name' => $data['name'],
        'field_created_by' => $current_user->id(),
      ]);

      $user->addRole('operario');
      $user->save();

      return new JsonResponse([
        'success' => true,
        'operator' => [
          'id' => $user->id(),
          'uuid' => $user->uuid(),
          'name' => $data['name'],
          'email' => $data['email'],
          'isActive' => true,
          'tasksCompleted' => 0,
          'tasksPending' => 0,
          'createdAt' => date('c', $user->getCreatedTime()),
        ]
      ], 201);

    } catch (\Exception $e) {
      return new JsonResponse(['error' => 'Failed to create operator: ' . $e->getMessage()], 500);
    }
  }

  /**
   * Update an operator.
   */
  public function updateOperator(Request $request, $id) {
    $current_user = \Drupal::currentUser();

    if ($current_user->isAnonymous()) {
      return new JsonResponse(['error' => 'Access denied'], 403);
    }

    // Get current user entity to check role
    $current_user_entity = User::load($current_user->id());
    $user_roles = $current_user_entity->getRoles();

    // Only supervisors can update operators
    if (!in_array('supervisor', $user_roles)) {
      return new JsonResponse(['error' => 'Access denied - supervisor role required'], 403);
    }

    $operator = User::load($id);

    if (!$operator) {
      return new JsonResponse(['error' => 'Operator not found'], 404);
    }

    // Check if this operator was created by current supervisor
    if ($operator->hasField('field_created_by') &&
        $operator->get('field_created_by')->target_id != $current_user->id()) {
      return new JsonResponse(['error' => 'Access denied - not your operator'], 403);
    }

    $data = json_decode($request->getContent(), TRUE);

    try {
      if (!empty($data['name'])) {
        $operator->set('field_full_name', $data['name']);
      }

      if (!empty($data['email'])) {
        // Check if email is already in use by another user
        $existing_users = \Drupal::entityTypeManager()
          ->getStorage('user')
          ->loadByProperties(['mail' => $data['email']]);

        foreach ($existing_users as $existing) {
          if ($existing->id() != $operator->id()) {
            return new JsonResponse(['error' => 'Email already in use'], 409);
          }
        }

        $operator->setEmail($data['email']);
        $operator->setUsername($data['email']);
      }

      $operator->save();

      return new JsonResponse([
        'success' => true,
        'operator' => [
          'id' => $operator->id(),
          'uuid' => $operator->uuid(),
          'name' => $operator->get('field_full_name')->value ?? $operator->getDisplayName(),
          'email' => $operator->getEmail(),
          'isActive' => $operator->isActive(),
          'updatedAt' => date('c', $operator->getChangedTime()),
        ]
      ]);

    } catch (\Exception $e) {
      return new JsonResponse(['error' => 'Failed to update operator: ' . $e->getMessage()], 500);
    }
  }

  /**
   * Delete an operator.
   */
  public function deleteOperator(Request $request, $id) {
    $current_user = \Drupal::currentUser();

    if ($current_user->isAnonymous()) {
      return new JsonResponse(['error' => 'Access denied'], 403);
    }

    // Get current user entity
    $current_user_entity = User::load($current_user->id());
    $user_roles = $current_user_entity->getRoles();

    // Only supervisors can delete operators
    if (!in_array('supervisor', $user_roles)) {
      return new JsonResponse(['error' => 'Access denied - supervisor role required'], 403);
    }

    $operator = User::load($id);

    if (!$operator) {
      return new JsonResponse(['error' => 'Operator not found'], 404);
    }

    // Check if this operator was created by current supervisor
    if ($operator->hasField('field_created_by') &&
        $operator->get('field_created_by')->target_id != $current_user->id()) {
      return new JsonResponse(['error' => 'Access denied - not your operator'], 403);
    }

    $data = json_decode($request->getContent(), TRUE);

    if (empty($data['password'])) {
      return new JsonResponse(['error' => 'Password is required for deletion'], 400);
    }

    // Verify supervisor's password
    $password_service = \Drupal::service('password');
    if (!$password_service->check($data['password'], $current_user_entity->getPassword())) {
      return new JsonResponse(['error' => 'Invalid password'], 401);
    }

    try {
      $operator->delete();

      return new JsonResponse([
        'success' => true,
        'message' => 'Operator deleted successfully'
      ]);

    } catch (\Exception $e) {
      return new JsonResponse(['error' => 'Failed to delete operator: ' . $e->getMessage()], 500);
    }
  }

  /**
   * Toggle operator active status.
   */
  public function toggleOperatorStatus(Request $request, $id) {
    $current_user = \Drupal::currentUser();

    if ($current_user->isAnonymous()) {
      return new JsonResponse(['error' => 'Access denied'], 403);
    }

    // Get current user entity
    $current_user_entity = User::load($current_user->id());
    $user_roles = $current_user_entity->getRoles();

    // Only supervisors can toggle operator status
    if (!in_array('supervisor', $user_roles)) {
      return new JsonResponse(['error' => 'Access denied - supervisor role required'], 403);
    }

    $operator = User::load($id);

    if (!$operator) {
      return new JsonResponse(['error' => 'Operator not found'], 404);
    }

    // Check if this operator was created by current supervisor
    if ($operator->hasField('field_created_by') &&
        $operator->get('field_created_by')->target_id != $current_user->id()) {
      return new JsonResponse(['error' => 'Access denied - not your operator'], 403);
    }

    try {
      $new_status = !$operator->isActive();
      $operator->set('status', $new_status ? 1 : 0);
      $operator->save();

      return new JsonResponse([
        'success' => true,
        'isActive' => $new_status,
        'message' => $new_status ? 'Operator activated' : 'Operator deactivated'
      ]);

    } catch (\Exception $e) {
      return new JsonResponse(['error' => 'Failed to toggle operator status: ' . $e->getMessage()], 500);
    }
  }

}