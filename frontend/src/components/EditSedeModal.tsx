import { useState, useEffect } from 'react'
import { X, Building, MapPin, Phone, Hash } from 'lucide-react'

interface Sede {
  id: string
  uuid: string
  name: string
  codigo: string
  direccion: string
  telefono: string
  logo?: string | null
  createdAt: string
  updatedAt: string
}

interface EditSedeModalProps {
  isOpen: boolean
  onClose: () => void
  onSave: (sedeData: { name?: string; codigo?: string; direccion?: string; telefono?: string }) => Promise<void>
  sede: Sede | null
}

export default function EditSedeModal({
  isOpen,
  onClose,
  onSave,
  sede
}: EditSedeModalProps) {
  const [formData, setFormData] = useState({
    name: '',
    codigo: '',
    direccion: '',
    telefono: ''
  })
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (sede) {
      setFormData({
        name: sede.name || '',
        codigo: sede.codigo || '',
        direccion: sede.direccion || '',
        telefono: sede.telefono || ''
      })
    }
  }, [sede])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!formData.name.trim() || !formData.codigo.trim()) {
      setError('Nombre y código son requeridos')
      return
    }

    setIsSaving(true)
    setError('')

    try {
      await onSave({
        name: formData.name.trim(),
        codigo: formData.codigo.trim(),
        direccion: formData.direccion.trim(),
        telefono: formData.telefono.trim()
      })
      onClose()
    } catch (err: any) {
      setError(err.response?.data?.error || 'Error al actualizar sede')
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

  if (!isOpen || !sede) return null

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
                <Building className="h-6 w-6 text-brand-green" />
              </div>
              <div className="ml-3">
                <h3 className="text-lg leading-6 font-medium text-gray-900">
                  Editar Sede
                </h3>
                <p className="text-sm text-gray-500">
                  Modificar información de {sede.name}
                </p>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  <Building size={14} className="inline mr-1" />
                  Nombre de la Sede
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                  className="form-input w-full"
                  placeholder="Planta Principal"
                  disabled={isSaving}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  <Hash size={14} className="inline mr-1" />
                  Código
                </label>
                <input
                  type="text"
                  value={formData.codigo}
                  onChange={(e) => setFormData(prev => ({ ...prev, codigo: e.target.value }))}
                  className="form-input w-full"
                  placeholder="PP001"
                  disabled={isSaving}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  <MapPin size={14} className="inline mr-1" />
                  Dirección
                </label>
                <textarea
                  value={formData.direccion}
                  onChange={(e) => setFormData(prev => ({ ...prev, direccion: e.target.value }))}
                  className="form-input w-full"
                  placeholder="Dirección completa de la sede"
                  rows={2}
                  disabled={isSaving}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  <Phone size={14} className="inline mr-1" />
                  Teléfono
                </label>
                <input
                  type="text"
                  value={formData.telefono}
                  onChange={(e) => setFormData(prev => ({ ...prev, telefono: e.target.value }))}
                  className="form-input w-full"
                  placeholder="+506 2222-3333"
                  disabled={isSaving}
                />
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