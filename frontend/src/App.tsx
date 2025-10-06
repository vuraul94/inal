import { Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import LoginPage from './pages/LoginPage'
import GestorDashboard from './pages/GestorDashboard'
import RegenteDashboard from './pages/RegenteDashboard'
import SupervisorDashboard from './pages/SupervisorDashboard'
import OperatorDashboard from './pages/OperatorDashboard'
import TemplateResponseForm from './pages/TemplateResponseForm'
import DocumentManagement from './pages/DocumentManagement'
import SupervisorManagement from './pages/SupervisorManagement'
import RegentesManagement from './pages/RegentesManagement'
import SedesManagement from './pages/SedesManagement'
import ReportesGlobales from './pages/ReportesGlobales'
import MisRegistros from './pages/MisRegistros'
import OperatorDocuments from './pages/OperatorDocuments'
import AnalisisDatos from './pages/AnalisisDatos'
import AuditoriaSistema from './pages/AuditoriaSistema'
import DashboardPage from './pages/DashboardPage'
import Templates from './pages/Templates'
import OperatorsManagement from './pages/OperatorsManagement'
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
        return <RegenteDashboard />
      case 'supervisor':
        return <SupervisorDashboard />
      case 'operario':
        return <OperatorDashboard />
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

        {/* Gestor routes */}
        <Route path="/gestor" element={user?.role === 'gestor' ? <GestorDashboard /> : <Navigate to="/dashboard" />} />
        <Route path="/regentes" element={user?.role === 'gestor' ? <RegentesManagement /> : <Navigate to="/dashboard" />} />
        <Route path="/sedes" element={user?.role === 'gestor' ? <SedesManagement /> : <Navigate to="/dashboard" />} />
        <Route path="/reportes" element={user?.role === 'gestor' ? <ReportesGlobales /> : <Navigate to="/dashboard" />} />
        <Route path="/auditoria" element={user?.role === 'gestor' ? <AuditoriaSistema /> : <Navigate to="/dashboard" />} />

        {/* Regente routes */}
        <Route path="/documentos" element={user?.role === 'regente' || user?.role === 'operario' ? (user?.role === 'regente' ? <DocumentManagement /> : <OperatorDocuments />) : <Navigate to="/dashboard" />} />
        <Route path="/supervisores" element={user?.role === 'regente' ? <SupervisorManagement /> : <Navigate to="/dashboard" />} />
        <Route path="/plantillas" element={user?.role === 'regente' ? <Templates /> : <Navigate to="/dashboard" />} />
        <Route path="/analisis" element={user?.role === 'regente' ? <AnalisisDatos /> : <Navigate to="/dashboard" />} />

        {/* Supervisor routes */}
        <Route path="/operarios" element={user?.role === 'supervisor' ? <OperatorsManagement /> : <Navigate to="/dashboard" />} />

        {/* Operator routes */}
        <Route path="/plantilla/:id" element={user?.role === 'operario' ? <TemplateResponseForm /> : <Navigate to="/dashboard" />} />
        <Route path="/mis-registros" element={user?.role === 'operario' ? <MisRegistros /> : <Navigate to="/dashboard" />} />
      </Routes>
    </Layout>
  )
}

export default App