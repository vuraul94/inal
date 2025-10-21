import { useState, useEffect } from 'react'
import {
  Plus,
  Search,
  Filter,
  Edit,
  Trash2,
  Users,
  Mail,
  Phone,
  MapPin,
  Calendar,
  CheckCircle,
  XCircle,
  MoreVertical
} from 'lucide-react'
import { User } from '../types'
import { usersApi, sedesApi } from '../services/api'
import { useAuth } from '../contexts/AuthContext'
import PasswordConfirmModal from '../components/PasswordConfirmModal'
import EditUserModal from '../components/EditUserModal'


export default function RegentesManagement() {
  const [allUsers, setAllUsers] = useState<User[]>([])
  const [regentes, setRegentes] = useState<User[]>([])
  const [sedes, setSedes] = useState<any[]>([])
  const [searchTerm, setSearchTerm] = useState('')
  const [filterSede, setFilterSede] = useState('')
  const [showAddModal, setShowAddModal] = useState(false)
  const [editingRegente, setEditingRegente] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [apiError, setApiError] = useState('')
  const [createLoading, setCreateLoading] = useState(false)
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [userToDelete, setUserToDelete] = useState<User | null>(null)
  const [showEditModal, setShowEditModal] = useState(false)
  const [userToEdit, setUserToEdit] = useState<User | null>(null)

  const { logout } = useAuth()

  // Load users and sedes from backend
  useEffect(() => {
    const loadData = async () => {
      try {
        console.log('🔍 Loading data from API...')

        // Load users and sedes in parallel
        const [usersResponse, sedesResponse] = await Promise.all([
          usersApi.getUsers(),
          sedesApi.getSedes()
        ])

        console.log('✅ Data loaded successfully:', { users: usersResponse, sedes: sedesResponse })

        setAllUsers(usersResponse.users)
        setSedes(sedesResponse.sedes)

        // Filter only regentes
        const regentesOnly = usersResponse.users.filter(user => user.role === 'regente')
        setRegentes(regentesOnly)
        setApiError('')
      } catch (error: any) {
        console.error('❌ Error loading data:', error)

        if (error.response?.status === 401) {
          console.log('🚫 Unauthorized access to API - logging out')
          setApiError('No tienes permisos para acceder a esta información. Redirigiendo...')
          setTimeout(() => {
            logout()
          }, 2000)
        } else if (error.response?.status === 403) {
          setApiError('No tienes permisos para ver esta información.')
          setRegentes([])
          setSedes([])
        } else {
          setApiError('Error al cargar datos del servidor.')
          setRegentes([])
          setSedes([])
        }
      } finally {
        setIsLoading(false)
      }
    }

    loadData()
  }, [])

  // Get sedes names for filter dropdown
  const sedeNames = sedes.map(sede => sede.name)

  // Filter regentes
  const filteredRegentes = regentes.filter(regente => {
    const matchesSearch = regente.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         regente.email.toLowerCase().includes(searchTerm.toLowerCase())

    const matchesSede = !filterSede ||
                       (regente.assignedSede && regente.assignedSede.name === filterSede)

    return matchesSearch && matchesSede
  })

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-96">
        <div className="text-center">
          <div className="w-8 h-8 bg-brand-green rounded-full animate-pulse mx-auto mb-2"></div>
          <p className="text-gray-600">Cargando regentes...</p>
        </div>
      </div>
    )
  }

  const handleDeleteClick = (user: User) => {
    setUserToDelete(user)
    setShowDeleteModal(true)
  }

  const handleDeleteConfirm = async (password: string) => {
    if (!userToDelete) return

    try {
      await usersApi.deleteUser(userToDelete.id, password)

      // Remove user from local state (frontend delete)
      setRegentes(regentes.filter(r => r.id !== userToDelete.id))
      setAllUsers(allUsers.filter(u => u.id !== userToDelete.id))

      setShowDeleteModal(false)
      setUserToDelete(null)
      setApiError('')
    } catch (error: any) {
      throw error // Let the modal handle the error display
    }
  }

  const handleEditClick = (user: User) => {
    setUserToEdit(user)
    setShowEditModal(true)
  }

  const handleEditSave = async (userData: { name?: string; email?: string; assigned_sede?: string | null; isActive?: boolean }) => {
    if (!userToEdit) return

    try {
      const response = await usersApi.updateUser(userToEdit.id, userData)

      if (response.success) {
        // Update user in local state
        const updatedUser = response.user
        setRegentes(regentes.map(r => r.id === userToEdit.id ? updatedUser : r))
        setAllUsers(allUsers.map(u => u.id === userToEdit.id ? updatedUser : u))

        setShowEditModal(false)
        setUserToEdit(null)
        setApiError('')
      }
    } catch (error: any) {
      throw error // Let the modal handle the error display
    }
  }

  const handleToggleStatus = async (id: string) => {
    // This would require a separate API endpoint for toggle status
    // For now, we'll keep the old functionality but could be enhanced
    setRegentes(regentes.map(r =>
      r.id === id
        ? { ...r, isActive: !r.isActive }
        : r
    ))
  }

  const handleCreateRegente = async (data: { name: string; email: string; password: string; username: string; assigned_sede?: string }) => {
    setCreateLoading(true)
    try {
      const response = await usersApi.createUser({
        ...data,
        role: 'regente'
      })

      if (response.success) {
        // Add the new regente to the list
        setRegentes([...regentes, response.user])
        setShowAddModal(false)
        setApiError('')
      }
    } catch (error: any) {
      console.error('Error creating regente:', error)
      setApiError('Error al crear regente: ' + (error.response?.data?.error || 'Error desconocido'))
    } finally {
      setCreateLoading(false)
    }
  }


  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Gestión de Regentes</h1>
          <p className="text-gray-600">Administrar ingenieros de alimentos y autoridades técnicas</p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="btn-primary flex items-center space-x-2"
        >
          <Plus size={16} />
          <span>Nuevo Regente</span>
        </button>
      </div>

      {/* API Error Message */}
      {apiError && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
          <div className="flex">
            <div className="flex-shrink-0">
              <svg className="h-5 w-5 text-yellow-400" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="ml-3">
              <p className="text-sm text-yellow-700">{apiError}</p>
            </div>
          </div>
        </div>
      )}

      {/* Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="card p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total Regentes</p>
              <p className="text-3xl font-bold text-gray-900">{regentes.length}</p>
            </div>
            <Users className="h-8 w-8 text-blue-500" />
          </div>
        </div>

        <div className="card p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Activos</p>
              <p className="text-3xl font-bold text-green-600">{regentes.filter(r => r.isActive).length}</p>
            </div>
            <CheckCircle className="h-8 w-8 text-green-500" />
          </div>
        </div>

        <div className="card p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Inactivos</p>
              <p className="text-3xl font-bold text-red-600">{regentes.filter(r => !r.isActive).length}</p>
            </div>
            <XCircle className="h-8 w-8 text-red-500" />
          </div>
        </div>

        <div className="card p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Sedes Cubiertas</p>
              <p className="text-3xl font-bold text-gray-900">{sedes.length}</p>
            </div>
            <MapPin className="h-8 w-8 text-purple-500" />
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="card p-6">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={16} />
              <input
                type="text"
                placeholder="Buscar por nombre o email..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="form-input pl-10"
              />
            </div>
          </div>
          
          <div className="sm:w-64">
            <select
              value={filterSede}
              onChange={(e) => setFilterSede(e.target.value)}
              className="form-input"
            >
              <option value="">Todas las sedes</option>
              {sedes.map(sede => (
                <option key={sede.id} value={sede.name}>{sede.name}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Regentes Table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Regente
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Email
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Sede Asignada
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Fecha Creación
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Estado
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Acciones
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredRegentes.map((regente) => (
                <tr key={regente.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4">
                    <div className="flex items-center">
                      <div className="w-10 h-10 bg-brand-green rounded-full flex items-center justify-center text-white font-medium">
                        {regente.name.split(' ').map(n => n[0]).join('')}
                      </div>
                      <div className="ml-4">
                        <div className="text-sm font-medium text-gray-900">{regente.name}</div>
                        <div className="text-sm text-gray-500">Regente de Calidad</div>
                      </div>
                    </div>
                  </td>
                  
                  <td className="px-6 py-4 text-sm text-gray-900">
                    <div className="flex items-center">
                      <Mail size={16} className="text-gray-400 mr-1" />
                      {regente.email}
                    </div>
                  </td>

                  <td className="px-6 py-4 text-sm text-gray-500">
                    {regente.assignedSede ? (
                      <div className="flex items-center">
                        <MapPin size={14} className="mr-1 text-blue-500" />
                        <span className="text-blue-600">{regente.assignedSede.name}</span>
                        <span className="text-xs text-gray-400 ml-1">({regente.assignedSede.codigo})</span>
                      </div>
                    ) : (
                      <span className="text-gray-400 italic">Sin asignar</span>
                    )}
                  </td>

                  <td className="px-6 py-4 text-sm text-gray-500">
                    <div className="flex items-center">
                      <Calendar size={14} className="mr-1" />
                      {new Date(regente.createdAt).toLocaleDateString('es-ES')}
                    </div>
                  </td>
                  
                  <td className="px-6 py-4">
                    <button
                      onClick={() => handleToggleStatus(regente.id)}
                      className={`status-badge ${
                        regente.isActive ? 'status-completed' : 'status-pending'
                      }`}
                    >
                      {regente.isActive ? 'Activo' : 'Inactivo'}
                    </button>
                  </td>
                  
                  <td className="px-6 py-4 text-sm font-medium">
                    <div className="flex items-center space-x-2">
                      <button
                        onClick={() => handleEditClick(regente)}
                        className="text-brand-green hover:text-brand-dark-green"
                        title="Editar usuario"
                      >
                        <Edit size={16} />
                      </button>
                      <button
                        onClick={() => handleDeleteClick(regente)}
                        className="text-red-600 hover:text-red-800"
                        title="Eliminar usuario"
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

      {/* Empty state */}
      {filteredRegentes.length === 0 && (
        <div className="card p-12 text-center">
          <Users className="mx-auto h-12 w-12 text-gray-400" />
          <h3 className="mt-2 text-sm font-medium text-gray-900">No se encontraron regentes</h3>
          <p className="mt-1 text-sm text-gray-500">
            {searchTerm || filterSede 
              ? 'Intenta ajustar los filtros de búsqueda.'
              : 'Comienza agregando un nuevo regente.'
            }
          </p>
          {!searchTerm && !filterSede && (
            <div className="mt-6">
              <button 
                onClick={() => setShowAddModal(true)}
                className="btn-primary"
              >
                <Plus size={16} className="mr-2" />
                Agregar Regente
              </button>
            </div>
          )}
        </div>
      )}

      {/* Add Regente Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[9999] modal-overlay">
          <div className="bg-white rounded-lg p-6 w-full max-w-md modal-content">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">Crear Nuevo Regente</h3>
              <button
                onClick={() => setShowAddModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <XCircle size={20} />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault()
                const formData = new FormData(e.target as HTMLFormElement)
                handleCreateRegente({
                  name: formData.get('name') as string,
                  email: formData.get('email') as string,
                  password: formData.get('password') as string,
                  username: formData.get('username') as string,
                  // assigned_sede: formData.get('assigned_sede') as string || undefined, // TODO: Enable when custom fields are created
                })
              }}
              className="space-y-4"
            >
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Nombre Completo
                </label>
                <input
                  type="text"
                  name="name"
                  required
                  className="form-input w-full"
                  placeholder="Dr. Juan Pérez"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Nombre de Usuario
                </label>
                <input
                  type="text"
                  name="username"
                  required
                  className="form-input w-full"
                  placeholder="juan.perez"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Email
                </label>
                <input
                  type="email"
                  name="email"
                  required
                  className="form-input w-full"
                  placeholder="juan.perez@empresa.com"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Contraseña
                </label>
                <input
                  type="password"
                  name="password"
                  required
                  className="form-input w-full"
                  placeholder="••••••••"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Sede Asignada
                </label>
                <select
                  name="assigned_sede"
                  className="form-input w-full"
                >
                  <option value="">Sin asignar</option>
                  {sedes.map(sede => (
                    <option key={sede.id} value={sede.id}>
                      {sede.name} ({sede.codigo})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex justify-end space-x-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="btn-secondary"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={createLoading}
                  className="btn-primary"
                >
                  {createLoading ? 'Creando...' : 'Crear Regente'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      <PasswordConfirmModal
        isOpen={showDeleteModal}
        onClose={() => {
          setShowDeleteModal(false)
          setUserToDelete(null)
        }}
        onConfirm={handleDeleteConfirm}
        title="Eliminar Usuario"
        message="Esta acción no se puede deshacer. El usuario será desactivado del sistema."
        itemName={userToDelete?.name || ''}
      />

      {/* Edit User Modal */}
      <EditUserModal
        isOpen={showEditModal}
        onClose={() => {
          setShowEditModal(false)
          setUserToEdit(null)
        }}
        onSave={handleEditSave}
        user={userToEdit}
        sedes={sedes}
      />

    </div>
  )
}