import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { User, LoginCredentials } from '../types'
import { authApi } from '../services/api'

export function useAuth() {
  const [user, setUser] = useState<User | null>(null)
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const navigate = useNavigate()

  useEffect(() => {
    const token = localStorage.getItem('auth_token')
    const userData = localStorage.getItem('user_data')
    
    if (token && userData) {
      try {
        const parsedUser = JSON.parse(userData)
        setUser(parsedUser)
        setIsAuthenticated(true)
      } catch (error) {
        // If user data is corrupted, clear storage
        localStorage.removeItem('auth_token')
        localStorage.removeItem('user_data')
      }
    }
    setIsLoading(false)
  }, [])

  const login = async (credentials: LoginCredentials) => {
    try {
      console.log('🔐 Attempting login with:', credentials.username)
      const response = await authApi.login(credentials)
      console.log('📩 Login response:', response)
      
      if (response.success) {
        localStorage.setItem('auth_token', response.token)
        localStorage.setItem('user_data', JSON.stringify(response.user))
        setUser(response.user)
        setIsAuthenticated(true)
        
        console.log('✅ Login successful - user and auth state updated')
        return { success: true, user: response.user }
      } else {
        throw new Error('Login failed')
      }
    } catch (error: any) {
      console.error('❌ Login error:', error)
      console.error('❌ Error response:', error.response)
      const errorMessage = error.response?.data?.error || 'Credenciales inválidas'
      return { success: false, error: errorMessage }
    }
  }

  const logout = async () => {
    try {
      await authApi.logout()
    } catch (error) {
      // Continue with logout even if API call fails
      console.error('Logout API call failed:', error)
    }
    
    localStorage.removeItem('auth_token')
    localStorage.removeItem('user_data')
    setUser(null)
    setIsAuthenticated(false)
    
    // Navigate to login page after logout
    navigate('/login')
  }

  return {
    user,
    isAuthenticated,
    isLoading,
    login,
    logout,
  }
}