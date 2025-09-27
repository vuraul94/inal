import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Eye, EyeOff } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'

export default function LoginPage() {
  const [credentials, setCredentials] = useState({
    username: '',
    password: '',
  })
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  // const [acceptTerms, setAcceptTerms] = useState(false)
  
  const { login } = useAuth()
  const navigate = useNavigate()

  const handleSubmit = async () => {
    console.log('📝 Login button clicked')
    
    // if (!acceptTerms) {
    //   setError('Debe aceptar los términos de confidencialidad')
    //   return
    // }

    setIsLoading(true)
    setError('')

    try {
      const result = await login(credentials)
      
      if (result.success) {
        console.log('🚀 LoginPage: Login successful, navigating to dashboard...')
        // Navigate based on user role
        navigate('/dashboard')
      } else {
        console.log('❌ LoginPage: Login failed:', result.error)
        setError(result.error || 'Error al iniciar sesión')
      }
    } catch (error) {
      console.error('💥 LoginPage: Unexpected error:', error)
      setError('Error inesperado al iniciar sesión')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="bg-white rounded-lg shadow-lg p-8">
          {/* Logo */}
          <div className="text-center mb-8">
            <div className="inline-flex items-center space-x-2 mb-4">
              <div className="w-10 h-10 bg-gradient-to-r from-brand-green to-brand-orange rounded-lg flex items-center justify-center">
                <span className="text-white font-bold">IA</span>
              </div>
              <div className="text-left">
                <h1 className="text-lg font-semibold text-gray-900">INNOVACIÓN</h1>
                <p className="text-sm text-brand-orange">ALIMENTARIA</p>
              </div>
            </div>
          </div>

          {/* Login Form */}
          <div className="space-y-6">
            {/* Username */}
            <div>
              <label htmlFor="username" className="block text-sm font-medium text-gray-700 mb-2">
                Nombre de Usuario
              </label>
              <input
                id="username"
                type="text"
                value={credentials.username}
                onChange={(e) => setCredentials({ ...credentials, username: e.target.value })}
                className="form-input"
                placeholder="Ingresar Nombre de Usuario"
                required
              />
            </div>

            {/* Password */}
            <div>
              <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-2">
                Contraseña
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  value={credentials.password}
                  onChange={(e) => setCredentials({ ...credentials, password: e.target.value })}
                  className="form-input pr-10"
                  placeholder="Ingresar Contraseña"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center"
                >
                  {showPassword ? (
                    <EyeOff className="h-5 w-5 text-gray-400" />
                  ) : (
                    <Eye className="h-5 w-5 text-gray-400" />
                  )}
                </button>
              </div>
            </div>

            {/* Terms checkbox */}
             {/* <div className="flex items-center">
              <input
                id="terms"
                type="checkbox"
                checked={acceptTerms}
                onChange={(e) => setAcceptTerms(e.target.checked)}
                className="h-4 w-4 text-brand-green focus:ring-brand-green border-gray-300 rounded"
              />
              <label htmlFor="terms" className="ml-2 block text-sm text-gray-700">
                Acepto los términos de confidencialidad
              </label>
            </div>
            */}
            {/* Error message */}
            {error && (
              <div className="text-red-600 text-sm text-center">
                {error}
              </div>
            )}

            {/* Submit button */}
            <button
              type="button"
              onClick={handleSubmit}
              disabled={isLoading}
              className="w-full btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? 'Entrando...' : 'Entrar'}
            </button>

            {/* Forgot password */}
            <div className="text-center">
              <a href="#" className="text-sm text-gray-600 hover:text-gray-900 underline">
                Olvidé mi contraseña
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}