import axios from 'axios'
import { ApiResponse, McpStatus, User, LoginCredentials } from '../types'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true, // Important: This sends cookies with requests
})

// Request interceptor to add CSRF token if available
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('csrf_token')
  if (token) {
    config.headers['X-CSRF-Token'] = token
  }
  return config
})

// Response interceptor to handle auth errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Don't automatically redirect - let the component handle the error
      // The AuthContext will handle logout properly
      console.log('⚠️ API 401 error - authentication required')
    }
    return Promise.reject(error)
  }
)

// MCP API endpoints
export const mcpApi = {
  getStatus: (): Promise<McpStatus> =>
    api.get('/mcp/status').then((res) => res.data),
  
  getSchema: () =>
    api.get('/mcp/schema').then((res) => res.data),
  
  getEntities: (entityType: string) =>
    api.get(`/mcp/entities/${entityType}`).then((res) => res.data),
}

// Auth API endpoints
export const authApi = {
  login: (credentials: LoginCredentials): Promise<{ success: boolean; user: User; token: string }> =>
    api.post('/auth/login', credentials).then((res) => res.data),
  
  logout: () =>
    api.post('/auth/logout').then((res) => res.data),
  
  getCurrentUser: (): Promise<{ user: User }> =>
    api.get('/auth/user').then((res) => res.data),
}

// Users API endpoints
export const usersApi = {
  getUsers: (): Promise<{ count: number; users: User[] }> =>
    api.get('/users').then((res) => res.data),

  createUser: (userData: { name: string; email: string; password: string; role?: string; username?: string; assigned_sede?: string }) =>
    api.post('/users', userData).then((res) => res.data),

  getUserById: (id: string): Promise<{ user: User }> =>
    api.get(`/users/${id}`).then((res) => res.data),

  updateUser: (id: string, userData: { name?: string; email?: string; password?: string; assigned_sede?: string | null }) =>
    api.put(`/users/${id}`, userData).then((res) => res.data),

  deleteUser: (id: string) =>
    api.delete(`/users/${id}`).then((res) => res.data),
}

// Sedes API endpoints
export const sedesApi = {
  getSedes: (): Promise<{ count: number; sedes: any[] }> =>
    api.get('/sedes').then((res) => res.data),

  createSede: (sedeData: { name: string; codigo: string; direccion?: string; telefono?: string }) =>
    api.post('/sedes', sedeData).then((res) => res.data),

  getSedeById: (id: string) =>
    api.get(`/sedes/${id}`).then((res) => res.data),

  updateSede: (id: string, sedeData: { name?: string; codigo?: string; direccion?: string; telefono?: string }) =>
    api.put(`/sedes/${id}`, sedeData).then((res) => res.data),

  deleteSede: (id: string) =>
    api.delete(`/sedes/${id}`).then((res) => res.data),
}

// JSON:API endpoints for Drupal content
export const jsonApiClient = axios.create({
  baseURL: '/jsonapi',
  headers: {
    'Content-Type': 'application/vnd.api+json',
    'Accept': 'application/vnd.api+json',
  },
  withCredentials: true, // Important: This sends cookies with requests
})

// Add the same interceptors to JSON API client
jsonApiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('csrf_token')
  if (token) {
    config.headers['X-CSRF-Token'] = token
  }
  return config
})

export const drupalApi = {
  getUsers: () =>
    jsonApiClient.get('/user/user').then((res) => res.data),
  
  getComplianceRecords: (type?: string) => {
    const url = type ? `/node/${type}` : '/node/node'
    return jsonApiClient.get(url).then((res) => res.data)
  },
  
  createRecord: (type: string, data: any) =>
    jsonApiClient.post(`/node/${type}`, data).then((res) => res.data),
  
  updateRecord: (type: string, id: string, data: any) =>
    jsonApiClient.patch(`/node/${type}/${id}`, data).then((res) => res.data),
}

export default api