import { Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import LoginPage from './pages/LoginPage'
import GestorDashboard from './pages/GestorDashboard'
import RegentesManagement from './pages/RegentesManagement'
import SedesManagement from './pages/SedesManagement'
import DashboardPage from './pages/DashboardPage'
import { useAuth } from './contexts/AuthContext'

function App() {
  const { isAuthenticated, user, isLoading } = useAuth()

  console.log('🔄 App render - isAuthenticated:', isAuthenticated, 'user:', user?.name, 'isLoading:', isLoading)

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="w-8 h-8 bg-brand-green rounded-full animate-pulse mx-auto mb-2"></div>
          <p className="text-gray-600">Cargando...</p>
        </div>
      </div>
    )
  }

  // Redirect to appropriate dashboard based on role
  const getDashboardRoute = () => {
    switch (user?.role) {
      case 'gestor':
        return <GestorDashboard />
      case 'regente':
      case 'supervisor':
      case 'operario':
      default:
        return <DashboardPage />
    }
  }

  if (!isAuthenticated) {
    return (
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/*" element={<Navigate to="/login" />} />
      </Routes>
    )
  }

  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" />} />
        <Route path="/login" element={<Navigate to="/dashboard" />} />
        <Route path="/dashboard" element={getDashboardRoute()} />
        <Route path="/gestor" element={user?.role === 'gestor' ? <GestorDashboard /> : <Navigate to="/dashboard" />} />
        <Route path="/regentes" element={user?.role === 'gestor' ? <RegentesManagement /> : <Navigate to="/dashboard" />} />
        <Route path="/sedes" element={user?.role === 'gestor' ? <SedesManagement /> : <Navigate to="/dashboard" />} />
        {/* Add more role-specific routes as needed */}
      </Routes>
    </Layout>
  )
}

export default App