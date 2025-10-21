import { useState, useEffect } from 'react'
import { X, User, Mail, MapPin, Shield, ShieldOff } from 'lucide-react'
import { User as UserType } from '../types'

interface EditUserModalProps {
  isOpen: boolean
  onClose: () => void
  onSave: (userData: { name?: string; email?: string; assigned_sede?: string | null; isActive?: boolean }) => Promise<void>
  user: UserType | null
  sedes: any[]
}

export default function EditUserModal({
  isOpen,
  onClose,
  onSave,
  user,
  sedes
}: EditUserModalProps) {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    assigned_sede: '',
    isActive: true
  })
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (user) {
      setFormData({
        name: user.name || '',
        email: user.email || '',
        assigned_sede: user.assignedSede?.id || '',
        isActive: user.isActive
      })
    }
  }, [user])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!formData.name.trim() || !formData.email.trim()) {
      setError('Nombre y email son requeridos')
      return
    }

    setIsSaving(true)
    setError('')

    try {
      const updateData: any = {
        name: formData.name.trim(),
        email: formData.email.trim(),
        isActive: formData.isActive
      }

      // Handle sede assignment
      if (formData.assigned_sede === '') {
        updateData.assigned_sede = null
      } else {
        updateData.assigned_sede = formData.assigned_sede
      }

      await onSave(updateData)
      onClose()
    } catch (err: any) {
      setError(err.response?.data?.error || 'Error al actualizar usuario')
    } finally {
      setIsSaving(false)
    }
  }

  const handleClose = () => {
    if (!isSaving) {
      onClose()
      setError('')
    }
  }

  if (!isOpen || !user) return null

  return (
    <div className="fixed inset-0 z-[9999] overflow-y-auto modal-overlay">
      <div className="flex items-end justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
        <div className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity" onClick={handleClose}></div>

        <span className="hidden sm:inline-block sm:align-middle sm:h-screen">&#8203;</span>

        <div className="inline-block align-bottom bg-white rounded-lg px-4 pt-5 pb-4 text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full sm:p-6 modal-content">
          <div className="absolute top-0 right-0 pt-4 pr-4">
            <button
              type="button"
              className="bg-white rounded-md text-gray-400 hover:text-gray-600 focus:outline-none"
              onClick={handleClose}
              disabled={isSaving}
            >
              <X size={24} />
            </button>
          </div>

          <div>
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <User className="h-6 w-6 text-brand-green" />
              </div>
              <div className="ml-3">
                <h3 className="text-lg leading-6 font-medium text-gray-900">
                  Editar Usuario
                </h3>
                <p className="text-sm text-gray-500">
                  Modificar información de {user.name}
                </p>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Nombre Completo
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                  className="form-input w-full"
                  placeholder="Dr. Juan Pérez"
                  disabled={isSaving}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Email
                </label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                  className="form-input w-full"
                  placeholder="juan.perez@empresa.com"
                  disabled={isSaving}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  <MapPin size={14} className="inline mr-1" />
                  Sede Asignada
                </label>
                <select
                  value={formData.assigned_sede}
                  onChange={(e) => setFormData(prev => ({ ...prev, assigned_sede: e.target.value }))}
                  className="form-input w-full"
                  disabled={isSaving}
                >
                  <option value="">Sin asignar</option>
                  {sedes.map(sede => (
                    <option key={sede.id} value={sede.id}>
                      {sede.name} ({sede.codigo})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-3">
                  Estado del Usuario
                </label>
                <div className="flex items-center space-x-4">
                  <button
                    type="button"
                    onClick={() => setFormData(prev => ({ ...prev, isActive: true }))}
                    disabled={isSaving}
                    className={`flex items-center space-x-2 px-3 py-2 rounded-lg border transition-colors ${
                      formData.isActive
                        ? 'bg-green-50 border-green-200 text-green-700'
                        : 'bg-gray-50 border-gray-200 text-gray-500 hover:bg-green-50 hover:border-green-200'
                    }`}
                  >
                    <Shield size={16} />
                    <span className="text-sm font-medium">Activo</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setFormData(prev => ({ ...prev, isActive: false }))}
                    disabled={isSaving}
                    className={`flex items-center space-x-2 px-3 py-2 rounded-lg border transition-colors ${
                      !formData.isActive
                        ? 'bg-red-50 border-red-200 text-red-700'
                        : 'bg-gray-50 border-gray-200 text-gray-500 hover:bg-red-50 hover:border-red-200'
                    }`}
                  >
                    <ShieldOff size={16} />
                    <span className="text-sm font-medium">Bloqueado</span>
                  </button>
                </div>
                <p className="text-xs text-gray-500 mt-1">
                  Los usuarios bloqueados no pueden acceder al sistema
                </p>
              </div>

              {error && (
                <div className="text-sm text-red-600 bg-red-50 p-2 rounded">
                  {error}
                </div>
              )}

              <div className="flex justify-end space-x-3 pt-4">
                <button
                  type="button"
                  onClick={handleClose}
                  disabled={isSaving}
                  className="btn-secondary"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="btn-primary"
                >
                  {isSaving ? 'Guardando...' : 'Guardar Cambios'}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  )
}