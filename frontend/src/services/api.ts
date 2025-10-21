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

  updateUser: (id: string, userData: { name?: string; email?: string; password?: string; assigned_sede?: string | string[] | null; isActive?: boolean }) =>
    api.put(`/users/${id}`, userData).then((res) => res.data),

  deleteUser: (id: string, password: string) =>
    api.delete(`/users/${id}`, { data: { password } }).then((res) => res.data),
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

  deleteSede: (id: string, password: string) =>
    api.delete(`/sedes/${id}`, { data: { password } }).then((res) => res.data),
}

// Supervisors API endpoints (for regentes)
export const supervisorsApi = {
  getSupervisors: (): Promise<{ count: number; supervisors: any[]; regenteSedes: string[] }> =>
    api.get('/supervisors').then((res) => res.data),

  createSupervisor: (supervisorData: { name: string; email: string; password: string; assigned_sede?: string }) =>
    api.post('/supervisors', supervisorData).then((res) => res.data),
}

// Documents API endpoints
export const documentsApi = {
  getDocuments: (): Promise<{ count: number; documents: any[] }> =>
    api.get('/documents').then((res) => res.data),

  createDocument: (documentData: { title: string; body?: string; operatorAccess?: boolean; supervisorAccess?: string[] }) =>
    api.post('/documents', documentData).then((res) => res.data),

  getDocumentById: (id: string) =>
    api.get(`/documents/${id}`).then((res) => res.data),

  updateDocument: (id: string, documentData: { title?: string; body?: string; operatorAccess?: boolean; supervisorAccess?: string[] }) =>
    api.put(`/documents/${id}`, documentData).then((res) => res.data),

  deleteDocument: (id: string, password: string) =>
    api.delete(`/documents/${id}`, { data: { password } }).then((res) => res.data),

  uploadFile: (entityType: string, entityId: string, file: File) => {
    const formData = new FormData()
    formData.append('file', file)
    return api.post(`/upload/${entityType}/${entityId}`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    }).then((res) => res.data)
  },

  deleteFile: (fileId: string) =>
    api.delete(`/files/${fileId}`).then((res) => res.data),
}

// Templates API endpoints
export const templatesApi = {
  getTemplates: (): Promise<{ count: number; templates: any[] }> =>
    api.get('/templates').then((res) => res.data),

  createTemplate: (templateData: { title: string; description?: string; fields: any[]; operatorAccess?: boolean; supervisorAccess?: string[] }) =>
    api.post('/templates', templateData).then((res) => res.data),

  getTemplateById: (id: string) =>
    api.get(`/templates/${id}`).then((res) => res.data),

  updateTemplate: (id: string, templateData: { title?: string; description?: string; fields?: any[]; operatorAccess?: boolean; supervisorAccess?: string[] }) =>
    api.put(`/templates/${id}`, templateData).then((res) => res.data),

  deleteTemplate: (id: string, password: string) =>
    api.delete(`/templates/${id}`, { data: { password } }).then((res) => res.data),
}

// Template Responses API endpoints
export const templateResponsesApi = {
  getResponses: (): Promise<{ count: number; responses: any[] }> =>
    api.get('/template-responses').then((res) => res.data),

  createResponse: (responseData: { templateId: string; responses: Record<string, any>; status?: 'draft' | 'submitted' }) =>
    api.post('/template-responses', responseData).then((res) => res.data),

  getResponseById: (id: string) =>
    api.get(`/template-responses/${id}`).then((res) => res.data),

  updateResponse: (id: string, responseData: { responses?: Record<string, any>; status?: 'draft' | 'submitted' }) =>
    api.put(`/template-responses/${id}`, responseData).then((res) => res.data),

  deleteResponse: (id: string, password: string) =>
    api.delete(`/template-responses/${id}`, { data: { password } }).then((res) => res.data),

  getResponsesByTemplate: (templateId: string) =>
    api.get(`/templates/${templateId}/responses`).then((res) => res.data),

  reviewResponse: (id: string, reviewData: { status?: 'reviewed' | 'approved' | 'rejected'; reviewNotes?: string }) =>
    api.post(`/template-responses/${id}/review`, reviewData).then((res) => res.data),
}

// Operators API endpoints (for supervisors)
export const operatorsApi = {
  getOperators: (): Promise<{ count: number; operators: any[] }> =>
    api.get('/operators').then((res) => res.data),

  createOperator: (operatorData: { name: string; email: string; password: string; phone?: string }) =>
    api.post('/operators', operatorData).then((res) => res.data),

  updateOperator: (id: string, operatorData: { name?: string; email?: string; password?: string; phone?: string }) =>
    api.put(`/operators/${id}`, operatorData).then((res) => res.data),

  deleteOperator: (id: string, password: string) =>
    api.delete(`/operators/${id}`, { data: { password } }).then((res) => res.data),

  toggleOperatorStatus: (id: string) =>
    api.patch(`/operators/${id}/toggle-status`).then((res) => res.data),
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