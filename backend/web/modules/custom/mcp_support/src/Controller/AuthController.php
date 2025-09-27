<?php

namespace Drupal\mcp_support\Controller;

use Drupal\Core\Controller\ControllerBase;
use Drupal\user\Entity\User;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;

/**
 * Controller for authentication endpoints.
 */
class AuthController extends ControllerBase {

  /**
   * Login endpoint.
   */
  public function login(Request $request) {
    // Handle CORS preflight requests
    if ($request->isMethod('OPTIONS')) {
      $response = new JsonResponse();
      $response->headers->set('Access-Control-Allow-Origin', 'http://localhost:3001');
      $response->headers->set('Access-Control-Allow-Methods', 'POST, OPTIONS');
      $response->headers->set('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-CSRF-Token');
      $response->headers->set('Access-Control-Allow-Credentials', 'true');
      return $response;
    }

    $data = json_decode($request->getContent(), TRUE);
    
    if (empty($data['username']) || empty($data['password'])) {
      $response = new JsonResponse([
        'error' => 'Username and password are required'
      ], 400);
      $this->addCorsHeaders($response);
      return $response;
    }

    $username = $data['username'];
    $password = $data['password'];

    // Load user by username
    $users = \Drupal::entityTypeManager()
      ->getStorage('user')
      ->loadByProperties(['name' => $username]);

    if (empty($users)) {
      $response = new JsonResponse([
        'error' => 'Invalid credentials'
      ], 401);
      $this->addCorsHeaders($response);
      return $response;
    }

    $user = reset($users);
    
    // Check password
    $password_hasher = \Drupal::service('password');
    if (!$password_hasher->check($password, $user->getPassword())) {
      $response = new JsonResponse([
        'error' => 'Invalid credentials'
      ], 401);
      $this->addCorsHeaders($response);
      return $response;
    }

    // Check if user is active
    if (!$user->isActive()) {
      $response = new JsonResponse([
        'error' => 'Account is blocked'
      ], 401);
      $this->addCorsHeaders($response);
      return $response;
    }

    // Log in the user
    user_login_finalize($user);

    // Get user roles (excluding 'authenticated')
    $roles = array_diff($user->getRoles(), ['authenticated']);
    $primary_role = empty($roles) ? 'authenticated' : reset($roles);

    $response = new JsonResponse([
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
      ],
      'token' => \Drupal::csrfToken()->get('user/' . $user->id())
    ]);
    
    $this->addCorsHeaders($response);
    return $response;
  }

  /**
   * Logout endpoint.
   */
  public function logout() {
    user_logout();
    $response = new JsonResponse(['success' => true]);
    $this->addCorsHeaders($response);
    return $response;
  }

  /**
   * Get current user info.
   */
  public function currentUser() {
    $user = \Drupal::currentUser();
    
    if ($user->isAnonymous()) {
      return new JsonResponse([
        'error' => 'Not authenticated'
      ], 401);
    }

    $user_entity = User::load($user->id());
    $roles = array_diff($user->getRoles(), ['authenticated']);
    $primary_role = empty($roles) ? 'authenticated' : reset($roles);

    $response = new JsonResponse([
      'user' => [
        'id' => $user->id(),
        'uuid' => $user_entity->uuid(),
        'name' => $user->getDisplayName(),
        'email' => $user->getEmail(),
        'role' => $primary_role,
        'isActive' => $user_entity->isActive(),
        'createdAt' => date('c', $user_entity->getCreatedTime()),
        'updatedAt' => date('c', $user_entity->getChangedTime()),
      ]
    ]);
    
    $this->addCorsHeaders($response);
    return $response;
  }

  /**
   * Add CORS headers to response.
   */
  private function addCorsHeaders(JsonResponse $response) {
    $response->headers->set('Access-Control-Allow-Origin', 'http://localhost:3001');
    $response->headers->set('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    $response->headers->set('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-CSRF-Token');
    $response->headers->set('Access-Control-Allow-Credentials', 'true');
  }

}