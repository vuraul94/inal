import { useState, useEffect } from 'react'
import { usersApi, sedesApi, templateResponsesApi } from '../services/api'
import { Shield, Users, FileText, Activity, AlertCircle, CheckCircle, Download, Calendar, Search } from 'lucide-react'

interface AuditLog {
  id: string
  timestamp: string
  user: string
  action: string
  entity: string
  entityId: string
  details: string
  status: 'success' | 'warning' | 'error'
}

export default function AuditoriaSistema() {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [users, setUsers] = useState<any[]>([])
  const [sedes, setSedes] = useState<any[]>([])
  const [responses, setResponses] = useState<any[]>([])
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([])
  const [filterType, setFilterType] = useState<'all' | 'users' | 'sedes' | 'responses'>('all')
  const [filterStatus, setFilterStatus] = useState<'all' | 'success' | 'warning' | 'error'>('all')
  const [searchTerm, setSearchTerm] = useState('')

  useEffect(() => {
    loadAuditData()
  }, [])

  const loadAuditData = async () => {
    try {
      setLoading(true)
      setError('')

      const [usersData, sedesData, responsesData] = await Promise.all([
        usersApi.getUsers(),
        sedesApi.getSedes(),
        templateResponsesApi.getResponses()
      ])

      setUsers(usersData.users || [])
      setSedes(sedesData.sedes || [])
      setResponses(responsesData.responses || [])

      // Generate audit logs from existing data
      generateAuditLogs(usersData.users || [], sedesData.sedes || [], responsesData.responses || [])
    } catch (err: any) {
      console.error('Error loading audit data:', err)
      setError('Error al cargar datos de auditoría: ' + (err.response?.data?.error || err.message))
    } finally {
      setLoading(false)
    }
  }

  const generateAuditLogs = (usersData: any[], sedesData: any[], responsesData: any[]) => {
    const logs: AuditLog[] = []

    // User audit logs
    usersData.forEach(user => {
      logs.push({
        id: `user-${user.id}-created`,
        timestamp: user.createdAt || new Date().toISOString(),
        user: user.createdBy?.name || 'Sistema',
        action: 'Creación de Usuario',
        entity: 'Usuario',
        entityId: user.id,
        details: `Usuario ${user.name} (${user.email}) creado con rol ${user.role}`,
        status: user.status === 'active' ? 'success' : 'warning'
      })

      if (user.status === 'blocked') {
        logs.push({
          id: `user-${user.id}-blocked`,
          timestamp: user.updatedAt || new Date().toISOString(),
          user: 'Administrador',
          action: 'Bloqueo de Usuario',
          entity: 'Usuario',
          entityId: user.id,
          details: `Usuario ${user.name} bloqueado`,
          status: 'warning'
        })
      }
    })

    // Sede audit logs
    sedesData.forEach(sede => {
      logs.push({
        id: `sede-${sede.id}-created`,
        timestamp: sede.createdAt || new Date().toISOString(),
        user: sede.createdBy?.name || 'Sistema',
        action: 'Creación de Sede',
        entity: 'Sede',
        entityId: sede.id,
        details: `Sede ${sede.name} (${sede.codigo}) creada`,
        status: 'success'
      })
    })

    // Response audit logs
    responsesData.forEach(response => {
      logs.push({
        id: `response-${response.id}-created`,
        timestamp: response.createdAt || new Date().toISOString(),
        user: response.createdBy?.name || 'Desconocido',
        action: 'Creación de Registro',
        entity: 'Registro',
        entityId: response.id,
        details: `Registro de ${response.templateTitle} creado`,
        status: 'success'
      })

      if (response.status === 'approved') {
        logs.push({
          id: `response-${response.id}-approved`,
          timestamp: response.updatedAt || new Date().toISOString(),
          user: response.reviewedBy?.name || 'Supervisor',
          action: 'Aprobación de Registro',
          entity: 'Registro',
          entityId: response.id,
          details: `Registro de ${response.templateTitle} aprobado`,
          status: 'success'
        })
      } else if (response.status === 'rejected') {
        logs.push({
          id: `response-${response.id}-rejected`,
          timestamp: response.updatedAt || new Date().toISOString(),
          user: response.reviewedBy?.name || 'Supervisor',
          action: 'Rechazo de Registro',
          entity: 'Registro',
          entityId: response.id,
          details: `Registro de ${response.templateTitle} rechazado: ${response.reviewNotes || 'Sin razón especificada'}`,
          status: 'error'
        })
      }
    })

    // Sort by timestamp descending (most recent first)
    logs.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())

    setAuditLogs(logs)
  }

  const getFilteredLogs = () => {
    let filtered = auditLogs

    if (filterType !== 'all') {
      const entityMap = {
        users: 'Usuario',
        sedes: 'Sede',
        responses: 'Registro'
      }
      filtered = filtered.filter(log => log.entity === entityMap[filterType])
    }

    if (filterStatus !== 'all') {
      filtered = filtered.filter(log => log.status === filterStatus)
    }

    if (searchTerm) {
      const term = searchTerm.toLowerCase()
      filtered = filtered.filter(log =>
        log.user.toLowerCase().includes(term) ||
        log.action.toLowerCase().includes(term) ||
        log.details.toLowerCase().includes(term)
      )
    }

    return filtered
  }

  const exportAuditReport = () => {
    const filtered = getFilteredLogs()

    const csvContent = [
      ['Auditoría del Sistema - Sistema de Innovación Alimentaria'],
      ['Fecha de Generación', new Date().toLocaleDateString('es-CR')],
      ['Total de Eventos', filtered.length.toString()],
      [''],
      ['Timestamp', 'Usuario', 'Acción', 'Entidad', 'ID Entidad', 'Detalles', 'Estado'],
      ...filtered.map(log => [
        new Date(log.timestamp).toLocaleString('es-CR'),
        log.user,
        log.action,
        log.entity,
        log.entityId,
        log.details,
        log.status
      ])
    ].map(row => row.join(',')).join('\n')

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = `auditoria_sistema_${new Date().toISOString().split('T')[0]}.csv`
    link.click()
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString('es-CR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'success':
        return <CheckCircle className="text-green-600" size={18} />
      case 'warning':
        return <AlertCircle className="text-yellow-600" size={18} />
      case 'error':
        return <AlertCircle className="text-red-600" size={18} />
      default:
        return <Activity className="text-gray-600" size={18} />
    }
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'success':
        return <span className="px-2 py-1 text-xs rounded-full bg-green-100 text-green-700">Exitoso</span>
      case 'warning':
        return <span className="px-2 py-1 text-xs rounded-full bg-yellow-100 text-yellow-700">Advertencia</span>
      case 'error':
        return <span className="px-2 py-1 text-xs rounded-full bg-red-100 text-red-700">Error</span>
      default:
        return <span className="px-2 py-1 text-xs rounded-full bg-gray-100 text-gray-700">Información</span>
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-green mx-auto"></div>
          <p className="mt-4 text-gray-600">Cargando auditoría...</p>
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

  const filteredLogs = getFilteredLogs()
  const totalEvents = auditLogs.length
  const successEvents = auditLogs.filter(l => l.status === 'success').length
  const warningEvents = auditLogs.filter(l => l.status === 'warning').length
  const errorEvents = auditLogs.filter(l => l.status === 'error').length

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center gap-3">
              <Shield className="text-brand-green" size={32} />
              <h1 className="text-3xl font-bold text-gray-900">Auditoría del Sistema</h1>
            </div>
            <p className="text-gray-600 mt-2">Registro completo de actividades y eventos</p>
          </div>
          <button
            onClick={exportAuditReport}
            className="btn-primary flex items-center gap-2"
          >
            <Download size={18} />
            Exportar Auditoría
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 text-sm">Total Eventos</p>
              <p className="text-3xl font-bold text-gray-900 mt-2">{totalEvents}</p>
            </div>
            <div className="bg-blue-100 p-3 rounded-lg">
              <Activity className="text-blue-600" size={24} />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 text-sm">Exitosos</p>
              <p className="text-3xl font-bold text-green-600 mt-2">{successEvents}</p>
            </div>
            <div className="bg-green-100 p-3 rounded-lg">
              <CheckCircle className="text-green-600" size={24} />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 text-sm">Advertencias</p>
              <p className="text-3xl font-bold text-yellow-600 mt-2">{warningEvents}</p>
            </div>
            <div className="bg-yellow-100 p-3 rounded-lg">
              <AlertCircle className="text-yellow-600" size={24} />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 text-sm">Errores</p>
              <p className="text-3xl font-bold text-red-600 mt-2">{errorEvents}</p>
            </div>
            <div className="bg-red-100 p-3 rounded-lg">
              <AlertCircle className="text-red-600" size={24} />
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg shadow p-6 mb-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Tipo de Entidad</label>
            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value as any)}
              className="w-full border border-gray-300 rounded-md px-4 py-2"
            >
              <option value="all">Todas las entidades</option>
              <option value="users">Usuarios</option>
              <option value="sedes">Sedes</option>
              <option value="responses">Registros</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Estado</label>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value as any)}
              className="w-full border border-gray-300 rounded-md px-4 py-2"
            >
              <option value="all">Todos los estados</option>
              <option value="success">Exitosos</option>
              <option value="warning">Advertencias</option>
              <option value="error">Errores</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Buscar</label>
            <div className="relative">
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Usuario, acción, detalles..."
                className="w-full border border-gray-300 rounded-md px-4 py-2 pl-10"
              />
              <Search className="absolute left-3 top-2.5 text-gray-400" size={18} />
            </div>
          </div>
        </div>
      </div>

      {/* Audit Log Table */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <div className="p-6 border-b border-gray-200">
          <h2 className="text-xl font-semibold text-gray-900">
            Registro de Auditoría ({filteredLogs.length} eventos)
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Fecha/Hora
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Usuario
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Acción
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Entidad
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Detalles
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Estado
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-gray-500">
                    No hay eventos de auditoría con los filtros seleccionados
                  </td>
                </tr>
              ) : (
                filteredLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <Calendar size={14} className="text-gray-400" />
                        <span className="text-sm text-gray-900">{formatDate(log.timestamp)}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <Users size={14} className="text-gray-400" />
                        <span className="text-sm font-medium text-gray-900">{log.user}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="text-sm text-gray-900">{log.action}</span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <FileText size={14} className="text-gray-400" />
                        <span className="text-sm text-gray-600">{log.entity}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-sm text-gray-600">{log.details}</span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        {getStatusIcon(log.status)}
                        {getStatusBadge(log.status)}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
