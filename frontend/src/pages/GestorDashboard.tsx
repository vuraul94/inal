import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { usersApi, sedesApi } from '../services/api'
import {
  Users,
  Building2,
  FileText,
  TrendingUp,
  AlertTriangle,
  CheckCircle,
  Clock,
  Download,
  Plus,
  Search
} from 'lucide-react'

// Mock alerts data - this would come from alerts API when implemented


export default function GestorDashboard() {
  const [selectedPeriod, setSelectedPeriod] = useState('week')
  const [users, setUsers] = useState<any[]>([])
  const [sedes, setSedes] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const navigate = useNavigate()

  // Load data from backend
  useEffect(() => {
    const loadData = async () => {
      try {
        console.log('🔍 Loading dashboard data from API...')

        const [usersResponse, sedesResponse] = await Promise.all([
          usersApi.getUsers(),
          sedesApi.getSedes()
        ])

        console.log('✅ Dashboard data loaded:', { users: usersResponse, sedes: sedesResponse })

        setUsers(usersResponse.users)
        setSedes(sedesResponse.sedes)
      } catch (error) {
        console.error('❌ Error loading dashboard data:', error)
      } finally {
        setIsLoading(false)
      }
    }

    loadData()
  }, [])

  // Calculate metrics from real data
  const regentes = users.filter(user => user.role === 'regente')
  const globalMetrics = {
    totalSedes: sedes.length,
    totalUsers: users.length,
    activeRegentes: regentes.filter(r => r.isActive).length,
    pendingReports: 15, // This would come from reports API when implemented
    completedToday: 32, // This would come from activity API when implemented
    complianceRate: 94.2 // This would be calculated from reports when implemented
  }

  // Mock alerts using real sede names - this would come from alerts API when implemented
  const recentAlerts = sedes.length > 0 ? [
    { id: 1, sede: sedes[1]?.name || 'Sede', type: 'Temperatura fuera de rango', priority: 'high', time: '2 horas' },
    { id: 2, sede: sedes[0]?.name || 'Sede', type: 'Registro pendiente limpieza', priority: 'medium', time: '4 horas' },
    { id: 3, sede: sedes[2]?.name || 'Sede', type: 'Vencimiento certificación', priority: 'low', time: '1 día' },
  ] : []

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-96">
        <div className="text-center">
          <div className="w-8 h-8 bg-brand-green rounded-full animate-pulse mx-auto mb-2"></div>
          <p className="text-gray-600">Cargando dashboard...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Panel de Control Global</h1>
          <p className="text-gray-600">Vista general de la organización</p>
        </div>
        <div className="flex items-center space-x-3">
          <select 
            value={selectedPeriod}
            onChange={(e) => setSelectedPeriod(e.target.value)}
            className="form-input"
          >
            <option value="today">Hoy</option>
            <option value="week">Esta semana</option>
            <option value="month">Este mes</option>
            <option value="quarter">Trimestre</option>
          </select>
          <button className="btn-primary flex items-center space-x-2">
            <Download size={16} />
            <span>Exportar Reporte</span>
          </button>
        </div>
      </div>

      {/* Métricas principales */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="card p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total Sedes</p>
              <p className="text-3xl font-bold text-gray-900">{globalMetrics.totalSedes}</p>
            </div>
            <Building2 className="h-8 w-8 text-blue-500" />
          </div>
        </div>

        <div className="card p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total Usuarios</p>
              <p className="text-3xl font-bold text-gray-900">{globalMetrics.totalUsers}</p>
            </div>
            <Users className="h-8 w-8 text-green-500" />
          </div>
        </div>

        <div className="card p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Regentes Activos</p>
              <p className="text-3xl font-bold text-gray-900">{globalMetrics.activeRegentes}</p>
            </div>
            <CheckCircle className="h-8 w-8 text-brand-green" />
          </div>
        </div>

        <div className="card p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Cumplimiento</p>
              <p className="text-3xl font-bold text-gray-900">{globalMetrics.complianceRate}%</p>
            </div>
            <TrendingUp className="h-8 w-8 text-brand-orange" />
          </div>
        </div>
      </div>

      {/* Alertas y actividad reciente */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          {/* Lista de sedes */}
          <div className="card p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-gray-900">Sedes y Cumplimiento</h2>
              <button
                className="btn-primary flex items-center space-x-2"
                onClick={() => navigate('/sedes')}
              >
                <Plus size={16} />
                <span>Nueva Sede</span>
              </button>
            </div>
            
            <div className="space-y-4">
              {sedes.map((sede) => {
                // Mock compliance for now - this would come from reports API later
                const compliance = Math.floor(Math.random() * 20) + 80 // Random between 80-100

                // Count users by role assigned to this sede
                const sedeUsers = users.filter(user => user.assignedSede?.id === sede.id)
                const regenteCount = sedeUsers.filter(user => user.role === 'regente').length
                const supervisorCount = sedeUsers.filter(user => user.role === 'supervisor').length
                const operarioCount = sedeUsers.filter(user => user.role === 'operario').length
                const totalUsers = sede.userCount

                return (
                  <div key={sede.id} className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="font-medium text-gray-900">{sede.name}</h3>
                        <p className="text-sm text-gray-600">
                          {regenteCount} Regentes • {supervisorCount} Supervisores • {operarioCount} Operarios
                        </p>
                        <p className="text-xs text-gray-500 mt-1">{sede.direccion}</p>
                        <p className="text-xs text-blue-600 mt-1">Total usuarios: {totalUsers}</p>
                      </div>
                      <div className="text-right">
                        <div className={`text-lg font-semibold ${
                          compliance >= 95 ? 'text-green-600' :
                          compliance >= 90 ? 'text-yellow-600' : 'text-red-600'
                        }`}>
                          {compliance}%
                        </div>
                        <p className="text-xs text-gray-500">Cumplimiento</p>
                      </div>
                    </div>

                    {/* Barra de progreso */}
                    <div className="mt-3">
                      <div className="bg-gray-200 rounded-full h-2">
                        <div
                          className={`h-2 rounded-full ${
                            compliance >= 95 ? 'bg-green-500' :
                            compliance >= 90 ? 'bg-yellow-500' : 'bg-red-500'
                          }`}
                          style={{ width: `${compliance}%` }}
                        ></div>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>

        <div className="space-y-6">
          {/* Alertas recientes */}
          <div className="card p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Alertas Recientes</h2>
            <div className="space-y-3">
              {recentAlerts.map((alert) => (
                <div key={alert.id} className="flex items-start space-x-3">
                  <AlertTriangle className={`h-5 w-5 mt-0.5 ${
                    alert.priority === 'high' ? 'text-red-500' :
                    alert.priority === 'medium' ? 'text-yellow-500' : 'text-blue-500'
                  }`} />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900">{alert.type}</p>
                    <p className="text-sm text-gray-600">{alert.sede}</p>
                    <p className="text-xs text-gray-500">Hace {alert.time}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Estadísticas rápidas */}
          <div className="card p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Actividad Hoy</h2>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <CheckCircle className="h-4 w-4 text-green-500" />
                  <span className="text-sm text-gray-600">Completados</span>
                </div>
                <span className="font-medium">{globalMetrics.completedToday}</span>
              </div>
              
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <Clock className="h-4 w-4 text-yellow-500" />
                  <span className="text-sm text-gray-600">Pendientes</span>
                </div>
                <span className="font-medium">{globalMetrics.pendingReports}</span>
              </div>
              
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <FileText className="h-4 w-4 text-blue-500" />
                  <span className="text-sm text-gray-600">Reportes</span>
                </div>
                <span className="font-medium">8</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Acciones rápidas */}
      <div className="card p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Acciones Rápidas</h2>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <button
            className="btn-secondary flex items-center justify-center space-x-2 py-3"
            onClick={() => navigate('/regentes')}
          >
            <Users size={16} />
            <span>Gestionar Regentes</span>
          </button>

          <button
            className="btn-secondary flex items-center justify-center space-x-2 py-3"
            onClick={() => navigate('/sedes')}
          >
            <Building2 size={16} />
            <span>Administrar Sedes</span>
          </button>

          <button
            className="btn-secondary flex items-center justify-center space-x-2 py-3"
            onClick={() => alert('Funcionalidad de reportes globales próximamente')}
          >
            <FileText size={16} />
            <span>Reportes Globales</span>
          </button>

          <button
            className="btn-secondary flex items-center justify-center space-x-2 py-3"
            onClick={() => alert('Funcionalidad de auditoría próximamente')}
          >
            <Search size={16} />
            <span>Auditoría Sistema</span>
          </button>
        </div>
      </div>
    </div>
  )
}