import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Shield,
  FileText,
  Users,
  TrendingUp,
  AlertTriangle,
  CheckCircle,
  Clock,
  Download,
  Plus,
  Eye,
  Edit,
  BarChart3
} from 'lucide-react'
import { supervisorsApi, templatesApi, documentsApi, templateResponsesApi } from '../services/api'

interface ComplianceMetric {
  id: string
  name: string
  value: number
  target: number
  status: 'good' | 'warning' | 'critical'
  trend: 'up' | 'down' | 'stable'
}

interface Alert {
  id: string
  type: 'deviation' | 'pending_approval' | 'overdue'
  title: string
  description: string
  priority: 'high' | 'medium' | 'low'
  timestamp: string
}

interface Document {
  id: string
  name: string
  type: 'norm' | 'procedure'
  version: string
  status: 'draft' | 'published' | 'review'
  lastModified: string
}

interface FormTemplate {
  id: string
  name: string
  category: string
  status: 'active' | 'draft'
  submissions: number
  lastUsed: string
}

export default function RegenteDashboard() {
  const navigate = useNavigate()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Real data from backend
  const [supervisors, setSupervisors] = useState<any[]>([])
  const [templates, setTemplates] = useState<any[]>([])
  const [realDocuments, setRealDocuments] = useState<any[]>([])
  const [templateResponses, setTemplateResponses] = useState<any[]>([])

  const [complianceMetrics, setComplianceMetrics] = useState<ComplianceMetric[]>([
    {
      id: '1',
      name: 'Registros Completados',
      value: 87,
      target: 95,
      status: 'warning',
      trend: 'up'
    },
    {
      id: '2',
      name: 'Procedimientos Actualizados',
      value: 98,
      target: 100,
      status: 'good',
      trend: 'stable'
    },
    {
      id: '3',
      name: 'Supervisores Activos',
      value: 12,
      target: 15,
      status: 'warning',
      trend: 'down'
    },
    {
      id: '4',
      name: 'Cumplimiento HACCP',
      value: 94,
      target: 98,
      status: 'good',
      trend: 'up'
    }
  ])

  const [alerts, setAlerts] = useState<Alert[]>([
    {
      id: '1',
      type: 'deviation',
      title: 'Desviación de Temperatura',
      description: 'Cámara fría #3 registró 8°C durante 15 minutos',
      priority: 'high',
      timestamp: '2025-09-27T10:30:00Z'
    },
    {
      id: '2',
      type: 'pending_approval',
      title: 'Registros Pendientes',
      description: '5 registros de limpieza requieren aprobación',
      priority: 'medium',
      timestamp: '2025-09-27T09:15:00Z'
    },
    {
      id: '3',
      type: 'overdue',
      title: 'Procedimiento Vencido',
      description: 'POP-001 Limpieza de Tanques vence en 2 días',
      priority: 'medium',
      timestamp: '2025-09-27T08:00:00Z'
    }
  ])

  const [documents, setDocuments] = useState<Document[]>([
    {
      id: '1',
      name: 'Manual HACCP v2.1',
      type: 'norm',
      version: '2.1',
      status: 'published',
      lastModified: '2025-09-20'
    },
    {
      id: '2',
      name: 'POP Limpieza de Equipos',
      type: 'procedure',
      version: '1.5',
      status: 'review',
      lastModified: '2025-09-25'
    },
    {
      id: '3',
      name: 'Norma Control de Plagas',
      type: 'norm',
      version: '3.0',
      status: 'draft',
      lastModified: '2025-09-26'
    }
  ])

  const [formTemplates, setFormTemplates] = useState<FormTemplate[]>([
    {
      id: '1',
      name: 'Control de Temperatura',
      category: 'Monitoreo',
      status: 'active',
      submissions: 45,
      lastUsed: '2025-09-27'
    },
    {
      id: '2',
      name: 'Checklist Limpieza',
      category: 'Higiene',
      status: 'active',
      submissions: 32,
      lastUsed: '2025-09-26'
    },
    {
      id: '3',
      name: 'Inspección de Materias Primas',
      category: 'Calidad',
      status: 'draft',
      submissions: 0,
      lastUsed: 'Nunca'
    }
  ])

  // Load real data from backend
  useEffect(() => {
    loadDashboardData()
  }, [])

  const loadDashboardData = async () => {
    try {
      setLoading(true)
      const [supervisorsResponse, templatesResponse, documentsResponse, responsesResponse] = await Promise.all([
        supervisorsApi.getSupervisors(),
        templatesApi.getTemplates(),
        documentsApi.getDocuments(),
        templateResponsesApi.getResponses()
      ])

      setSupervisors(supervisorsResponse.supervisors || [])
      setTemplates(templatesResponse.templates || [])
      setRealDocuments(documentsResponse.documents || [])
      setTemplateResponses(responsesResponse.responses || [])

      // Calculate real metrics
      calculateMetrics(
        supervisorsResponse.supervisors || [],
        templatesResponse.templates || [],
        documentsResponse.documents || [],
        responsesResponse.responses || []
      )
    } catch (err: any) {
      setError('Error al cargar datos: ' + (err.response?.data?.error || err.message))
    } finally {
      setLoading(false)
    }
  }

  const calculateMetrics = (supervisors: any[], templates: any[], documents: any[], responses: any[]) => {
    const totalTemplates = templates.length
    const activeTemplates = templates.filter(t => t.operatorAccess).length
    const totalSupervisors = supervisors.length
    const activeSupervisors = supervisors.filter(s => s.isActive).length
    const totalResponses = responses.length
    const submittedResponses = responses.filter(r => r.status === 'submitted').length

    // Calculate completion rate
    const completionRate = totalResponses > 0 ? Math.round((submittedResponses / totalResponses) * 100) : 0

    // Calculate procedure update rate (documents)
    const recentDocuments = documents.filter(d => {
      const updated = new Date(d.updatedAt)
      const oneMonthAgo = new Date()
      oneMonthAgo.setMonth(oneMonthAgo.getMonth() - 1)
      return updated > oneMonthAgo
    }).length
    const procedureUpdateRate = documents.length > 0 ? Math.round((recentDocuments / documents.length) * 100) : 0

    // Calculate supervisor rate
    const supervisorRate = totalSupervisors > 0 ? Math.round((activeSupervisors / totalSupervisors) * 100) : 0

    // Calculate HACCP compliance (based on active templates and responses)
    const haccpCompliance = totalTemplates > 0 ? Math.round(((activeTemplates + (completionRate / 100 * activeTemplates)) / (totalTemplates * 2)) * 100) : 0

    setComplianceMetrics([
      {
        id: '1',
        name: 'Registros Completados',
        value: completionRate,
        target: 95,
        status: completionRate >= 95 ? 'good' : completionRate >= 80 ? 'warning' : 'critical',
        trend: 'up'
      },
      {
        id: '2',
        name: 'Procedimientos Actualizados',
        value: procedureUpdateRate,
        target: 100,
        status: procedureUpdateRate >= 90 ? 'good' : procedureUpdateRate >= 70 ? 'warning' : 'critical',
        trend: 'stable'
      },
      {
        id: '3',
        name: 'Supervisores Activos',
        value: supervisorRate,
        target: 100,
        status: supervisorRate >= 90 ? 'good' : supervisorRate >= 75 ? 'warning' : 'critical',
        trend: supervisorRate > 85 ? 'up' : 'down'
      },
      {
        id: '4',
        name: 'Cumplimiento HACCP',
        value: haccpCompliance,
        target: 98,
        status: haccpCompliance >= 95 ? 'good' : haccpCompliance >= 85 ? 'warning' : 'critical',
        trend: 'up'
      }
    ])

    // Generate real alerts based on data
    const generatedAlerts: Alert[] = []

    // Check for inactive supervisors
    const inactiveSupervisors = supervisors.filter(s => !s.isActive)
    if (inactiveSupervisors.length > 0) {
      generatedAlerts.push({
        id: `inactive-supervisors-${Date.now()}`,
        type: 'overdue',
        title: 'Supervisores Inactivos',
        description: `${inactiveSupervisors.length} supervisor(es) están marcados como inactivos`,
        priority: inactiveSupervisors.length > 3 ? 'high' : 'medium',
        timestamp: new Date().toISOString()
      })
    }

    // Check for templates without responses
    const templatesWithoutResponses = templates.filter(t =>
      !templateResponses.some(r => r.templateId === t.id)
    )
    if (templatesWithoutResponses.length > 0) {
      generatedAlerts.push({
        id: `unused-templates-${Date.now()}`,
        type: 'pending_approval',
        title: 'Plantillas Sin Uso',
        description: `${templatesWithoutResponses.length} plantilla(s) no han sido utilizadas`,
        priority: 'low',
        timestamp: new Date().toISOString()
      })
    }

    // Check for low completion rates
    if (completionRate < 80) {
      generatedAlerts.push({
        id: `low-completion-${Date.now()}`,
        type: 'deviation',
        title: 'Baja Tasa de Completado',
        description: `Solo el ${completionRate}% de los registros están completados`,
        priority: completionRate < 60 ? 'high' : 'medium',
        timestamp: new Date().toISOString()
      })
    }

    // Check for documents without supervisor access
    const documentsWithoutSupervisors = documents.filter(d => d.supervisorAccess.length === 0)
    if (documentsWithoutSupervisors.length > 0) {
      generatedAlerts.push({
        id: `unassigned-docs-${Date.now()}`,
        type: 'pending_approval',
        title: 'Documentos Sin Asignar',
        description: `${documentsWithoutSupervisors.length} documento(s) no tienen supervisores asignados`,
        priority: 'medium',
        timestamp: new Date().toISOString()
      })
    }

    setAlerts(generatedAlerts.slice(0, 3)) // Show only top 3 alerts
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'good': return 'text-green-600 bg-green-100'
      case 'warning': return 'text-yellow-600 bg-yellow-100'
      case 'critical': return 'text-red-600 bg-red-100'
      default: return 'text-gray-600 bg-gray-100'
    }
  }

  const getAlertColor = (priority: string) => {
    switch (priority) {
      case 'high': return 'border-red-200 bg-red-50'
      case 'medium': return 'border-yellow-200 bg-yellow-50'
      case 'low': return 'border-blue-200 bg-blue-50'
      default: return 'border-gray-200 bg-gray-50'
    }
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('es-CR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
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
        <h1 className="text-2xl font-bold text-gray-900">Panel de Control - Regente</h1>
        <p className="text-gray-600">Gestión y cumplimiento de su área de responsabilidad</p>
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

      {/* Compliance Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {complianceMetrics.map(metric => (
          <div key={metric.id} className="card p-4">
            <div className="flex items-center justify-between">
              <div className={`p-2 rounded-lg ${getStatusColor(metric.status)}`}>
                <BarChart3 size={20} />
              </div>
              <div className={`text-xs px-2 py-1 rounded ${getStatusColor(metric.status)}`}>
                {metric.status === 'good' ? 'Cumple' : metric.status === 'warning' ? 'Atención' : 'Crítico'}
              </div>
            </div>
            <div className="mt-3">
              <h3 className="text-sm font-medium text-gray-700">{metric.name}</h3>
              <div className="flex items-end justify-between mt-1">
                <span className="text-2xl font-bold text-gray-900">{metric.value}%</span>
                <span className="text-xs text-gray-500">Meta: {metric.target}%</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2 mt-2">
                <div
                  className={`h-2 rounded-full ${
                    metric.status === 'good' ? 'bg-green-500' :
                    metric.status === 'warning' ? 'bg-yellow-500' : 'bg-red-500'
                  }`}
                  style={{ width: `${(metric.value / metric.target) * 100}%` }}
                ></div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Alerts and Deviations */}
        <div className="lg:col-span-1">
          <div className="card p-4">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-gray-900 flex items-center">
                <AlertTriangle className="mr-2 text-orange-500" size={20} />
                Alertas y Desviaciones
              </h2>
              <button className="text-sm text-brand-green hover:text-brand-dark-green">
                Ver todas
              </button>
            </div>
            <div className="space-y-3">
              {alerts.map(alert => (
                <div key={alert.id} className={`p-3 rounded-lg border ${getAlertColor(alert.priority)}`}>
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <h4 className="text-sm font-medium text-gray-900">{alert.title}</h4>
                      <p className="text-xs text-gray-600 mt-1">{alert.description}</p>
                      <span className="text-xs text-gray-500 mt-2 block">
                        {formatDate(alert.timestamp)}
                      </span>
                    </div>
                    <div className={`w-2 h-2 rounded-full ${
                      alert.priority === 'high' ? 'bg-red-500' :
                      alert.priority === 'medium' ? 'bg-yellow-500' : 'bg-blue-500'
                    }`}></div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Documents Management */}
        <div className="lg:col-span-1">
          <div className="card p-4">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-gray-900 flex items-center">
                <FileText className="mr-2 text-blue-500" size={20} />
                Documentación
              </h2>
              <button
                className="btn-primary text-sm py-1 px-3 flex items-center"
                onClick={() => navigate('/documentos')}
              >
                <Plus size={16} className="mr-1" />
                Nuevo
              </button>
            </div>
            <div className="space-y-2">
              {loading ? (
                <div className="text-center py-4 text-gray-500">Cargando documentos...</div>
              ) : realDocuments.length > 0 ? (
                realDocuments.slice(0, 5).map(doc => (
                  <div key={doc.id} className="flex items-center justify-between p-2 hover:bg-gray-50 rounded">
                    <div className="flex-1">
                      <h4 className="text-sm font-medium text-gray-900">{doc.title}</h4>
                      <div className="flex items-center space-x-2 mt-1">
                        <span className={`text-xs px-2 py-1 rounded ${
                          doc.operatorAccess ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'
                        }`}>
                          {doc.operatorAccess ? 'Acceso Completo' : 'Solo Supervisores'}
                        </span>
                        <span className="text-xs text-gray-500">
                          {doc.supervisorAccess.length} supervisor(es)
                        </span>
                      </div>
                      <div className="text-xs text-gray-400 mt-1">
                        Actualizado: {formatDate(doc.updatedAt)}
                      </div>
                    </div>
                    <div className="flex items-center space-x-1">
                      <button
                        className="p-1 text-gray-400 hover:text-gray-600"
                        onClick={() => navigate('/documentos')}
                        title="Ver documento"
                      >
                        <Eye size={14} />
                      </button>
                      <button
                        className="p-1 text-gray-400 hover:text-gray-600"
                        onClick={() => navigate('/documentos')}
                        title="Editar documento"
                      >
                        <Edit size={14} />
                      </button>
                      <button
                        className="p-1 text-gray-400 hover:text-gray-600"
                        title="Descargar"
                      >
                        <Download size={14} />
                      </button>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-4 text-gray-500">No hay documentos disponibles</div>
              )}
            </div>
          </div>
        </div>

        {/* Form Templates */}
        <div className="lg:col-span-1">
          <div className="card p-4">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-gray-900 flex items-center">
                <Shield className="mr-2 text-green-500" size={20} />
                Plantillas de Registro
              </h2>
              <button
                className="btn-primary text-sm py-1 px-3 flex items-center"
                onClick={() => navigate('/plantillas')}
              >
                <Plus size={16} className="mr-1" />
                Diseñar
              </button>
            </div>
            <div className="space-y-2">
              {loading ? (
                <div className="text-center py-4 text-gray-500">Cargando plantillas...</div>
              ) : templates.length > 0 ? (
                templates.slice(0, 5).map(template => {
                  const responseCount = templateResponses.filter(r => r.templateId === template.id).length
                  const lastResponse = templateResponses
                    .filter(r => r.templateId === template.id)
                    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())[0]

                  return (
                    <div key={template.id} className="flex items-center justify-between p-2 hover:bg-gray-50 rounded">
                      <div className="flex-1">
                        <h4 className="text-sm font-medium text-gray-900">{template.title}</h4>
                        <div className="flex items-center space-x-2 mt-1">
                          <span className="text-xs text-gray-500">
                            {template.fields.length} campos
                          </span>
                          <span className={`text-xs px-2 py-1 rounded ${
                            template.operatorAccess ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-700'
                          }`}>
                            {template.operatorAccess ? 'Operarios' : 'Supervisores'}
                          </span>
                        </div>
                        <div className="text-xs text-gray-500 mt-1">
                          {responseCount} registros • Último uso: {
                            lastResponse ? formatDate(lastResponse.updatedAt) : 'Nunca'
                          }
                        </div>
                      </div>
                      <div className="flex items-center space-x-1">
                        <button
                          className="p-1 text-gray-400 hover:text-gray-600"
                          onClick={() => navigate('/plantillas')}
                          title="Ver plantilla"
                        >
                          <Eye size={14} />
                        </button>
                        <button
                          className="p-1 text-gray-400 hover:text-gray-600"
                          onClick={() => navigate('/plantillas')}
                          title="Editar plantilla"
                        >
                          <Edit size={14} />
                        </button>
                      </div>
                    </div>
                  )
                })
              ) : (
                <div className="text-center py-4 text-gray-500">No hay plantillas disponibles</div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="card p-4">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Acciones Rápidas</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <button
            onClick={() => navigate('/supervisores')}
            className="flex flex-col items-center p-4 text-center hover:bg-gray-50 rounded-lg transition-colors"
          >
            <Users className="text-brand-green mb-2" size={24} />
            <span className="text-sm font-medium text-gray-700">Gestionar Supervisores</span>
            <span className="text-xs text-gray-500 mt-1">{supervisors.length} supervisores</span>
          </button>
          <button
            onClick={() => navigate('/plantillas')}
            className="flex flex-col items-center p-4 text-center hover:bg-gray-50 rounded-lg transition-colors"
          >
            <TrendingUp className="text-blue-500 mb-2" size={24} />
            <span className="text-sm font-medium text-gray-700">Análisis de Datos</span>
            <span className="text-xs text-gray-500 mt-1">{templateResponses.length} registros</span>
          </button>
          <button
            onClick={() => {
              // Generate CSV export of templates responses
              const csvData = templateResponses.map(response => ({
                id: response.id,
                templateTitle: response.templateTitle,
                status: response.status,
                createdAt: response.createdAt,
                updatedAt: response.updatedAt
              }))

              const csvContent = "data:text/csv;charset=utf-8," +
                Object.keys(csvData[0] || {}).join(",") + "\n" +
                csvData.map(row => Object.values(row).join(",")).join("\n")

              const encodedUri = encodeURI(csvContent)
              const link = document.createElement("a")
              link.setAttribute("href", encodedUri)
              link.setAttribute("download", `reporte_dashboard_${new Date().toISOString().slice(0, 10)}.csv`)
              document.body.appendChild(link)
              link.click()
              document.body.removeChild(link)
            }}
            className="flex flex-col items-center p-4 text-center hover:bg-gray-50 rounded-lg transition-colors"
          >
            <Download className="text-purple-500 mb-2" size={24} />
            <span className="text-sm font-medium text-gray-700">Exportar Reportes</span>
            <span className="text-xs text-gray-500 mt-1">CSV disponible</span>
          </button>
          <button
            onClick={() => navigate('/plantillas')}
            className="flex flex-col items-center p-4 text-center hover:bg-gray-50 rounded-lg transition-colors"
          >
            <Clock className="text-orange-500 mb-2" size={24} />
            <span className="text-sm font-medium text-gray-700">Historial de Cambios</span>
            <span className="text-xs text-gray-500 mt-1">Últimas actualizaciones</span>
          </button>
        </div>
      </div>
    </div>
  )
}