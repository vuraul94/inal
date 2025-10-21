import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Users,
  CheckCircle,
  Clock,
  AlertCircle,
  FileText,
  TrendingUp,
  Download,
  Plus,
  Eye,
  Edit,
  UserPlus,
  BarChart3,
  Shield,
  CheckSquare
} from 'lucide-react'
import { templateResponsesApi, templatesApi, operatorsApi } from '../services/api'
import ResponseDetailModal from '../components/ResponseDetailModal'
import ResponsesListModal from '../components/ResponsesListModal'

interface TeamMember {
  id: string
  name: string
  email: string
  isActive: boolean
  lastActivity: string
}

interface PendingTask {
  id: string
  templateTitle: string
  operatorName: string
  submittedAt: string
  status: 'submitted' | 'reviewed'
}

interface TeamMetric {
  id: string
  name: string
  value: number
  target: number
  status: 'good' | 'warning' | 'critical'
  icon: any
}

export default function SupervisorDashboard() {
  const navigate = useNavigate()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Real data from backend
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([])
  const [pendingTasks, setPendingTasks] = useState<PendingTask[]>([])
  const [templates, setTemplates] = useState<any[]>([])
  const [responses, setResponses] = useState<any[]>([])
  const [teamMetrics, setTeamMetrics] = useState<TeamMetric[]>([])

  // Modal states
  const [showResponseDetail, setShowResponseDetail] = useState(false)
  const [selectedResponse, setSelectedResponse] = useState<any>(null)
  const [showAllResponses, setShowAllResponses] = useState(false)
  const [responsesFilter, setResponsesFilter] = useState<'all' | 'pending' | 'reviewed'>('all')

  useEffect(() => {
    loadDashboardData()
  }, [])

  const loadDashboardData = async () => {
    try {
      setLoading(true)

      // Load operators, templates, and responses
      const [operatorsResponse, templatesResponse, responsesResponse] = await Promise.all([
        operatorsApi.getOperators(),
        templatesApi.getTemplates(),
        templateResponsesApi.getResponses()
      ])

      const operators = operatorsResponse.operators || []
      const templates = templatesResponse.templates || []
      const responses = responsesResponse.responses || []

      setTeamMembers(operators.map((op: any) => ({
        id: op.id,
        name: op.name,
        email: op.email,
        isActive: op.isActive,
        lastActivity: op.lastLogin || op.updatedAt
      })))
      setTemplates(templates)
      setResponses(responses)

      // Calculate metrics based on real data
      calculateTeamMetrics(responses, templates)

      // Extract pending tasks
      const pending = responses
        .filter((r: any) => r.status === 'submitted')
        .map((r: any) => ({
          id: r.id,
          templateTitle: r.templateTitle || 'Plantilla',
          operatorName: r.operatorName || 'Operario',
          submittedAt: r.updatedAt || r.createdAt,
          status: r.status
        }))
        .slice(0, 5)

      setPendingTasks(pending)

    } catch (err: any) {
      setError('Error al cargar datos: ' + (err.response?.data?.error || err.message))
    } finally {
      setLoading(false)
    }
  }

  const calculateTeamMetrics = (responses: any[], templates: any[]) => {
    const totalResponses = responses.length
    const submittedResponses = responses.filter(r => r.status === 'submitted').length
    const reviewedResponses = responses.filter(r => r.status === 'reviewed').length
    const activeTemplates = templates.filter(t => t.operatorAccess).length

    // Calculate completion rate
    const completionRate = totalResponses > 0 ? Math.round((reviewedResponses / totalResponses) * 100) : 0

    // Calculate pending rate
    const pendingRate = totalResponses > 0 ? Math.round((submittedResponses / totalResponses) * 100) : 0

    // Calculate productivity (responses per active template)
    const productivity = activeTemplates > 0 ? Math.round(totalResponses / activeTemplates) : 0

    setTeamMetrics([
      {
        id: '1',
        name: 'Registros Revisados',
        value: completionRate,
        target: 95,
        status: completionRate >= 95 ? 'good' : completionRate >= 80 ? 'warning' : 'critical',
        icon: CheckCircle
      },
      {
        id: '2',
        name: 'Pendientes de Revisión',
        value: submittedResponses,
        target: 0,
        status: submittedResponses === 0 ? 'good' : submittedResponses <= 5 ? 'warning' : 'critical',
        icon: Clock
      },
      {
        id: '3',
        name: 'Total Registros',
        value: totalResponses,
        target: 100,
        status: totalResponses >= 100 ? 'good' : totalResponses >= 50 ? 'warning' : 'critical',
        icon: FileText
      },
      {
        id: '4',
        name: 'Productividad',
        value: productivity,
        target: 10,
        status: productivity >= 10 ? 'good' : productivity >= 5 ? 'warning' : 'critical',
        icon: TrendingUp
      }
    ])
  }

  const handleApproveTask = async (taskId: string) => {
    try {
      setError('')
      await templateResponsesApi.reviewResponse(taskId, { status: 'reviewed' })
      await loadDashboardData()
    } catch (err: any) {
      setError('Error al aprobar tarea: ' + (err.response?.data?.error || err.message))
    }
  }

  const handleApproveResponse = async (id: string) => {
    try {
      await templateResponsesApi.reviewResponse(id, { status: 'approved' })
      await loadDashboardData()
    } catch (err: any) {
      setError('Error al aprobar: ' + (err.response?.data?.error || err.message))
    }
  }

  const handleRejectResponse = async (id: string) => {
    try {
      await templateResponsesApi.reviewResponse(id, { status: 'rejected' })
      await loadDashboardData()
    } catch (err: any) {
      setError('Error al rechazar: ' + (err.response?.data?.error || err.message))
    }
  }

  const handleViewDetail = (response: any) => {
    setSelectedResponse(response)
    setShowResponseDetail(true)
  }

  const handleShowAllResponses = (filter: 'all' | 'pending' | 'reviewed' = 'all') => {
    setResponsesFilter(filter)
    setShowAllResponses(true)
  }

  const getFilteredResponses = () => {
    switch (responsesFilter) {
      case 'pending':
        return responses.filter(r => r.status === 'submitted')
      case 'reviewed':
        return responses.filter(r => r.status === 'reviewed' || r.status === 'approved')
      default:
        return responses
    }
  }

  const handleExportTeamData = () => {
    // Generate CSV export of team responses
    const csvData = responses.map(response => ({
      id: response.id,
      templateTitle: response.templateTitle,
      operador: response.createdBy?.name || response.createdBy?.email || 'Desconocido',
      status: response.status,
      createdAt: response.createdAt,
      updatedAt: response.updatedAt
    }))

    const csvContent = "data:text/csv;charset=utf-8," +
      "ID,Plantilla,Operador,Estado,Creado,Actualizado\n" +
      csvData.map(row =>
        `${row.id},"${row.templateTitle}","${row.operador}",${row.status},${row.createdAt},${row.updatedAt}`
      ).join("\n")

    const encodedUri = encodeURI(csvContent)
    const link = document.createElement("a")
    link.setAttribute("href", encodedUri)
    link.setAttribute("download", `registros_equipo_${new Date().toISOString().slice(0, 10)}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'good': return 'text-green-600 bg-green-100'
      case 'warning': return 'text-yellow-600 bg-yellow-100'
      case 'critical': return 'text-red-600 bg-red-100'
      default: return 'text-gray-600 bg-gray-100'
    }
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('es-CR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-green"></div>
        <span className="ml-3 text-gray-600">Cargando dashboard...</span>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Panel de Control - Supervisor</h1>
        <p className="text-gray-600">Gestión y seguimiento de su equipo</p>
      </div>

      {/* Error Alert */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-md p-4">
          <div className="text-sm text-red-600">{error}</div>
          <button
            onClick={loadDashboardData}
            className="mt-2 text-sm text-red-800 underline hover:text-red-900"
          >
            Reintentar
          </button>
        </div>
      )}

      {/* Team Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {teamMetrics.map(metric => {
          const Icon = metric.icon
          return (
            <div key={metric.id} className="card p-4">
              <div className="flex items-center justify-between">
                <div className={`p-2 rounded-lg ${getStatusColor(metric.status)}`}>
                  <Icon size={20} />
                </div>
                <div className={`text-xs px-2 py-1 rounded ${getStatusColor(metric.status)}`}>
                  {metric.status === 'good' ? 'Excelente' : metric.status === 'warning' ? 'Atención' : 'Urgente'}
                </div>
              </div>
              <div className="mt-3">
                <h3 className="text-sm font-medium text-gray-700">{metric.name}</h3>
                <div className="flex items-end justify-between mt-1">
                  <span className="text-2xl font-bold text-gray-900">{metric.value}</span>
                  {metric.target > 0 && (
                    <span className="text-xs text-gray-500">Meta: {metric.target}</span>
                  )}
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Pending Tasks for Review */}
        <div className="lg:col-span-2">
          <div className="card p-4">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-gray-900 flex items-center">
                <CheckSquare className="mr-2 text-orange-500" size={20} />
                Registros Pendientes de Revisión
              </h2>
              <button
                onClick={() => handleShowAllResponses('pending')}
                className="text-sm text-brand-green hover:text-brand-dark-green"
              >
                Ver todos
              </button>
            </div>
            <div className="space-y-3">
              {loading ? (
                <div className="text-center py-4 text-gray-500">Cargando tareas...</div>
              ) : pendingTasks.length > 0 ? (
                pendingTasks.map(task => (
                  <div key={task.id} className="p-3 rounded-lg border border-orange-200 bg-orange-50">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <h4 className="text-sm font-medium text-gray-900">{task.templateTitle}</h4>
                        <p className="text-xs text-gray-600 mt-1">
                          Operario: {task.operatorName || 'Sin asignar'}
                        </p>
                        <span className="text-xs text-gray-500 mt-2 block">
                          Enviado: {formatDate(task.submittedAt || task.createdAt)}
                        </span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => {
                            const response = responses.find(r => r.id === task.id)
                            if (response) handleViewDetail(response)
                          }}
                          className="p-1 text-blue-600 hover:text-blue-800"
                          title="Ver detalle"
                        >
                          <Eye size={16} />
                        </button>
                        <button
                          onClick={() => handleApproveTask(task.id)}
                          className="p-1 text-green-600 hover:text-green-800"
                          title="Aprobar"
                        >
                          <CheckCircle size={16} />
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-8 text-gray-500">
                  <CheckCircle className="mx-auto h-12 w-12 text-gray-300 mb-2" />
                  <p>¡Excelente! No hay registros pendientes</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Team Quick Stats */}
        <div className="lg:col-span-1">
          <div className="card p-4">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-gray-900 flex items-center">
                <Users className="mr-2 text-brand-green" size={20} />
                Mi Equipo
              </h2>
              <button
                onClick={() => navigate('/operarios')}
                className="btn-primary text-sm py-1 px-3 flex items-center"
              >
                <UserPlus size={16} className="mr-1" />
                Nuevo
              </button>
            </div>
            <div className="space-y-3">
              <div className="p-3 bg-blue-50 rounded-lg">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-700">Total Operarios</span>
                  <span className="text-lg font-bold text-gray-900">{teamMembers.length}</span>
                </div>
              </div>
              <div className="p-3 bg-green-50 rounded-lg">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-700">Activos Hoy</span>
                  <span className="text-lg font-bold text-green-700">
                    {teamMembers.filter(m => m.isActive).length}
                  </span>
                </div>
              </div>
              <div className="p-3 bg-purple-50 rounded-lg">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-700">Plantillas Activas</span>
                  <span className="text-lg font-bold text-purple-700">
                    {templates.filter(t => t.operatorAccess).length}
                  </span>
                </div>
              </div>
            </div>
            <button
              onClick={() => navigate('/operarios')}
              className="w-full mt-4 btn-secondary text-sm"
            >
              Gestionar Operarios
            </button>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="card p-4">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Acciones Rápidas</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <button
            onClick={() => navigate('/operarios')}
            className="flex flex-col items-center p-4 text-center hover:bg-gray-50 rounded-lg transition-colors"
          >
            <Users className="text-brand-green mb-2" size={24} />
            <span className="text-sm font-medium text-gray-700">Gestionar Operarios</span>
            <span className="text-xs text-gray-500 mt-1">{teamMembers.length} operarios</span>
          </button>
          <button
            onClick={() => handleShowAllResponses('pending')}
            className="flex flex-col items-center p-4 text-center hover:bg-gray-50 rounded-lg transition-colors"
          >
            <FileText className="text-blue-500 mb-2" size={24} />
            <span className="text-sm font-medium text-gray-700">Revisar Registros</span>
            <span className="text-xs text-gray-500 mt-1">{pendingTasks.length} pendientes</span>
          </button>
          <button
            onClick={handleExportTeamData}
            className="flex flex-col items-center p-4 text-center hover:bg-gray-50 rounded-lg transition-colors"
          >
            <Download className="text-purple-500 mb-2" size={24} />
            <span className="text-sm font-medium text-gray-700">Exportar Datos</span>
            <span className="text-xs text-gray-500 mt-1">CSV disponible</span>
          </button>
          <button
            onClick={() => handleShowAllResponses('all')}
            className="flex flex-col items-center p-4 text-center hover:bg-gray-50 rounded-lg transition-colors"
          >
            <BarChart3 className="text-orange-500 mb-2" size={24} />
            <span className="text-sm font-medium text-gray-700">Análisis de Equipo</span>
            <span className="text-xs text-gray-500 mt-1">{responses.length} registros</span>
          </button>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="card p-4">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Actividad Reciente del Equipo</h2>
        <div className="space-y-2">
          {loading ? (
            <div className="text-center py-4 text-gray-500">Cargando actividad...</div>
          ) : responses.slice(0, 5).length > 0 ? (
            responses.slice(0, 5).map((response, index) => (
              <div key={response.id || index} className="flex items-center justify-between p-2 hover:bg-gray-50 rounded">
                <div className="flex items-center space-x-3">
                  <div className={`w-2 h-2 rounded-full ${
                    response.status === 'submitted' ? 'bg-orange-500' :
                    response.status === 'reviewed' ? 'bg-green-500' : 'bg-gray-500'
                  }`}></div>
                  <div>
                    <h4 className="text-sm font-medium text-gray-900">{response.templateTitle}</h4>
                    <p className="text-xs text-gray-500">
                      {response.status === 'submitted' ? 'Pendiente de revisión' :
                       response.status === 'reviewed' ? 'Revisado' : 'Borrador'}
                    </p>
                  </div>
                </div>
                <span className="text-xs text-gray-500">{formatDate(response.updatedAt)}</span>
              </div>
            ))
          ) : (
            <div className="text-center py-8 text-gray-500">
              <FileText className="mx-auto h-12 w-12 text-gray-300 mb-2" />
              <p>No hay actividad reciente</p>
            </div>
          )}
        </div>
      </div>

      {/* Modals */}
      <ResponseDetailModal
        isOpen={showResponseDetail}
        onClose={() => {
          setShowResponseDetail(false)
          setSelectedResponse(null)
        }}
        response={selectedResponse}
        onApprove={handleApproveResponse}
        onReject={handleRejectResponse}
      />

      <ResponsesListModal
        isOpen={showAllResponses}
        onClose={() => setShowAllResponses(false)}
        responses={getFilteredResponses()}
        onViewDetail={handleViewDetail}
        title={
          responsesFilter === 'pending'
            ? 'Registros Pendientes'
            : responsesFilter === 'reviewed'
            ? 'Registros Revisados'
            : 'Todos los Registros'
        }
      />
    </div>
  )
}
