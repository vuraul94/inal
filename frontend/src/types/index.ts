// User types based on the application hierarchy
export interface User {
  id: string
  uuid: string
  name: string
  email: string
  role: UserRole
  isActive: boolean
  assignedSede?: AssignedSede | null
  createdBy?: string | null
  createdAt: string
  updatedAt: string
  lastAccess?: string | null
}

export interface AssignedSede {
  id: string
  name: string
  codigo: string
}

export interface Sede {
  id: string
  uuid: string
  name: string
  codigo: string
  direccion: string
  telefono: string
  userCount: number
  createdBy: string
  createdAt: string
  updatedAt: string
}

export type UserRole = 
  | 'administrador_sistema'
  | 'gestor'
  | 'regente'
  | 'supervisor'
  | 'operario'

// Authentication types
export interface AuthState {
  user: User | null
  isAuthenticated: boolean
  token: string | null
}

export interface LoginCredentials {
  username: string
  password: string
}

// Content types for food industry compliance
export interface ComplianceRecord {
  id: string
  uuid: string
  title: string
  type: string
  status: 'pending' | 'completed' | 'in-progress'
  assignedTo?: User
  createdBy: User
  createdAt: string
  updatedAt: string
  data: Record<string, any>
}

// Dashboard data types
export interface DashboardCard {
  id: string
  title: string
  status: 'pending' | 'completed' | 'in-progress'
  description?: string
  dueDate?: string
}

export interface ApiResponse<T> {
  data: T
  meta?: {
    count: number
    total: number
    page: number
    pages: number
  }
}

// MCP types
export interface McpStatus {
  status: string
  version: string
  application: string
  protocol: string
  endpoints: Record<string, string>
}