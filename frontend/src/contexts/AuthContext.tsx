import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react'
import { User, LoginCredentials } from '../types'
import { authApi } from '../services/api'

interface AuthContextType {
  user: User | null
  isAuthenticated: boolean
  isLoading: boolean
  login: (credentials: LoginCredentials) => Promise<{ success: boolean; error?: string }>
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

interface AuthProviderProps {
  children: ReactNode
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<User | null>(null)
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [isLoading, setIsLoading] = useState(true)

  // Check for existing auth on mount by calling the backend
  useEffect(() => {
    const checkAuth = async () => {
      try {
        console.log('🔍 AuthProvider checking current user...')
        const response = await authApi.getCurrentUser()
        console.log('✅ Found authenticated user:', response.user.name)
        setUser(response.user)
        setIsAuthenticated(true)
      } catch (error) {
        console.log('👤 No authenticated user found')
        setUser(null)
        setIsAuthenticated(false)
      } finally {
        setIsLoading(false)
      }
    }

    checkAuth()
  }, [])

  const login = async (credentials: LoginCredentials) => {
    try {
      console.log('🔐 AuthProvider login attempt:', credentials.username)
      const response = await authApi.login(credentials)
      console.log('📩 AuthProvider login response:', response)
      
      if (response.success) {
        // Store CSRF token for future requests
        if (response.token) {
          localStorage.setItem('csrf_token', response.token)
        }
        
        console.log('✅ AuthProvider setting user state:', response.user.name)
        setUser(response.user)
        setIsAuthenticated(true)
        
        return { success: true }
      } else {
        throw new Error('Login failed')
      }
    } catch (error: any) {
      console.error('❌ AuthProvider login error:', error)
      const errorMessage = error.response?.data?.error || 'Credenciales inválidas'
      return { success: false, error: errorMessage }
    }
  }

  const logout = async () => {
    try {
      await authApi.logout()
    } catch (error) {
      console.error('Logout API call failed:', error)
    }
    
    console.log('🚪 AuthProvider logout')
    localStorage.removeItem('csrf_token')
    setUser(null)
    setIsAuthenticated(false)
  }

  const value = {
    user,
    isAuthenticated,
    isLoading,
    login,
    logout,
  }

  console.log('🔄 AuthProvider render - isAuthenticated:', isAuthenticated, 'user:', user?.name)

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}