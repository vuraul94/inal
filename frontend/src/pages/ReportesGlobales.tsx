import { useState, useEffect } from 'react'
import { FileText, Download, TrendingUp, Users, CheckCircle, AlertCircle } from 'lucide-react'
import { usersApi, sedesApi } from '../services/api'

export default function ReportesGlobales() {
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState<any>(null)
  const [error, setError] = useState('')
  const [selectedPeriod, setSelectedPeriod] = useState('week')

  useEffect(() => {
    loadStats()
  }, [selectedPeriod])

  const loadStats = async () => {
    try {
      setLoading(true)
      setError('')

      // Load data from API endpoints
      const [usersResponse, sedesResponse] = await Promise.all([
        usersApi.getUsers(),
        sedesApi.getSedes()
      ])

      setStats({
        users: usersResponse.users || [],
        sedes: sedesResponse.sedes || [],
        responses: []
      })
    } catch (err: any) {
      setError('Error al cargar estadísticas: ' + (err.response?.data?.error || err.message))
    } finally {
      setLoading(false)
    }
  }

  const exportReport = () => {
    if (!stats) return

    const reportData = {
      fecha: new Date().toLocaleDateString('es-CR'),
      periodo: selectedPeriod === 'week' ? 'Esta semana' : selectedPeriod === 'month' ? 'Este mes' : 'Trimestre',
      sedes: stats.sedes?.length || 0,
      usuarios: stats.users?.length || 0,
      registros_totales: stats.responses?.length || 0,
      registros_aprobados: stats.responses?.filter((r: any) => r.status === 'approved').length || 0,
      registros_pendientes: stats.responses?.filter((r: any) => r.status === 'submitted').length || 0
    }

    const csvContent = [
      ['Reporte Global - Sistema de Innovación Alimentaria'],
      ['Fecha', reportData.fecha],
      ['Periodo', reportData.periodo],
      [''],
      ['Métrica', 'Valor'],
      ['Total Sedes', reportData.sedes],
      ['Total Usuarios', reportData.usuarios],
      ['Registros Totales', reportData.registros_totales],
      ['Registros Aprobados', reportData.registros_aprobados],
      ['Registros Pendientes', reportData.registros_pendientes]
    ].map(row => row.join(',')).join('\n')

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = `reporte_global_${new Date().toISOString().split('T')[0]}.csv`
    link.click()
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-green mx-auto"></div>
          <p className="mt-4 text-gray-600">Cargando reportes...</p>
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

  const totalRegistros = stats?.responses?.length || 0
  const aprobados = stats?.responses?.filter((r: any) => r.status === 'approved').length || 0
  const pendientes = stats?.responses?.filter((r: any) => r.status === 'submitted').length || 0
  const rechazados = stats?.responses?.filter((r: any) => r.status === 'rejected').length || 0
  const tasaAprobacion = totalRegistros > 0 ? ((aprobados / totalRegistros) * 100).toFixed(1) : 0

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Reportes Globales</h1>
            <p className="text-gray-600 mt-2">Análisis y estadísticas del sistema</p>
          </div>
          <div className="flex items-center gap-4">
            <select
              value={selectedPeriod}
              onChange={(e) => setSelectedPeriod(e.target.value)}
              className="border border-gray-300 rounded-md px-4 py-2"
            >
              <option value="today">Hoy</option>
              <option value="week">Esta semana</option>
              <option value="month">Este mes</option>
              <option value="quarter">Trimestre</option>
            </select>
            <button
              onClick={exportReport}
              className="btn-primary flex items-center gap-2"
            >
              <Download size={18} />
              Exportar Reporte
            </button>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 text-sm">Total Sedes</p>
              <p className="text-3xl font-bold text-gray-900 mt-2">
                {stats?.sedes?.length || 0}
              </p>
            </div>
            <div className="bg-blue-100 p-3 rounded-lg">
              <FileText className="text-blue-600" size={24} />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 text-sm">Total Usuarios</p>
              <p className="text-3xl font-bold text-gray-900 mt-2">
                {stats?.users?.length || 0}
              </p>
            </div>
            <div className="bg-green-100 p-3 rounded-lg">
              <Users className="text-green-600" size={24} />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 text-sm">Registros Totales</p>
              <p className="text-3xl font-bold text-gray-900 mt-2">
                {totalRegistros}
              </p>
            </div>
            <div className="bg-purple-100 p-3 rounded-lg">
              <TrendingUp className="text-purple-600" size={24} />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 text-sm">Tasa Aprobación</p>
              <p className="text-3xl font-bold text-gray-900 mt-2">
                {tasaAprobacion}%
              </p>
            </div>
            <div className="bg-green-100 p-3 rounded-lg">
              <CheckCircle className="text-green-600" size={24} />
            </div>
          </div>
        </div>
      </div>

      {/* Detailed Stats */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-lg shadow">
          <div className="p-6 border-b border-gray-200">
            <h2 className="text-xl font-semibold text-gray-900">Estado de Registros</h2>
          </div>
          <div className="p-6">
            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 bg-green-50 rounded-lg">
                <div className="flex items-center gap-3">
                  <CheckCircle className="text-green-600" size={24} />
                  <span className="font-medium text-gray-900">Aprobados</span>
                </div>
                <span className="text-2xl font-bold text-green-600">{aprobados}</span>
              </div>
              <div className="flex items-center justify-between p-4 bg-blue-50 rounded-lg">
                <div className="flex items-center gap-3">
                  <AlertCircle className="text-blue-600" size={24} />
                  <span className="font-medium text-gray-900">Pendientes</span>
                </div>
                <span className="text-2xl font-bold text-blue-600">{pendientes}</span>
              </div>
              <div className="flex items-center justify-between p-4 bg-red-50 rounded-lg">
                <div className="flex items-center gap-3">
                  <AlertCircle className="text-red-600" size={24} />
                  <span className="font-medium text-gray-900">Rechazados</span>
                </div>
                <span className="text-2xl font-bold text-red-600">{rechazados}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow">
          <div className="p-6 border-b border-gray-200">
            <h2 className="text-xl font-semibold text-gray-900">Usuarios por Rol</h2>
          </div>
          <div className="p-6">
            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                <span className="font-medium text-gray-900">Regentes</span>
                <span className="text-2xl font-bold text-gray-900">
                  {stats?.users?.filter((u: any) => u.role === 'regente').length || 0}
                </span>
              </div>
              <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                <span className="font-medium text-gray-900">Supervisores</span>
                <span className="text-2xl font-bold text-gray-900">
                  {stats?.users?.filter((u: any) => u.role === 'supervisor').length || 0}
                </span>
              </div>
              <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                <span className="font-medium text-gray-900">Operarios</span>
                <span className="text-2xl font-bold text-gray-900">
                  {stats?.users?.filter((u: any) => u.role === 'operario').length || 0}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
