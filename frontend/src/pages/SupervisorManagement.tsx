import { useState, useEffect } from 'react'
import {
  Users,
  Plus,
  Search,
  Filter,
  Edit,
  Trash2,
  Eye,
  Mail,
  Phone,
  MapPin,
  Calendar,
  Shield,
  ShieldOff,
  MoreVertical,
  UserCheck,
  Clock,
  AlertCircle,
  X
} from 'lucide-react'
import { supervisorsApi, sedesApi } from '../services/api'
import { usersApi } from '../services/api'

interface Supervisor {
  id: string
  uuid: string
  name: string
  email: string
  phone: string
  isActive: boolean
  assignedSede?: {
    id: string
    name: string
    codigo: string
  } | null
  operatorCount: number
  createdAt: string
  updatedAt: string
  lastLogin: string | null
}

interface SupervisorStats {
  total: number
  active: number
  inactive: number
  withPendingTasks: number
}

export default function SupervisorManagement() {
  const [supervisors, setSupervisors] = useState<Supervisor[]>([])
  const [regenteSedes, setRegenteSedes] = useState<string[]>([])
  const [availableSedes, setAvailableSedes] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [searchTerm, setSearchTerm] = useState('')
  const [selectedSede, setSelectedSede] = useState<string>('all')
  const [selectedStatus, setSelectedStatus] = useState<string>('all')
  const [showFilters, setShowFilters] = useState(false)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [selectedSupervisor, setSelectedSupervisor] = useState<Supervisor | null>(null)
  const [createFormData, setCreateFormData] = useState({
    name: '',
    email: '',
    password: '',
    assigned_sede: ''
  })
  const [editFormData, setEditFormData] = useState({
    name: '',
    email: '',
    assigned_sede: ''
  })
  const [creating, setCreating] = useState(false)
  const [editing, setEditing] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [deletePassword, setDeletePassword] = useState('')

  // Load data on component mount
  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      setLoading(true)
      const [supervisorsResponse, sedesResponse] = await Promise.all([
        supervisorsApi.getSupervisors(),
        sedesApi.getSedes()
      ])

      setSupervisors(supervisorsResponse.supervisors)
      setRegenteSedes(supervisorsResponse.regenteSedes)
      setAvailableSedes(sedesResponse.sedes)
    } catch (err: any) {
      setError('Error al cargar datos: ' + (err.response?.data?.error || err.message))
    } finally {
      setLoading(false)
    }
  }

  const handleCreateSupervisor = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!createFormData.name.trim() || !createFormData.email.trim() || !createFormData.password.trim()) {
      setError('Todos los campos son requeridos')
      return
    }

    try {
      setCreating(true)
      setError('')

      await supervisorsApi.createSupervisor({
        name: createFormData.name.trim(),
        email: createFormData.email.trim(),
        password: createFormData.password,
        assigned_sede: createFormData.assigned_sede || undefined
      })

      // Reload data and close modal
      await loadData()
      setShowCreateModal(false)
      setCreateFormData({ name: '', email: '', password: '', assigned_sede: '' })
    } catch (err: any) {
      setError(err.response?.data?.error || 'Error al crear supervisor')
    } finally {
      setCreating(false)
    }
  }

  const handleEditSupervisor = (supervisor: Supervisor) => {
    setSelectedSupervisor(supervisor)
    setEditFormData({
      name: supervisor.name,
      email: supervisor.email,
      assigned_sede: supervisor.assignedSede?.id || ''
    })
    setShowEditModal(true)
  }

  const handleUpdateSupervisor = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!selectedSupervisor || !editFormData.name.trim() || !editFormData.email.trim()) {
      setError('El nombre y email son requeridos')
      return
    }

    try {
      setEditing(true)
      setError('')

      await usersApi.updateUser(selectedSupervisor.id, {
        name: editFormData.name.trim(),
        email: editFormData.email.trim(),
        assigned_sede: editFormData.assigned_sede || null
      })

      await loadData()
      setShowEditModal(false)
      setSelectedSupervisor(null)
    } catch (err: any) {
      setError(err.response?.data?.error || 'Error al actualizar supervisor')
    } finally {
      setEditing(false)
    }
  }

  const handleDeleteSupervisor = (supervisor: Supervisor) => {
    setSelectedSupervisor(supervisor)
    setShowDeleteModal(true)
    setDeletePassword('')
  }

  const handleConfirmDelete = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!selectedSupervisor || !deletePassword.trim()) {
      setError('La contraseña es requerida')
      return
    }

    try {
      setDeleting(true)
      setError('')

      await usersApi.deleteUser(selectedSupervisor.id, deletePassword)

      await loadData()
      setShowDeleteModal(false)
      setSelectedSupervisor(null)
      setDeletePassword('')
    } catch (err: any) {
      setError(err.response?.data?.error || 'Error al eliminar supervisor')
    } finally {
      setDeleting(false)
    }
  }

  const stats: SupervisorStats = {
    total: supervisors.length,
    active: supervisors.filter(s => s.isActive).length,
    inactive: supervisors.filter(s => !s.isActive).length,
    withPendingTasks: 0 // TODO: Implement pending tasks tracking
  }

  // Filter available sedes to only those assigned to regente
  const regenteSedesToShow = availableSedes.filter(sede => regenteSedes.includes(sede.id))

  const sedeOptions = [
    { value: 'all', label: 'Todas las sedes' },
    ...regenteSedesToShow.map(sede => ({
      value: sede.id,
      label: `${sede.name} (${sede.codigo})`
    }))
  ]

  const statuses = [
    { value: 'all', label: 'Todos los estados' },
    { value: 'active', label: 'Activos' },
    { value: 'inactive', label: 'Inactivos' }
  ]

  const filteredSupervisors = supervisors.filter(supervisor => {
    const matchesSearch = supervisor.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         supervisor.email.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesSede = selectedSede === 'all' || supervisor.assignedSede?.id === selectedSede
    const matchesStatus = selectedStatus === 'all' ||
                         (selectedStatus === 'active' && supervisor.isActive) ||
                         (selectedStatus === 'inactive' && !supervisor.isActive)

    return matchesSearch && matchesSede && matchesStatus
  })

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('es-CR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    })
  }

  const formatDateTime = (dateString: string) => {
    return new Date(dateString).toLocaleString('es-CR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const getAvatarInitials = (name: string) => {
    return name.split(' ').map(n => n[0]).join('').toUpperCase()
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Gestión de Supervisores</h1>
          <p className="text-gray-600">Administre su equipo de supervisores</p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="btn-primary flex items-center"
        >
          <Plus size={16} className="mr-2" />
          Nuevo Supervisor
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="card p-4">
          <div className="flex items-center">
            <div className="p-2 bg-blue-100 rounded-lg">
              <Users className="text-blue-600" size={20} />
            </div>
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-600">Total</p>
              <p className="text-2xl font-bold text-gray-900">{stats.total}</p>
            </div>
          </div>
        </div>

        <div className="card p-4">
          <div className="flex items-center">
            <div className="p-2 bg-green-100 rounded-lg">
              <UserCheck className="text-green-600" size={20} />
            </div>
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-600">Activos</p>
              <p className="text-2xl font-bold text-gray-900">{stats.active}</p>
            </div>
          </div>
        </div>

        <div className="card p-4">
          <div className="flex items-center">
            <div className="p-2 bg-red-100 rounded-lg">
              <ShieldOff className="text-red-600" size={20} />
            </div>
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-600">Inactivos</p>
              <p className="text-2xl font-bold text-gray-900">{stats.inactive}</p>
            </div>
          </div>
        </div>

        <div className="card p-4">
          <div className="flex items-center">
            <div className="p-2 bg-yellow-100 rounded-lg">
              <AlertCircle className="text-yellow-600" size={20} />
            </div>
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-600">Con Tareas Pendientes</p>
              <p className="text-2xl font-bold text-gray-900">{stats.withPendingTasks}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="card p-4">
        <div className="flex items-center space-x-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
            <input
              type="text"
              placeholder="Buscar supervisores..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="form-input pl-10 w-full"
            />
          </div>
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`btn-secondary flex items-center ${showFilters ? 'bg-brand-light-green text-brand-dark-green' : ''}`}
          >
            <Filter size={16} className="mr-2" />
            Filtros
          </button>
        </div>

        {showFilters && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4 pt-4 border-t border-gray-200">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Sede</label>
              <select
                value={selectedSede}
                onChange={(e) => setSelectedSede(e.target.value)}
                className="form-input w-full"
              >
                {sedeOptions.map(sede => (
                  <option key={sede.value} value={sede.value}>{sede.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Estado</label>
              <select
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
                className="form-input w-full"
              >
                {statuses.map(status => (
                  <option key={status.value} value={status.value}>{status.label}</option>
                ))}
              </select>
            </div>
          </div>
        )}
      </div>

      {/* Supervisors Table */}
      <div className="card">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Supervisor
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Sede Asignada
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Operarios
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Estado
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Fecha Creación
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Último acceso
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Acciones
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-6 py-4 text-center text-gray-500">
                    Cargando supervisores...
                  </td>
                </tr>
              ) : filteredSupervisors.map(supervisor => (
                <tr key={supervisor.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <div className="h-10 w-10 flex-shrink-0">
                        <div className="h-10 w-10 rounded-full bg-brand-green flex items-center justify-center">
                          <span className="text-white text-sm font-medium">
                            {getAvatarInitials(supervisor.name)}
                          </span>
                        </div>
                      </div>
                      <div className="ml-4">
                        <div className="text-sm font-medium text-gray-900">{supervisor.name}</div>
                        <div className="text-sm text-gray-500 flex items-center">
                          <Mail size={12} className="mr-1" />
                          {supervisor.email}
                        </div>
                        {supervisor.phone && (
                          <div className="text-sm text-gray-500 flex items-center">
                            <Phone size={12} className="mr-1" />
                            {supervisor.phone}
                          </div>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    {supervisor.assignedSede ? (
                      <div>
                        <div className="text-sm text-gray-900">{supervisor.assignedSede.name}</div>
                        <div className="text-sm text-gray-500 flex items-center">
                          <MapPin size={12} className="mr-1" />
                          {supervisor.assignedSede.codigo}
                        </div>
                      </div>
                    ) : (
                      <span className="text-sm text-gray-500">Sin asignar</span>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900">{supervisor.operatorCount} operarios</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                      supervisor.isActive
                        ? 'bg-green-100 text-green-800'
                        : 'bg-red-100 text-red-800'
                    }`}>
                      {supervisor.isActive ? (
                        <>
                          <Shield size={12} className="mr-1" />
                          Activo
                        </>
                      ) : (
                        <>
                          <ShieldOff size={12} className="mr-1" />
                          Inactivo
                        </>
                      )}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900">
                      {formatDate(supervisor.createdAt)}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900">
                      {supervisor.lastLogin ? formatDateTime(supervisor.lastLogin) : 'Nunca'}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    <div className="flex items-center justify-end space-x-2">
                      <button
                        className="text-gray-400 hover:text-gray-600"
                        title="Ver supervisor"
                      >
                        <Eye size={16} />
                      </button>
                      <button
                        onClick={() => handleEditSupervisor(supervisor)}
                        className="text-gray-400 hover:text-gray-600"
                        title="Editar supervisor"
                      >
                        <Edit size={16} />
                      </button>
                      <button
                        onClick={() => handleDeleteSupervisor(supervisor)}
                        className="text-gray-400 hover:text-red-600"
                        title="Eliminar supervisor"
                      >
                        <Trash2 size={16} />
                      </button>
                      <button className="text-gray-400 hover:text-gray-600">
                        <MoreVertical size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {!loading && filteredSupervisors.length === 0 && (
        <div className="text-center py-12">
          <Users className="mx-auto h-12 w-12 text-gray-400" />
          <h3 className="mt-2 text-sm font-medium text-gray-900">
            {supervisors.length === 0 ? 'No hay supervisores creados' : 'No se encontraron supervisores'}
          </h3>
          <p className="mt-1 text-sm text-gray-500">
            {supervisors.length === 0
              ? 'Cree su primer supervisor para comenzar.'
              : 'Intente ajustar los filtros o crear un nuevo supervisor.'
            }
          </p>
        </div>
      )}

      {/* Create Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-[9999] overflow-y-auto modal-overlay">
          <div className="flex items-end justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
            <div className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity" onClick={() => !creating && setShowCreateModal(false)}></div>
            <span className="hidden sm:inline-block sm:align-middle sm:h-screen">&#8203;</span>
            <div className="inline-block align-bottom bg-white rounded-lg px-4 pt-5 pb-4 text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full sm:p-6 modal-content">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg leading-6 font-medium text-gray-900">Crear Nuevo Supervisor</h3>
                <button
                  onClick={() => !creating && setShowCreateModal(false)}
                  className="text-gray-400 hover:text-gray-600"
                  disabled={creating}
                >
                  <X size={24} />
                </button>
              </div>

              <form onSubmit={handleCreateSupervisor} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Nombre Completo
                  </label>
                  <input
                    type="text"
                    value={createFormData.name}
                    onChange={(e) => setCreateFormData(prev => ({ ...prev, name: e.target.value }))}
                    className="form-input w-full"
                    placeholder="Carlos Méndez"
                    disabled={creating}
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Email
                  </label>
                  <input
                    type="email"
                    value={createFormData.email}
                    onChange={(e) => setCreateFormData(prev => ({ ...prev, email: e.target.value }))}
                    className="form-input w-full"
                    placeholder="carlos.mendez@empresa.com"
                    disabled={creating}
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Contraseña
                  </label>
                  <input
                    type="password"
                    value={createFormData.password}
                    onChange={(e) => setCreateFormData(prev => ({ ...prev, password: e.target.value }))}
                    className="form-input w-full"
                    placeholder="Contraseña segura"
                    disabled={creating}
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Sede Asignada
                  </label>
                  <select
                    value={createFormData.assigned_sede}
                    onChange={(e) => setCreateFormData(prev => ({ ...prev, assigned_sede: e.target.value }))}
                    className="form-input w-full"
                    disabled={creating}
                  >
                    <option value="">Seleccionar sede...</option>
                    {regenteSedesToShow.map(sede => (
                      <option key={sede.id} value={sede.id}>
                        {sede.name} ({sede.codigo})
                      </option>
                    ))}
                  </select>
                </div>

                {error && (
                  <div className="text-sm text-red-600 bg-red-50 p-2 rounded">
                    {error}
                  </div>
                )}

                <div className="flex justify-end space-x-3 pt-4">
                  <button
                    type="button"
                    onClick={() => setShowCreateModal(false)}
                    disabled={creating}
                    className="btn-secondary"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={creating}
                    className="btn-primary"
                  >
                    {creating ? 'Creando...' : 'Crear Supervisor'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {showEditModal && selectedSupervisor && (
        <div className="fixed inset-0 z-[9999] overflow-y-auto modal-overlay">
          <div className="flex items-end justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
            <div className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity" onClick={() => !editing && setShowEditModal(false)}></div>
            <span className="hidden sm:inline-block sm:align-middle sm:h-screen">&#8203;</span>
            <div className="inline-block align-bottom bg-white rounded-lg px-4 pt-5 pb-4 text-left shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-md sm:w-full sm:p-6 modal-content">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg leading-6 font-medium text-gray-900">Editar Supervisor</h3>
                <button
                  onClick={() => !editing && setShowEditModal(false)}
                  className="text-gray-400 hover:text-gray-600"
                  disabled={editing}
                >
                  <X size={24} />
                </button>
              </div>

              <form onSubmit={handleUpdateSupervisor} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Nombre Completo
                  </label>
                  <input
                    type="text"
                    value={editFormData.name}
                    onChange={(e) => setEditFormData(prev => ({ ...prev, name: e.target.value }))}
                    className="form-input w-full"
                    placeholder="Juan Pérez"
                    disabled={editing}
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Correo Electrónico
                  </label>
                  <input
                    type="email"
                    value={editFormData.email}
                    onChange={(e) => setEditFormData(prev => ({ ...prev, email: e.target.value }))}
                    className="form-input w-full"
                    placeholder="supervisor@inal.go.cr"
                    disabled={editing}
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Sede Asignada
                  </label>
                  <select
                    value={editFormData.assigned_sede}
                    onChange={(e) => setEditFormData(prev => ({ ...prev, assigned_sede: e.target.value }))}
                    className="form-input w-full"
                    disabled={editing}
                  >
                    <option value="">Seleccionar sede...</option>
                    {regenteSedesToShow.map(sede => (
                      <option key={sede.id} value={sede.id}>
                        {sede.name} ({sede.codigo})
                      </option>
                    ))}
                  </select>
                </div>

                {error && (
                  <div className="text-sm text-red-600 bg-red-50 p-2 rounded">
                    {error}
                  </div>
                )}

                <div className="flex justify-end space-x-3 pt-4">
                  <button
                    type="button"
                    onClick={() => setShowEditModal(false)}
                    disabled={editing}
                    className="btn-secondary"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={editing}
                    className="btn-primary"
                  >
                    {editing ? 'Actualizando...' : 'Actualizar Supervisor'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteModal && selectedSupervisor && (
        <div className="fixed inset-0 z-[9999] overflow-y-auto modal-overlay">
          <div className="flex items-end justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
            <div className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity" onClick={() => !deleting && setShowDeleteModal(false)}></div>
            <span className="hidden sm:inline-block sm:align-middle sm:h-screen">&#8203;</span>
            <div className="inline-block align-bottom bg-white rounded-lg px-4 pt-5 pb-4 text-left shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full sm:p-6 modal-content">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg leading-6 font-medium text-gray-900">Eliminar Supervisor</h3>
                <button
                  onClick={() => !deleting && setShowDeleteModal(false)}
                  className="text-gray-400 hover:text-gray-600"
                  disabled={deleting}
                >
                  <X size={24} />
                </button>
              </div>

              <form onSubmit={handleConfirmDelete} className="space-y-4">
                <div className="bg-red-50 border border-red-200 rounded-md p-4">
                  <div className="flex">
                    <div className="flex-shrink-0">
                      <Trash2 className="h-5 w-5 text-red-400" />
                    </div>
                    <div className="ml-3">
                      <h3 className="text-sm font-medium text-red-800">
                        ¿Está seguro que desea eliminar este supervisor?
                      </h3>
                      <div className="mt-2 text-sm text-red-700">
                        <p>Esta acción no se puede deshacer. El supervisor "{selectedSupervisor.name}" será eliminado permanentemente.</p>
                      </div>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Confirme con su contraseña
                  </label>
                  <input
                    type="password"
                    value={deletePassword}
                    onChange={(e) => setDeletePassword(e.target.value)}
                    className="form-input w-full"
                    placeholder="Ingrese su contraseña"
                    disabled={deleting}
                    required
                  />
                </div>

                {error && (
                  <div className="text-sm text-red-600 bg-red-50 p-2 rounded">
                    {error}
                  </div>
                )}

                <div className="flex justify-end space-x-3">
                  <button
                    type="button"
                    onClick={() => setShowDeleteModal(false)}
                    disabled={deleting}
                    className="btn-secondary"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={deleting || !deletePassword.trim()}
                    className="bg-red-600 text-white px-4 py-2 rounded-md hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {deleting ? 'Eliminando...' : 'Eliminar Supervisor'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

    </div>
  )
}