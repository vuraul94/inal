import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  FileText,
  CheckCircle,
  Clock,
  AlertCircle,
  BookOpen,
  Download,
  Eye,
  Send,
  Edit
} from 'lucide-react'
import { templatesApi, documentsApi, templateResponsesApi } from '../services/api'

interface Task {
  id: string
  templateTitle: string
  templateDescription: string
  status: 'pending' | 'draft' | 'submitted'
  lastUpdated?: string
  dueDate?: string
}

export default function OperatorDashboard() {
  const navigate = useNavigate()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [templates, setTemplates] = useState<any[]>([])
  const [documents, setDocuments] = useState<any[]>([])
  const [myResponses, setMyResponses] = useState<any[]>([])
  const [tasks, setTasks] = useState<Task[]>([])

  useEffect(() => {
    loadDashboardData()
  }, [])

  const loadDashboardData = async () => {
    try {
      setLoading(true)
      setError('')

      const [templatesResponse, documentsResponse, responsesResponse] = await Promise.all([
        templatesApi.getTemplates(),
        documentsApi.getDocuments(),
        templateResponsesApi.getResponses()
      ])

      const templatesData = templatesResponse.templates || []
      const documentsData = documentsResponse.documents || []
      const responsesData = responsesResponse.responses || []

      // Filter templates available to operators
      const operatorTemplates = templatesData.filter((t: any) => t.operatorAccess)

      setTemplates(operatorTemplates)
      setDocuments(documentsData.filter((d: any) => d.operatorAccess))
      setMyResponses(responsesData)

      // Create tasks list
      const tasksList: Task[] = operatorTemplates.map((template: any) => {
        const existingResponse = responsesData.find((r: any) => r.templateId === template.id)

        return {
          id: template.id,
          templateTitle: template.title,
          templateDescription: template.description || 'Registro de control',
          status: existingResponse ? existingResponse.status : 'pending',
          lastUpdated: existingResponse?.updatedAt,
          dueDate: undefined
        }
      })

      setTasks(tasksList)
    } catch (err: any) {
      setError('Error al cargar datos: ' + (err.response?.data?.error || err.message))
    } finally {
      setLoading(false)
    }
  }

  const getTaskStats = () => {
    const pending = tasks.filter(t => t.status === 'pending').length
    const draft = tasks.filter(t => t.status === 'draft').length
    const submitted = tasks.filter(t => t.status === 'submitted').length

    return { pending, draft, submitted, total: tasks.length }
  }

  const stats = getTaskStats()

  const handleFillTask = (templateId: string) => {
    navigate(`/plantilla/${templateId}`)
  }

  const formatDate = (dateString?: string) => {
    if (!dateString) return 'No completado'
    return new Date(dateString).toLocaleDateString('es-CR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'pending':
        return <span className="px-2 py-1 text-xs rounded-full bg-orange-100 text-orange-700">Pendiente</span>
      case 'draft':
        return <span className="px-2 py-1 text-xs rounded-full bg-blue-100 text-blue-700">Borrador</span>
      case 'submitted':
        return <span className="px-2 py-1 text-xs rounded-full bg-green-100 text-green-700">Enviado</span>
      default:
        return <span className="px-2 py-1 text-xs rounded-full bg-gray-100 text-gray-700">{status}</span>
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-green"></div>
        <span className="ml-3 text-gray-600">Cargando tareas...</span>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Mis Tareas</h1>
        <p className="text-gray-600">Registros y formularios pendientes de completar</p>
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

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="card p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Total Tareas</p>
              <p className="text-2xl font-bold text-gray-900">{stats.total}</p>
            </div>
            <FileText className="text-blue-500" size={32} />
          </div>
        </div>

        <div className="card p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Pendientes</p>
              <p className="text-2xl font-bold text-orange-600">{stats.pending}</p>
            </div>
            <Clock className="text-orange-500" size={32} />
          </div>
        </div>

        <div className="card p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Borradores</p>
              <p className="text-2xl font-bold text-blue-600">{stats.draft}</p>
            </div>
            <AlertCircle className="text-blue-500" size={32} />
          </div>
        </div>

        <div className="card p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Enviados</p>
              <p className="text-2xl font-bold text-green-600">{stats.submitted}</p>
            </div>
            <CheckCircle className="text-green-500" size={32} />
          </div>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Tasks List */}
        <div className="lg:col-span-2">
          <div className="card p-4">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Registros Asignados</h2>

            {tasks.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <FileText className="mx-auto h-12 w-12 text-gray-300 mb-2" />
                <p>No tienes tareas asignadas</p>
              </div>
            ) : (
              <div className="space-y-3">
                {tasks.map(task => (
                  <div key={task.id} className="p-4 border rounded-lg hover:border-brand-green transition-colors">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="font-medium text-gray-900">{task.templateTitle}</h3>
                          {getStatusBadge(task.status)}
                        </div>
                        <p className="text-sm text-gray-600 mb-2">{task.templateDescription}</p>
                        {task.lastUpdated && (
                          <p className="text-xs text-gray-500">
                            Última actualización: {formatDate(task.lastUpdated)}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-2 ml-4">
                        <button
                          onClick={() => handleFillTask(task.id)}
                          className="btn-primary text-sm py-2 px-4"
                          title="Llenar registro"
                        >
                          {task.status === 'pending' ? (
                            <>
                              <Send size={16} className="mr-1" />
                              Iniciar
                            </>
                          ) : task.status === 'draft' ? (
                            <>
                              <Edit size={16} className="mr-1" />
                              Continuar
                            </>
                          ) : (
                            <>
                              <Eye size={16} className="mr-1" />
                              Ver
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Sidebar */}
        <div className="lg:col-span-1 space-y-4">

          {/* Quick Actions */}
          <div className="card p-4">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Acciones Rápidas</h2>
            <div className="space-y-2">
              <button
                onClick={() => navigate('/documentos')}
                className="w-full btn-secondary text-sm flex items-center justify-center"
              >
                <BookOpen size={16} className="mr-2" />
                Ver Documentos
              </button>
              <button
                onClick={() => navigate('/mis-registros')}
                className="w-full btn-secondary text-sm flex items-center justify-center"
              >
                <FileText size={16} className="mr-2" />
                Mis Registros
              </button>
            </div>
          </div>

          {/* Available Documents */}
          <div className="card p-4">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">
              <BookOpen className="inline mr-2" size={20} />
              Procedimientos Disponibles
            </h2>
            {documents.length === 0 ? (
              <p className="text-sm text-gray-500">No hay documentos disponibles</p>
            ) : (
              <div className="space-y-2">
                {documents.slice(0, 5).map((doc: any) => (
                  <div key={doc.id} className="p-2 bg-gray-50 rounded text-sm">
                    <p className="font-medium text-gray-900">{doc.title}</p>
                    <div className="flex items-center justify-between mt-1">
                      <span className="text-xs text-gray-500">
                        {doc.attachments?.length || 0} archivo(s)
                      </span>
                      <button className="text-brand-green hover:text-brand-dark-green text-xs">
                        <Eye size={14} className="inline mr-1" />
                        Ver
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>

      </div>
    </div>
  )
}
