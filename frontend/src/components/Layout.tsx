import { ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Home, User, LogOut, FileText, Users, Shield, BarChart3 } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'

interface LayoutProps {
  children: ReactNode
}

export default function Layout({ children }: LayoutProps) {
  const { user, logout } = useAuth()
  const location = useLocation()

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Sidebar */}
      <div className="w-64 bg-white shadow-sm border-r border-gray-200">
        {/* Logo */}
        <div className="p-6 border-b border-gray-200">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 bg-gradient-to-r from-brand-green to-brand-orange rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-sm">IA</span>
            </div>
            <div>
              <h1 className="text-sm font-semibold text-gray-900">INNOVACIÓN</h1>
              <p className="text-xs text-brand-orange">ALIMENTARIA</p>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="p-4 space-y-2">
          <Link
            to="/dashboard"
            className={`flex items-center space-x-3 p-3 rounded-lg ${
              location.pathname === '/' || location.pathname === '/dashboard'
                ? 'bg-brand-light-green text-brand-dark-green'
                : 'text-gray-600 hover:bg-gray-50'
            }`}
          >
            <Home size={20} />
            <span className="font-medium">General</span>
          </Link>
          
          {/* Role-specific navigation */}
          {user?.role === 'gestor' && (
            <>
              <Link
                to="/regentes"
                className={`flex items-center space-x-3 p-3 rounded-lg ${
                  location.pathname === '/regentes'
                    ? 'bg-brand-light-green text-brand-dark-green'
                    : 'text-gray-600 hover:bg-gray-50'
                }`}
              >
                <User size={20} />
                <span>Gestión Regentes</span>
              </Link>
              <Link
                to="/sedes"
                className={`flex items-center space-x-3 p-3 rounded-lg ${
                  location.pathname === '/sedes'
                    ? 'bg-brand-light-green text-brand-dark-green'
                    : 'text-gray-600 hover:bg-gray-50'
                }`}
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                </svg>
                <span>Administrar Sedes</span>
              </Link>
              <Link
                to="/reportes"
                className={`flex items-center space-x-3 p-3 rounded-lg ${
                  location.pathname === '/reportes'
                    ? 'bg-brand-light-green text-brand-dark-green'
                    : 'text-gray-600 hover:bg-gray-50'
                }`}
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                <span>Reportes Globales</span>
              </Link>
            </>
          )}

          {/* Regente navigation */}
          {user?.role === 'regente' && (
            <>
              <Link
                to="/documentos"
                className={`flex items-center space-x-3 p-3 rounded-lg ${
                  location.pathname === '/documentos'
                    ? 'bg-brand-light-green text-brand-dark-green'
                    : 'text-gray-600 hover:bg-gray-50'
                }`}
              >
                <FileText size={20} />
                <span>Documentos</span>
              </Link>
              <Link
                to="/supervisores"
                className={`flex items-center space-x-3 p-3 rounded-lg ${
                  location.pathname === '/supervisores'
                    ? 'bg-brand-light-green text-brand-dark-green'
                    : 'text-gray-600 hover:bg-gray-50'
                }`}
              >
                <Users size={20} />
                <span>Supervisores</span>
              </Link>
              <Link
                to="/plantillas"
                className={`flex items-center space-x-3 p-3 rounded-lg ${
                  location.pathname === '/plantillas'
                    ? 'bg-brand-light-green text-brand-dark-green'
                    : 'text-gray-600 hover:bg-gray-50'
                }`}
              >
                <Shield size={20} />
                <span>Plantillas</span>
              </Link>
              <Link
                to="/analisis"
                className={`flex items-center space-x-3 p-3 rounded-lg ${
                  location.pathname === '/analisis'
                    ? 'bg-brand-light-green text-brand-dark-green'
                    : 'text-gray-600 hover:bg-gray-50'
                }`}
              >
                <BarChart3 size={20} />
                <span>Análisis de Datos</span>
              </Link>
            </>
          )}

          <Link
            to="/profile"
            className={`flex items-center space-x-3 p-3 rounded-lg ${
              location.pathname === '/profile'
                ? 'bg-brand-light-green text-brand-dark-green'
                : 'text-gray-600 hover:bg-gray-50'
            }`}
          >
            <User size={20} />
            <span>Mi Perfil</span>
          </Link>
        </nav>

        {/* Logout button */}
        <div className="">
          <button
            onClick={logout}
            className="flex items-center space-x-3 p-3 w-full rounded-lg text-gray-600 hover:bg-gray-50"
          >
            <LogOut size={20} />
            <span>Cerrar Sesión</span>
          </button>
        </div>
      </div>

      {/* Main content */}
      <div className="flex-1 flex flex-col">
        {/* Header */}
        <header className="bg-white border-b border-gray-200 px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-semibold text-gray-900">
                {user?.role === 'gestor' ? 'Panel de Control Global' : 'Inicio'}
              </h2>
              <p className="text-sm text-gray-600">{user?.name} • {user?.role}</p>
            </div>
            <div className="flex items-center space-x-4">
              <div className="text-right mr-3">
                <p className="text-sm font-medium text-gray-900">{user?.name}</p>
                <p className="text-xs text-gray-500 capitalize">{user?.role}</p>
              </div>
              <div className="w-8 h-8 bg-gray-300 rounded-full overflow-hidden">
                <img
                  src="https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?ixlib=rb-1.2.1&ixid=eyJhcHBfaWQiOjEyMDd9&auto=format&fit=facearea&facepad=2&w=256&h=256&q=80"
                  alt="User avatar"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 p-6">
          {children}
        </main>
      </div>
    </div>
  )
}