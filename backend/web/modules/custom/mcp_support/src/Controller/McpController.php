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

}