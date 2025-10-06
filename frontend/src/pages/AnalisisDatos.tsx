import { useState, useEffect } from 'react'
import { templateResponsesApi, templatesApi } from '../services/api'
import { BarChart3, TrendingUp, PieChart, Activity, Calendar, Download, Filter } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'

export default function AnalisisDatos() {
  const { user } = useAuth()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [responses, setResponses] = useState<any[]>([])
  const [templates, setTemplates] = useState<any[]>([])
  const [selectedTemplate, setSelectedTemplate] = useState<string>('all')
  const [dateRange, setDateRange] = useState<'week' | 'month' | 'quarter' | 'year'>('month')

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      setLoading(true)
      setError('')

      const [responsesData, templatesData] = await Promise.all([
        templateResponsesApi.getResponses(),
        templatesApi.getTemplates()
      ])

      // Filter responses by current regente
      const regenteResponses = responsesData.responses.filter((r: any) =>
        r.createdBy?.assignedTo?.id === user?.id ||
        r.createdBy?.assignedTo?.email === user?.email
      )

      setResponses(regenteResponses)
      setTemplates(templatesData.templates || [])
    } catch (err: any) {
      console.error('Error loading data:', err)
      setError('Error al cargar datos: ' + (err.response?.data?.error || err.message))
    } finally {
      setLoading(false)
    }
  }

  const getFilteredResponses = () => {
    let filtered = responses

    if (selectedTemplate !== 'all') {
      filtered = filtered.filter(r => r.templateId === selectedTemplate)
    }

    // Filter by date range
    const now = new Date()
    const cutoffDate = new Date()

    switch (dateRange) {
      case 'week':
        cutoffDate.setDate(now.getDate() - 7)
        break
      case 'month':
        cutoffDate.setMonth(now.getMonth() - 1)
        break
      case 'quarter':
        cutoffDate.setMonth(now.getMonth() - 3)
        break
      case 'year':
        cutoffDate.setFullYear(now.getFullYear() - 1)
        break
    }

    filtered = filtered.filter(r => new Date(r.createdAt) >= cutoffDate)

    return filtered
  }

  const calculateStatistics = () => {
    const filtered = getFilteredResponses()
    const total = filtered.length
    const approved = filtered.filter(r => r.status === 'approved').length
    const rejected = filtered.filter(r => r.status === 'rejected').length
    const pending = filtered.filter(r => r.status === 'submitted').length
    const draft = filtered.filter(r => r.status === 'draft').length

    const approvalRate = total > 0 ? ((approved / total) * 100).toFixed(1) : '0'
    const rejectionRate = total > 0 ? ((rejected / total) * 100).toFixed(1) : '0'
    const completionRate = total > 0 ? (((approved + rejected + pending) / total) * 100).toFixed(1) : '0'

    // Calculate average response time (mock for now)
    const avgResponseTime = '2.3 días'

    // Get responses by template
    const byTemplate: { [key: string]: number } = {}
    filtered.forEach(r => {
      const templateTitle = r.templateTitle || 'Sin plantilla'
      byTemplate[templateTitle] = (byTemplate[templateTitle] || 0) + 1
    })

    // Get responses by operator
    const byOperator: { [key: string]: number } = {}
    filtered.forEach(r => {
      const operatorName = r.createdBy?.name || 'Desconocido'
      byOperator[operatorName] = (byOperator[operatorName] || 0) + 1
    })

    return {
      total,
      approved,
      rejected,
      pending,
      draft,
      approvalRate,
      rejectionRate,
      completionRate,
      avgResponseTime,
      byTemplate,
      byOperator
    }
  }

  const exportAnalysisReport = () => {
    const stats = calculateStatistics()
    const filtered = getFilteredResponses()

    const csvContent = [
      ['Análisis de Datos - Sistema de Innovación Alimentaria'],
      ['Regente', user?.name || ''],
      ['Fecha de Generación', new Date().toLocaleDateString('es-CR')],
      ['Período', dateRange === 'week' ? 'Última semana' : dateRange === 'month' ? 'Último mes' : dateRange === 'quarter' ? 'Último trimestre' : 'Último año'],
      [''],
      ['RESUMEN GENERAL'],
      ['Total de Registros', stats.total],
      ['Aprobados', stats.approved],
      ['Rechazados', stats.rejected],
      ['Pendientes', stats.pending],
      ['Borradores', stats.draft],
      ['Tasa de Aprobación (%)', stats.approvalRate],
      ['Tasa de Rechazo (%)', stats.rejectionRate],
      ['Tasa de Finalización (%)', stats.completionRate],
      ['Tiempo Promedio de Respuesta', stats.avgResponseTime],
      [''],
      ['REGISTROS POR PLANTILLA'],
      ['Plantilla', 'Cantidad'],
      ...Object.entries(stats.byTemplate).map(([template, count]) => [template, count]),
      [''],
      ['REGISTROS POR OPERARIO'],
      ['Operario', 'Cantidad'],
      ...Object.entries(stats.byOperator).map(([operator, count]) => [operator, count]),
      [''],
      ['DETALLE DE REGISTROS'],
      ['Fecha', 'Plantilla', 'Operario', 'Estado'],
      ...filtered.map(r => [
        new Date(r.createdAt).toLocaleDateString('es-CR'),
        r.templateTitle || 'Sin plantilla',
        r.createdBy?.name || 'Desconocido',
        r.status
      ])
    ].map(row => row.join(',')).join('\n')

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = `analisis_datos_${dateRange}_${new Date().toISOString().split('T')[0]}.csv`
    link.click()
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-green mx-auto"></div>
          <p className="mt-4 text-gray-600">Cargando análisis...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="text-red-800">{error}</p>
        </div>
      </div>
    )
  }

  const stats = calculateStatistics()

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Análisis de Datos</h1>
            <p className="text-gray-600 mt-2">Métricas y tendencias de tu equipo</p>
          </div>
          <button
            onClick={exportAnalysisReport}
            className="btn-primary flex items-center gap-2"
          >
            <Download size={18} />
            Exportar Análisis
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg shadow p-6 mb-8">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <Filter size={20} className="text-gray-600" />
            <span className="font-medium text-gray-900">Filtros:</span>
          </div>

          <select
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value as any)}
            className="border border-gray-300 rounded-md px-4 py-2"
          >
            <option value="week">Última semana</option>
            <option value="month">Último mes</option>
            <option value="quarter">Último trimestre</option>
            <option value="year">Último año</option>
          </select>

          <select
            value={selectedTemplate}
            onChange={(e) => setSelectedTemplate(e.target.value)}
            className="border border-gray-300 rounded-md px-4 py-2"
          >
            <option value="all">Todas las plantillas</option>
            {templates.map((template) => (
              <option key={template.id} value={template.id}>
                {template.title}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 text-sm">Total Registros</p>
              <p className="text-3xl font-bold text-gray-900 mt-2">{stats.total}</p>
            </div>
            <div className="bg-blue-100 p-3 rounded-lg">
              <Activity className="text-blue-600" size={24} />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 text-sm">Tasa Aprobación</p>
              <p className="text-3xl font-bold text-green-600 mt-2">{stats.approvalRate}%</p>
            </div>
            <div className="bg-green-100 p-3 rounded-lg">
              <TrendingUp className="text-green-600" size={24} />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 text-sm">Tasa Rechazo</p>
              <p className="text-3xl font-bold text-red-600 mt-2">{stats.rejectionRate}%</p>
            </div>
            <div className="bg-red-100 p-3 rounded-lg">
              <TrendingUp className="text-red-600" size={24} />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 text-sm">Tiempo Promedio</p>
              <p className="text-2xl font-bold text-gray-900 mt-2">{stats.avgResponseTime}</p>
            </div>
            <div className="bg-purple-100 p-3 rounded-lg">
              <Calendar className="text-purple-600" size={24} />
            </div>
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        {/* Status Distribution */}
        <div className="bg-white rounded-lg shadow">
          <div className="p-6 border-b border-gray-200">
            <div className="flex items-center gap-2">
              <PieChart className="text-gray-600" size={20} />
              <h2 className="text-xl font-semibold text-gray-900">Distribución por Estado</h2>
            </div>
          </div>
          <div className="p-6">
            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-gray-700">Aprobados</span>
                  <span className="text-sm font-bold text-green-600">{stats.approved} ({stats.approvalRate}%)</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-3">
                  <div
                    className="bg-green-600 h-3 rounded-full"
                    style={{ width: `${stats.approvalRate}%` }}
                  ></div>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-gray-700">Pendientes</span>
                  <span className="text-sm font-bold text-blue-600">{stats.pending}</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-3">
                  <div
                    className="bg-blue-600 h-3 rounded-full"
                    style={{ width: `${stats.total > 0 ? (stats.pending / stats.total * 100) : 0}%` }}
                  ></div>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-gray-700">Rechazados</span>
                  <span className="text-sm font-bold text-red-600">{stats.rejected} ({stats.rejectionRate}%)</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-3">
                  <div
                    className="bg-red-600 h-3 rounded-full"
                    style={{ width: `${stats.rejectionRate}%` }}
                  ></div>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-gray-700">Borradores</span>
                  <span className="text-sm font-bold text-gray-600">{stats.draft}</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-3">
                  <div
                    className="bg-gray-600 h-3 rounded-full"
                    style={{ width: `${stats.total > 0 ? (stats.draft / stats.total * 100) : 0}%` }}
                  ></div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* By Template */}
        <div className="bg-white rounded-lg shadow">
          <div className="p-6 border-b border-gray-200">
            <div className="flex items-center gap-2">
              <BarChart3 className="text-gray-600" size={20} />
              <h2 className="text-xl font-semibold text-gray-900">Registros por Plantilla</h2>
            </div>
          </div>
          <div className="p-6">
            {Object.keys(stats.byTemplate).length === 0 ? (
              <p className="text-gray-500 text-center py-8">No hay datos disponibles</p>
            ) : (
              <div className="space-y-3">
                {Object.entries(stats.byTemplate)
                  .sort(([, a], [, b]) => (b as number) - (a as number))
                  .slice(0, 5)
                  .map(([template, count]) => {
                    const percentage = stats.total > 0 ? ((count as number) / stats.total * 100).toFixed(1) : '0'
                    return (
                      <div key={template}>
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-sm font-medium text-gray-700 truncate" title={template}>
                            {template.length > 30 ? template.substring(0, 30) + '...' : template}
                          </span>
                          <span className="text-sm font-bold text-gray-900">{count} ({percentage}%)</span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-2">
                          <div
                            className="bg-brand-green h-2 rounded-full"
                            style={{ width: `${percentage}%` }}
                          ></div>
                        </div>
                      </div>
                    )
                  })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* By Operator */}
      <div className="bg-white rounded-lg shadow">
        <div className="p-6 border-b border-gray-200">
          <h2 className="text-xl font-semibold text-gray-900">Rendimiento por Operario</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Operario
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Total Registros
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  % del Total
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {Object.entries(stats.byOperator).length === 0 ? (
                <tr>
                  <td colSpan={3} className="px-6 py-4 text-center text-gray-500">
                    No hay datos disponibles
                  </td>
                </tr>
              ) : (
                Object.entries(stats.byOperator)
                  .sort(([, a], [, b]) => (b as number) - (a as number))
                  .map(([operator, count]) => {
                    const percentage = stats.total > 0 ? ((count as number) / stats.total * 100).toFixed(1) : '0'
                    return (
                      <tr key={operator} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm font-medium text-gray-900">{operator}</div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm text-gray-900">{count}</div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <div className="flex-1 bg-gray-200 rounded-full h-2 max-w-xs">
                              <div
                                className="bg-brand-green h-2 rounded-full"
                                style={{ width: `${percentage}%` }}
                              ></div>
                            </div>
                            <span className="text-sm font-medium text-gray-900">{percentage}%</span>
                          </div>
                        </td>
                      </tr>
                    )
                  })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
