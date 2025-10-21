import { useState, useEffect } from 'react'
import {
  Plus,
  Search,
  Edit,
  Trash2,
  MapPin,
  Phone,
  Building,
  Calendar,
  MoreVertical,
  XCircle
} from 'lucide-react'
import { sedesApi } from '../services/api'
import { useAuth } from '../contexts/AuthContext'
import PasswordConfirmModal from '../components/PasswordConfirmModal'
import EditSedeModal from '../components/EditSedeModal'

interface Sede {
  id: string
  uuid: string
  name: string
  codigo: string
  direccion: string
  telefono: string
  createdAt: string
  updatedAt: string
}

export default function SedesManagement() {
  const [sedes, setSedes] = useState<Sede[]>([])
  const [searchTerm, setSearchTerm] = useState('')
  const [showAddModal, setShowAddModal] = useState(false)
  const [editingSede, setEditingSede] = useState<Sede | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [apiError, setApiError] = useState('')
  const [createLoading, setCreateLoading] = useState(false)
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [sedeToDelete, setSedeToDelete] = useState<Sede | null>(null)
  const [showEditModal, setShowEditModal] = useState(false)
  const [sedeToEdit, setSedeToEdit] = useState<Sede | null>(null)

  const { logout } = useAuth()

  // Load sedes from backend
  useEffect(() => {
    const loadSedes = async () => {
      try {
        console.log('🔍 Loading sedes from API...')
        const response = await sedesApi.getSedes()
        console.log('✅ Sedes loaded successfully:', response)

        setSedes(response.sedes)
        setApiError('')
      } catch (error: any) {
        console.error('❌ Error loading sedes:', error)

        if (error.response?.status === 401) {
          console.log('🚫 Unauthorized access to sedes API - logging out')
          setApiError('No tienes permisos para acceder a esta información. Redirigiendo...')
          setTimeout(() => {
            logout()
          }, 2000)
        } else if (error.response?.status === 403) {
          setApiError('No tienes permisos para ver esta información.')
          setSedes([])
        } else {
          setApiError('Error al cargar sedes del servidor.')
          setSedes([])
        }
      } finally {
        setIsLoading(false)
      }
    }

    loadSedes()
  }, [logout])

  // Filter sedes
  const filteredSedes = sedes.filter(sede => {
    return sede.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
           sede.codigo.toLowerCase().includes(searchTerm.toLowerCase()) ||
           sede.direccion.toLowerCase().includes(searchTerm.toLowerCase())
  })

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-96">
        <div className="text-center">
          <div className="w-8 h-8 bg-brand-green rounded-full animate-pulse mx-auto mb-2"></div>
          <p className="text-gray-600">Cargando sedes...</p>
        </div>
      </div>
    )
  }

  const handleDeleteClick = (sede: Sede) => {
    setSedeToDelete(sede)
    setShowDeleteModal(true)
  }

  const handleDeleteConfirm = async (password: string) => {
    if (!sedeToDelete) return

    try {
      await sedesApi.deleteSede(sedeToDelete.id, password)

      // Remove sede from local state (frontend delete)
      setSedes(sedes.filter(s => s.id !== sedeToDelete.id))

      setShowDeleteModal(false)
      setSedeToDelete(null)
      setApiError('')
    } catch (error: any) {
      throw error // Let the modal handle the error display
    }
  }

  const handleEditClick = (sede: Sede) => {
    setSedeToEdit(sede)
    setShowEditModal(true)
  }

  const handleEditSave = async (sedeData: { name?: string; codigo?: string; direccion?: string; telefono?: string }) => {
    if (!sedeToEdit) return

    try {
      const response = await sedesApi.updateSede(sedeToEdit.id, sedeData)

      if (response.success) {
        // Update sede in local state
        const updatedSede = response.sede
        setSedes(sedes.map(s => s.id === sedeToEdit.id ? updatedSede : s))

        setShowEditModal(false)
        setSedeToEdit(null)
        setApiError('')
      }
    } catch (error: any) {
      throw error // Let the modal handle the error display
    }
  }

  const handleCreateSede = async (data: { name: string; codigo: string; direccion: string; telefono: string }) => {
    setCreateLoading(true)
    try {
      const response = await sedesApi.createSede(data)

      if (response.success) {
        // Add the new sede to the list
        setSedes([...sedes, response.sede])
        setShowAddModal(false)
        setApiError('')
      }
    } catch (error: any) {
      console.error('Error creating sede:', error)
      setApiError('Error al crear sede: ' + (error.response?.data?.error || 'Error desconocido'))
    } finally {
      setCreateLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Gestión de Sedes</h1>
          <p className="text-gray-600">Administrar plantas, almacenes y centros de distribución</p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="btn-primary flex items-center space-x-2"
        >
          <Plus size={16} />
          <span>Nueva Sede</span>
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
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="card p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total Sedes</p>
              <p className="text-3xl font-bold text-gray-900">{sedes.length}</p>
            </div>
            <Building className="h-8 w-8 text-blue-500" />
          </div>
        </div>

        <div className="card p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Plantas</p>
              <p className="text-3xl font-bold text-green-600">{sedes.filter(s => s.name.toLowerCase().includes('planta')).length}</p>
            </div>
            <Building className="h-8 w-8 text-green-500" />
          </div>
        </div>

        <div className="card p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Centros</p>
              <p className="text-3xl font-bold text-purple-600">{sedes.filter(s => s.name.toLowerCase().includes('centro') || s.name.toLowerCase().includes('almacén')).length}</p>
            </div>
            <MapPin className="h-8 w-8 text-purple-500" />
          </div>
        </div>
      </div>

      {/* Search */}
      <div className="card p-6">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={16} />
          <input
            type="text"
            placeholder="Buscar por nombre, código o dirección..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="form-input pl-10 w-full"
          />
        </div>
      </div>

      {/* Sedes Table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Sede
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Código
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Dirección
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Teléfono
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Fecha Creación
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Acciones
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredSedes.map((sede) => (
                <tr key={sede.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4">
                    <div className="flex items-center">
                      <div className="w-10 h-10 bg-brand-green rounded-full flex items-center justify-center text-white font-medium">
                        {sede.codigo}
                      </div>
                      <div className="ml-4">
                        <div className="text-sm font-medium text-gray-900">{sede.name}</div>
                        <div className="text-sm text-gray-500">Sede Operativa</div>
                      </div>
                    </div>
                  </td>

                  <td className="px-6 py-4 text-sm text-gray-900">
                    <span className="bg-gray-100 text-gray-800 px-2 py-1 rounded-md text-xs font-medium">
                      {sede.codigo}
                    </span>
                  </td>

                  <td className="px-6 py-4 text-sm text-gray-500">
                    <div className="flex items-center">
                      <MapPin size={14} className="mr-1" />
                      {sede.direccion}
                    </div>
                  </td>

                  <td className="px-6 py-4 text-sm text-gray-500">
                    {sede.telefono && (
                      <div className="flex items-center">
                        <Phone size={14} className="mr-1" />
                        {sede.telefono}
                      </div>
                    )}
                  </td>

                  <td className="px-6 py-4 text-sm text-gray-500">
                    <div className="flex items-center">
                      <Calendar size={14} className="mr-1" />
                      {new Date(sede.createdAt).toLocaleDateString('es-ES')}
                    </div>
                  </td>

                  <td className="px-6 py-4 text-sm font-medium">
                    <div className="flex items-center space-x-2">
                      <button
                        onClick={() => handleEditClick(sede)}
                        className="text-brand-green hover:text-brand-dark-green"
                        title="Editar sede"
                      >
                        <Edit size={16} />
                      </button>
                      <button
                        onClick={() => handleDeleteClick(sede)}
                        className="text-red-600 hover:text-red-800"
                        title="Eliminar sede"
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
      {filteredSedes.length === 0 && (
        <div className="card p-12 text-center">
          <Building className="mx-auto h-12 w-12 text-gray-400" />
          <h3 className="mt-2 text-sm font-medium text-gray-900">No se encontraron sedes</h3>
          <p className="mt-1 text-sm text-gray-500">
            {searchTerm
              ? 'Intenta ajustar el término de búsqueda.'
              : 'Comienza agregando una nueva sede.'
            }
          </p>
          {!searchTerm && (
            <div className="mt-6">
              <button
                onClick={() => setShowAddModal(true)}
                className="btn-primary"
              >
                <Plus size={16} className="mr-2" />
                Agregar Sede
              </button>
            </div>
          )}
        </div>
      )}

      {/* Add Sede Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[9999] modal-overlay">
          <div className="bg-white rounded-lg p-6 w-full max-w-md modal-content">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">Crear Nueva Sede</h3>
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
                handleCreateSede({
                  name: formData.get('name') as string,
                  codigo: formData.get('codigo') as string,
                  direccion: formData.get('direccion') as string,
                  telefono: formData.get('telefono') as string,
                })
              }}
              className="space-y-4"
            >
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Nombre de la Sede
                </label>
                <input
                  type="text"
                  name="name"
                  required
                  className="form-input w-full"
                  placeholder="Planta Puntarenas"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Código
                </label>
                <input
                  type="text"
                  name="codigo"
                  required
                  className="form-input w-full"
                  placeholder="PP005"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Dirección
                </label>
                <input
                  type="text"
                  name="direccion"
                  required
                  className="form-input w-full"
                  placeholder="Zona Industrial Puntarenas"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Teléfono
                </label>
                <input
                  type="text"
                  name="telefono"
                  className="form-input w-full"
                  placeholder="+506 2661-0000"
                />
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
                  {createLoading ? 'Creando...' : 'Crear Sede'}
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
          setSedeToDelete(null)
        }}
        onConfirm={handleDeleteConfirm}
        title="Eliminar Sede"
        message="Esta acción no se puede deshacer. La sede será ocultada del sistema."
        itemName={sedeToDelete?.name || ''}
      />

      {/* Edit Sede Modal */}
      <EditSedeModal
        isOpen={showEditModal}
        onClose={() => {
          setShowEditModal(false)
          setSedeToEdit(null)
        }}
        onSave={handleEditSave}
        sede={sedeToEdit}
      />

    </div>
  )
}