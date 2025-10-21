import { useState, useEffect } from 'react'
import {
  Layout,
  Plus,
  Search,
  Edit,
  Trash2,
  Eye,
  FileText,
  Settings,
  Copy,
  List,
  Calendar,
  User,
  X,
  Save,
  GripVertical,
  Type,
  Hash,
  CheckSquare,
  Calendar as CalendarIcon,
  Mail,
  Phone,
  Globe,
  FileIcon,
  Users,
  Shield
} from 'lucide-react'
import { templatesApi, supervisorsApi } from '../services/api'

interface Template {
  id: string
  uuid: string
  title: string
  description: string
  fields: TemplateField[]
  operatorAccess: boolean
  supervisorAccess: Array<{
    id: string
    name: string
  }>
  createdBy: {
    id: string
    name: string
  } | null
  createdAt: string
  updatedAt: string
  responseCount: number
}

interface TemplateField {
  id: string
  label: string
  type: 'text' | 'number' | 'email' | 'tel' | 'url' | 'textarea' | 'select' | 'checkbox' | 'radio' | 'date' | 'file'
  required: boolean
  placeholder?: string
  options?: string[]
  validation?: {
    min?: number
    max?: number
    minLength?: number
    maxLength?: number
    pattern?: string
    customMessage?: string
  }
  helpText?: string
}

interface Supervisor {
  id: string
  name: string
  email: string
}

export default function TemplateManagement() {
  const [templates, setTemplates] = useState<Template[]>([])
  const [supervisors, setSupervisors] = useState<Supervisor[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [searchTerm, setSearchTerm] = useState('')
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showViewModal, setShowViewModal] = useState(false)
  const [selectedTemplate, setSelectedTemplate] = useState<Template | null>(null)
  const [showFormBuilder, setShowFormBuilder] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [deletePassword, setDeletePassword] = useState('')
  const [deleting, setDeleting] = useState(false)

  const [createFormData, setCreateFormData] = useState({
    title: '',
    description: '',
    fields: [] as TemplateField[],
    operatorAccess: false,
    supervisorAccess: [] as string[]
  })
  const [creating, setCreating] = useState(false)

  const [editFormData, setEditFormData] = useState({
    title: '',
    description: '',
    fields: [] as TemplateField[],
    operatorAccess: false,
    supervisorAccess: [] as string[]
  })
  const [editing, setEditing] = useState(false)
  const [expandedFieldConfig, setExpandedFieldConfig] = useState<string | null>(null)

  // Load data on component mount
  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      setLoading(true)
      const [templatesResponse, supervisorsResponse] = await Promise.all([
        templatesApi.getTemplates(),
        supervisorsApi.getSupervisors()
      ])

      setTemplates(templatesResponse.templates)
      setSupervisors(supervisorsResponse.supervisors)
    } catch (err: any) {
      setError('Error al cargar datos: ' + (err.response?.data?.error || err.message))
    } finally {
      setLoading(false)
    }
  }

  const handleCreateTemplate = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!createFormData.title.trim()) {
      setError('El título es requerido')
      return
    }

    if (createFormData.fields.length === 0) {
      setError('Debe agregar al menos un campo al formulario')
      return
    }

    try {
      setCreating(true)
      setError('')

      await templatesApi.createTemplate({
        title: createFormData.title.trim(),
        description: createFormData.description,
        fields: createFormData.fields,
        operatorAccess: createFormData.operatorAccess,
        supervisorAccess: createFormData.supervisorAccess
      })

      // Reload data and close modal
      await loadData()
      setShowCreateModal(false)
      setShowFormBuilder(false)
      setCreateFormData({
        title: '',
        description: '',
        fields: [],
        operatorAccess: false,
        supervisorAccess: []
      })
    } catch (err: any) {
      setError(err.response?.data?.error || 'Error al crear plantilla')
    } finally {
      setCreating(false)
    }
  }

  const handleViewTemplate = async (template: Template) => {
    try {
      const response = await templatesApi.getTemplateById(template.id)
      setSelectedTemplate(response.template)
      setShowViewModal(true)
    } catch (err: any) {
      setError('Error al cargar plantilla: ' + (err.response?.data?.error || err.message))
    }
  }

  const handleEditTemplate = async (template: Template) => {
    try {
      const response = await templatesApi.getTemplateById(template.id)
      const templateData = response.template
      setSelectedTemplate(templateData)
      setEditFormData({
        title: templateData.title,
        description: templateData.description || '',
        fields: templateData.fields,
        operatorAccess: templateData.operatorAccess,
        supervisorAccess: templateData.supervisorAccess.map(s => s.id)
      })
      setShowEditModal(true)
      setShowFormBuilder(true)
    } catch (err: any) {
      setError('Error al cargar plantilla: ' + (err.response?.data?.error || err.message))
    }
  }

  const handleUpdateTemplate = async () => {
    if (!selectedTemplate) return

    if (!editFormData.title.trim()) {
      setError('El título es requerido')
      return
    }

    if (editFormData.fields.length === 0) {
      setError('Debe agregar al menos un campo al formulario')
      return
    }

    try {
      setEditing(true)
      setError('')

      await templatesApi.updateTemplate(selectedTemplate.id, {
        title: editFormData.title.trim(),
        description: editFormData.description,
        fields: editFormData.fields,
        operatorAccess: editFormData.operatorAccess,
        supervisorAccess: editFormData.supervisorAccess
      })

      // Reload data and close modal
      await loadData()
      setShowEditModal(false)
      setShowFormBuilder(false)
      setSelectedTemplate(null)
    } catch (err: any) {
      setError(err.response?.data?.error || 'Error al actualizar plantilla')
    } finally {
      setEditing(false)
    }
  }

  const handleDeleteTemplate = async (template: Template) => {
    setSelectedTemplate(template)
    setShowDeleteModal(true)
    setDeletePassword('')
  }

  const confirmDeleteTemplate = async () => {
    if (!selectedTemplate) return

    if (!deletePassword.trim()) {
      setError('Debe ingresar su contraseña para confirmar')
      return
    }

    try {
      setDeleting(true)
      setError('')

      await templatesApi.deleteTemplate(selectedTemplate.id, deletePassword)

      // Reload data and close modal
      await loadData()
      setShowDeleteModal(false)
      setSelectedTemplate(null)
      setDeletePassword('')
    } catch (err: any) {
      setError(err.response?.data?.error || 'Error al eliminar plantilla')
    } finally {
      setDeleting(false)
    }
  }

  const handleDuplicateTemplate = async (template: Template) => {
    try {
      setError('')

      // Create a copy with modified title
      const duplicateData = {
        title: `${template.title} (Copia)`,
        description: template.description || '',
        fields: template.fields.map(field => ({
          ...field,
          id: `field_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
        })),
        operatorAccess: template.operatorAccess,
        supervisorAccess: template.supervisorAccess.map(s => s.id)
      }

      await templatesApi.createTemplate(duplicateData)

      // Reload data to show the new duplicated template
      await loadData()
    } catch (err: any) {
      setError('Error al duplicar plantilla: ' + (err.response?.data?.error || err.message))
    }
  }

  // Form Builder Functions
  const addField = (type: TemplateField['type']) => {
    const newField: TemplateField = {
      id: `field_${Date.now()}`,
      label: getFieldLabel(type),
      type,
      required: false,
      placeholder: getFieldPlaceholder(type),
      options: type === 'select' || type === 'radio' ? ['Opción 1', 'Opción 2'] : undefined
    }

    if (showEditModal) {
      setEditFormData(prev => ({
        ...prev,
        fields: [...prev.fields, newField]
      }))
    } else {
      setCreateFormData(prev => ({
        ...prev,
        fields: [...prev.fields, newField]
      }))
    }
  }

  const updateField = (fieldId: string, updates: Partial<TemplateField>) => {
    if (showEditModal) {
      setEditFormData(prev => ({
        ...prev,
        fields: prev.fields.map(field =>
          field.id === fieldId ? { ...field, ...updates } : field
        )
      }))
    } else {
      setCreateFormData(prev => ({
        ...prev,
        fields: prev.fields.map(field =>
          field.id === fieldId ? { ...field, ...updates } : field
        )
      }))
    }
  }

  const removeField = (fieldId: string) => {
    if (showEditModal) {
      setEditFormData(prev => ({
        ...prev,
        fields: prev.fields.filter(field => field.id !== fieldId)
      }))
    } else {
      setCreateFormData(prev => ({
        ...prev,
        fields: prev.fields.filter(field => field.id !== fieldId)
      }))
    }
  }

  const moveField = (fieldId: string, direction: 'up' | 'down') => {
    const updateFields = (prev: typeof createFormData) => {
      const fields = [...prev.fields]
      const index = fields.findIndex(f => f.id === fieldId)

      if (direction === 'up' && index > 0) {
        [fields[index], fields[index - 1]] = [fields[index - 1], fields[index]]
      } else if (direction === 'down' && index < fields.length - 1) {
        [fields[index], fields[index + 1]] = [fields[index + 1], fields[index]]
      }

      return { ...prev, fields }
    }

    if (showEditModal) {
      setEditFormData(updateFields)
    } else {
      setCreateFormData(updateFields)
    }
  }

  const getFieldLabel = (type: TemplateField['type']) => {
    const labels = {
      text: 'Texto',
      number: 'Número',
      email: 'Correo Electrónico',
      tel: 'Teléfono',
      url: 'URL',
      textarea: 'Área de Texto',
      select: 'Lista Desplegable',
      checkbox: 'Casilla de Verificación',
      radio: 'Opción Múltiple',
      date: 'Fecha',
      file: 'Archivo'
    }
    return labels[type]
  }

  const getFieldPlaceholder = (type: TemplateField['type']) => {
    const placeholders = {
      text: 'Ingrese texto...',
      number: '0',
      email: 'usuario@ejemplo.com',
      tel: '+506 1234-5678',
      url: 'https://ejemplo.com',
      textarea: 'Escriba aquí...',
      select: 'Seleccione una opción',
      checkbox: '',
      radio: '',
      date: '',
      file: ''
    }
    return placeholders[type]
  }

  const getFieldIcon = (type: TemplateField['type']) => {
    const icons = {
      text: Type,
      number: Hash,
      email: Mail,
      tel: Phone,
      url: Globe,
      textarea: FileText,
      select: List,
      checkbox: CheckSquare,
      radio: CheckSquare,
      date: CalendarIcon,
      file: FileIcon
    }
    return icons[type]
  }

  const filteredTemplates = templates.filter(template =>
    template.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    template.description.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('es-CR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    })
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Gestión de Plantillas</h1>
          <p className="text-gray-600">Cree y administre plantillas de formularios dinámicos</p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="btn-primary flex items-center"
        >
          <Plus size={16} className="mr-2" />
          Nueva Plantilla
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="card p-4">
          <div className="flex items-center">
            <div className="p-2 bg-blue-100 rounded-lg">
              <Layout className="text-blue-600" size={20} />
            </div>
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-600">Total Plantillas</p>
              <p className="text-2xl font-bold text-gray-900">{templates.length}</p>
            </div>
          </div>
        </div>

        <div className="card p-4">
          <div className="flex items-center">
            <div className="p-2 bg-green-100 rounded-lg">
              <Shield className="text-green-600" size={20} />
            </div>
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-600">Con Acceso Operarios</p>
              <p className="text-2xl font-bold text-gray-900">
                {templates.filter(t => t.operatorAccess).length}
              </p>
            </div>
          </div>
        </div>

        <div className="card p-4">
          <div className="flex items-center">
            <div className="p-2 bg-purple-100 rounded-lg">
              <FileText className="text-purple-600" size={20} />
            </div>
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-600">Total Respuestas</p>
              <p className="text-2xl font-bold text-gray-900">
                {templates.reduce((sum, t) => sum + t.responseCount, 0)}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Search */}
      <div className="card p-4">
        <div className="flex items-center space-x-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
            <input
              type="text"
              placeholder="Buscar plantillas..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="form-input pl-10 w-full"
            />
          </div>
        </div>
      </div>

      {/* Error Alert */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-md p-4">
          <div className="text-sm text-red-600">{error}</div>
        </div>
      )}

      {/* Templates Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {loading ? (
          Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="card p-6 animate-pulse">
              <div className="h-4 bg-gray-200 rounded mb-4"></div>
              <div className="h-3 bg-gray-200 rounded mb-2"></div>
              <div className="h-3 bg-gray-200 rounded w-3/4"></div>
            </div>
          ))
        ) : filteredTemplates.map(template => (
          <div key={template.id} className="card p-6 hover:shadow-lg transition-shadow">
            <div className="flex items-start justify-between mb-4">
              <div className="flex-1">
                <h3 className="text-lg font-semibold text-gray-900 mb-1">{template.title}</h3>
                <p className="text-sm text-gray-600 line-clamp-2">{template.description || 'Sin descripción'}</p>
              </div>
              <div className="flex items-center space-x-1 ml-4">
                <button
                  onClick={() => handleViewTemplate(template)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <Eye size={16} />
                </button>
                <button
                  onClick={() => handleEditTemplate(template)}
                  className="text-gray-400 hover:text-gray-600"
                  title="Editar plantilla"
                >
                  <Edit size={16} />
                </button>
                <button
                  onClick={() => handleDuplicateTemplate(template)}
                  className="text-gray-400 hover:text-blue-600"
                  title="Duplicar plantilla"
                >
                  <Copy size={16} />
                </button>
                <button
                  onClick={() => handleDeleteTemplate(template)}
                  className="text-gray-400 hover:text-red-600"
                  title="Eliminar plantilla"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-500">{template.fields.length} campos</span>
                <span className="text-gray-500">{template.responseCount} respuestas</span>
              </div>

              <div className="flex items-center space-x-2">
                <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                  template.operatorAccess
                    ? 'bg-green-100 text-green-800'
                    : 'bg-yellow-100 text-yellow-800'
                }`}>
                  {template.operatorAccess ? 'Supervisores + Operarios' : 'Solo Supervisores'}
                </span>
              </div>

              <div className="flex items-center justify-between text-xs text-gray-500">
                <div className="flex items-center">
                  <User size={12} className="mr-1" />
                  {template.createdBy?.name || 'Desconocido'}
                </div>
                <div className="flex items-center">
                  <Calendar size={12} className="mr-1" />
                  {formatDate(template.createdAt)}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {!loading && filteredTemplates.length === 0 && (
        <div className="text-center py-12">
          <Layout className="mx-auto h-12 w-12 text-gray-400" />
          <h3 className="mt-2 text-sm font-medium text-gray-900">
            {templates.length === 0 ? 'No hay plantillas creadas' : 'No se encontraron plantillas'}
          </h3>
          <p className="mt-1 text-sm text-gray-500">
            {templates.length === 0
              ? 'Cree su primera plantilla para comenzar.'
              : 'Intente ajustar los filtros o crear una nueva plantilla.'
            }
          </p>
        </div>
      )}

      {/* Create/Edit Modal */}
      {(showCreateModal || showEditModal) && (
        <div className="fixed inset-0 z-[9999] overflow-y-auto modal-overlay">
          <div className="flex items-end justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
            <div className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity" onClick={() => !creating && setShowCreateModal(false)}></div>
            <span className="hidden sm:inline-block sm:align-middle sm:h-screen">&#8203;</span>
            <div className="inline-block align-bottom bg-white rounded-lg px-4 pt-5 pb-4 text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-6xl sm:w-full sm:p-6 modal-content">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg leading-6 font-medium text-gray-900">
                  {showEditModal
                    ? (showFormBuilder ? 'Editar Plantilla - Constructor de Formulario' : 'Editar Plantilla')
                    : (showFormBuilder ? 'Crear Nueva Plantilla - Constructor de Formulario' : 'Crear Nueva Plantilla')
                  }
                </h3>
                <button
                  onClick={() => {
                    if (!creating && !editing) {
                      setShowCreateModal(false)
                      setShowEditModal(false)
                      setShowFormBuilder(false)
                      setSelectedTemplate(null)
                    }
                  }}
                  className="text-gray-400 hover:text-gray-600"
                  disabled={creating || editing}
                >
                  <X size={24} />
                </button>
              </div>

              {!showFormBuilder ? (
                /* Basic Info Form */
                <form onSubmit={(e) => {
                  e.preventDefault()
                  setShowFormBuilder(true)
                }} className="space-y-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Título de la Plantilla
                    </label>
                    <input
                      type="text"
                      value={showEditModal ? editFormData.title : createFormData.title}
                      onChange={(e) => {
                        if (showEditModal) {
                          setEditFormData(prev => ({ ...prev, title: e.target.value }))
                        } else {
                          setCreateFormData(prev => ({ ...prev, title: e.target.value }))
                        }
                      }}
                      className="form-input w-full"
                      placeholder="Inspección de Calidad"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Descripción
                    </label>
                    <textarea
                      value={showEditModal ? editFormData.description : createFormData.description}
                      onChange={(e) => {
                        if (showEditModal) {
                          setEditFormData(prev => ({ ...prev, description: e.target.value }))
                        } else {
                          setCreateFormData(prev => ({ ...prev, description: e.target.value }))
                        }
                      }}
                      className="form-input w-full"
                      rows={3}
                      placeholder="Formulario para inspecciones de calidad en productos..."
                    />
                  </div>

                  <div>
                    <label className="flex items-center">
                      <input
                        type="checkbox"
                        checked={showEditModal ? editFormData.operatorAccess : createFormData.operatorAccess}
                        onChange={(e) => {
                          if (showEditModal) {
                            setEditFormData(prev => ({ ...prev, operatorAccess: e.target.checked }))
                          } else {
                            setCreateFormData(prev => ({ ...prev, operatorAccess: e.target.checked }))
                          }
                        }}
                        className="mr-2"
                      />
                      <span className="text-sm text-gray-700">Permitir acceso a operarios</span>
                    </label>
                  </div>

                  {error && (
                    <div className="text-sm text-red-600 bg-red-50 p-2 rounded">
                      {error}
                    </div>
                  )}

                  <div className="flex justify-end space-x-3">
                    <button
                      type="button"
                      onClick={() => {
                        setShowCreateModal(false)
                        setShowEditModal(false)
                        setSelectedTemplate(null)
                      }}
                      className="btn-secondary"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      className="btn-primary flex items-center"
                    >
                      <Settings size={16} className="mr-2" />
                      Continuar al Constructor
                    </button>
                  </div>
                </form>
              ) : (
                /* Form Builder */
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  {/* Field Types Panel */}
                  <div className="lg:col-span-1">
                    <h4 className="text-md font-medium text-gray-900 mb-4">Tipos de Campo</h4>
                    <div className="space-y-2 max-h-96 overflow-y-auto">
                      {([
                        'text', 'textarea', 'number', 'email', 'tel', 'url',
                        'select', 'radio', 'checkbox', 'date', 'file'
                      ] as TemplateField['type'][]).map(type => {
                        const Icon = getFieldIcon(type)
                        return (
                          <button
                            key={type}
                            type="button"
                            onClick={() => addField(type)}
                            className="w-full flex items-center p-3 border border-gray-200 rounded-lg hover:bg-gray-50 text-left"
                            disabled={creating}
                          >
                            <Icon size={16} className="text-gray-500 mr-3" />
                            <span className="text-sm font-medium">{getFieldLabel(type)}</span>
                          </button>
                        )
                      })}
                    </div>
                  </div>

                  {/* Form Preview */}
                  <div className="lg:col-span-2">
                    <div className="flex items-center justify-between mb-4">
                      <h4 className="text-md font-medium text-gray-900">Vista Previa del Formulario</h4>
                      <span className="text-sm text-gray-500">
                        {showEditModal ? editFormData.fields.length : createFormData.fields.length} campos
                      </span>
                    </div>

                    <div className="border border-gray-200 rounded-lg p-4 max-h-96 overflow-y-auto">
                      {(showEditModal ? editFormData.fields.length : createFormData.fields.length) === 0 ? (
                        <div className="text-center py-8 text-gray-500">
                          <Layout className="mx-auto h-8 w-8 mb-2" />
                          <p className="text-sm">Agregue campos desde el panel izquierdo</p>
                        </div>
                      ) : (
                        <div className="space-y-4">
                          {(showEditModal ? editFormData.fields : createFormData.fields).map((field, index) => {
                            const Icon = getFieldIcon(field.type)
                            return (
                              <div key={field.id} className="border border-gray-100 rounded-lg p-3 bg-white hover:shadow-md transition-shadow duration-200 group">
                                <div className="flex items-center justify-between mb-2">
                                  <div className="flex items-center">
                                    <GripVertical size={14} className="text-gray-400 mr-2 cursor-move group-hover:text-gray-600 transition-colors" />
                                    <Icon size={14} className="text-gray-500 mr-2" />
                                    <input
                                      type="text"
                                      value={field.label}
                                      onChange={(e) => updateField(field.id, { label: e.target.value })}
                                      className="text-sm font-medium text-gray-900 bg-transparent border-none p-0 focus:ring-0"
                                      placeholder="Etiqueta del campo"
                                    />
                                  </div>
                                  <div className="flex items-center space-x-1">
                                    <button
                                      type="button"
                                      onClick={() => moveField(field.id, 'up')}
                                      disabled={index === 0}
                                      className="p-1 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded disabled:opacity-50 disabled:hover:bg-transparent disabled:hover:text-gray-400 transition-all"
                                      title="Mover hacia arriba"
                                    >
                                      ↑
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => moveField(field.id, 'down')}
                                      disabled={index === (showEditModal ? editFormData.fields.length : createFormData.fields.length) - 1}
                                      className="p-1 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded disabled:opacity-50 disabled:hover:bg-transparent disabled:hover:text-gray-400 transition-all"
                                      title="Mover hacia abajo"
                                    >
                                      ↓
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => removeField(field.id)}
                                      className="text-red-500 hover:text-red-700"
                                    >
                                      <X size={14} />
                                    </button>
                                  </div>
                                </div>

                                <div className="space-y-2">
                                  <label className="flex items-center text-xs">
                                    <input
                                      type="checkbox"
                                      checked={field.required}
                                      onChange={(e) => updateField(field.id, { required: e.target.checked })}
                                      className="mr-1"
                                    />
                                    Campo requerido
                                  </label>

                                  {(field.type === 'text' || field.type === 'textarea' || field.type === 'email' || field.type === 'tel' || field.type === 'url') && (
                                    <input
                                      type="text"
                                      value={field.placeholder || ''}
                                      onChange={(e) => updateField(field.id, { placeholder: e.target.value })}
                                      className="w-full text-xs form-input"
                                      placeholder="Placeholder..."
                                    />
                                  )}

                                  {(field.type === 'select' || field.type === 'radio') && (
                                    <div>
                                      <label className="text-xs text-gray-600 block mb-1">Opciones:</label>
                                      {field.options?.map((option, optIndex) => (
                                        <div key={optIndex} className="flex items-center space-x-1 mb-1">
                                          <input
                                            type="text"
                                            value={option}
                                            onChange={(e) => {
                                              const newOptions = [...(field.options || [])]
                                              newOptions[optIndex] = e.target.value
                                              updateField(field.id, { options: newOptions })
                                            }}
                                            className="flex-1 text-xs form-input"
                                            placeholder={`Opción ${optIndex + 1}`}
                                          />
                                          <button
                                            type="button"
                                            onClick={() => {
                                              const newOptions = field.options?.filter((_, i) => i !== optIndex)
                                              updateField(field.id, { options: newOptions })
                                            }}
                                            className="text-red-500 hover:text-red-700"
                                          >
                                            <X size={12} />
                                          </button>
                                        </div>
                                      ))}
                                      <button
                                        type="button"
                                        onClick={() => {
                                          const newOptions = [...(field.options || []), `Opción ${(field.options?.length || 0) + 1}`]
                                          updateField(field.id, { options: newOptions })
                                        }}
                                        className="text-xs text-blue-600 hover:text-blue-800"
                                      >
                                        + Agregar opción
                                      </button>
                                    </div>
                                  )}

                                  {/* Advanced Configuration */}
                                  <div className="border-t border-gray-100 pt-2 mt-2">
                                    <button
                                      type="button"
                                      onClick={() => setExpandedFieldConfig(
                                        expandedFieldConfig === field.id ? null : field.id
                                      )}
                                      className="flex items-center text-xs text-gray-600 hover:text-gray-800"
                                    >
                                      <Settings size={12} className="mr-1" />
                                      Configuración avanzada
                                      <span className="ml-1">
                                        {expandedFieldConfig === field.id ? '▼' : '▶'}
                                      </span>
                                    </button>

                                    {expandedFieldConfig === field.id && (
                                      <div className="mt-2 space-y-2 p-2 bg-gray-50 rounded">
                                        {/* Help Text */}
                                        <div>
                                          <label className="text-xs text-gray-600 block mb-1">Texto de ayuda:</label>
                                          <input
                                            type="text"
                                            value={field.helpText || ''}
                                            onChange={(e) => updateField(field.id, { helpText: e.target.value })}
                                            className="w-full text-xs form-input"
                                            placeholder="Instrucciones adicionales para el usuario..."
                                          />
                                        </div>

                                        {/* Validation Rules */}
                                        {(field.type === 'text' || field.type === 'textarea') && (
                                          <div className="grid grid-cols-2 gap-2">
                                            <div>
                                              <label className="text-xs text-gray-600 block mb-1">Mín. caracteres:</label>
                                              <input
                                                type="number"
                                                value={field.validation?.minLength || ''}
                                                onChange={(e) => updateField(field.id, {
                                                  validation: {
                                                    ...field.validation,
                                                    minLength: e.target.value ? parseInt(e.target.value) : undefined
                                                  }
                                                })}
                                                className="w-full text-xs form-input"
                                                min="0"
                                              />
                                            </div>
                                            <div>
                                              <label className="text-xs text-gray-600 block mb-1">Máx. caracteres:</label>
                                              <input
                                                type="number"
                                                value={field.validation?.maxLength || ''}
                                                onChange={(e) => updateField(field.id, {
                                                  validation: {
                                                    ...field.validation,
                                                    maxLength: e.target.value ? parseInt(e.target.value) : undefined
                                                  }
                                                })}
                                                className="w-full text-xs form-input"
                                                min="1"
                                              />
                                            </div>
                                          </div>
                                        )}

                                        {field.type === 'number' && (
                                          <div className="grid grid-cols-2 gap-2">
                                            <div>
                                              <label className="text-xs text-gray-600 block mb-1">Valor mínimo:</label>
                                              <input
                                                type="number"
                                                value={field.validation?.min ?? ''}
                                                onChange={(e) => updateField(field.id, {
                                                  validation: {
                                                    ...field.validation,
                                                    min: e.target.value ? parseFloat(e.target.value) : undefined
                                                  }
                                                })}
                                                className="w-full text-xs form-input"
                                              />
                                            </div>
                                            <div>
                                              <label className="text-xs text-gray-600 block mb-1">Valor máximo:</label>
                                              <input
                                                type="number"
                                                value={field.validation?.max ?? ''}
                                                onChange={(e) => updateField(field.id, {
                                                  validation: {
                                                    ...field.validation,
                                                    max: e.target.value ? parseFloat(e.target.value) : undefined
                                                  }
                                                })}
                                                className="w-full text-xs form-input"
                                              />
                                            </div>
                                          </div>
                                        )}

                                        {/* Custom Pattern */}
                                        <div>
                                          <label className="text-xs text-gray-600 block mb-1">Patrón personalizado (regex):</label>
                                          <input
                                            type="text"
                                            value={field.validation?.pattern || ''}
                                            onChange={(e) => updateField(field.id, {
                                              validation: {
                                                ...field.validation,
                                                pattern: e.target.value || undefined
                                              }
                                            })}
                                            className="w-full text-xs form-input"
                                            placeholder="^[A-Za-z]+$"
                                          />
                                        </div>

                                        {/* Custom Validation Message */}
                                        <div>
                                          <label className="text-xs text-gray-600 block mb-1">Mensaje de error personalizado:</label>
                                          <input
                                            type="text"
                                            value={field.validation?.customMessage || ''}
                                            onChange={(e) => updateField(field.id, {
                                              validation: {
                                                ...field.validation,
                                                customMessage: e.target.value || undefined
                                              }
                                            })}
                                            className="w-full text-xs form-input"
                                            placeholder="Este campo no cumple con el formato requerido"
                                          />
                                        </div>
                                      </div>
                                    )}
                                  </div>
                                </div>
                              </div>
                            )
                          })}
                        </div>
                      )}
                    </div>

                    <div className="flex justify-end space-x-3 mt-6">
                      <button
                        type="button"
                        onClick={() => setShowFormBuilder(false)}
                        disabled={creating || editing}
                        className="btn-secondary"
                      >
                        Atrás
                      </button>
                      <button
                        type="button"
                        onClick={showEditModal ? handleUpdateTemplate : handleCreateTemplate}
                        disabled={
                          creating || editing ||
                          (showEditModal ? editFormData.fields.length === 0 : createFormData.fields.length === 0)
                        }
                        className="btn-primary flex items-center"
                      >
                        <Save size={16} className="mr-2" />
                        {creating || editing
                          ? (showEditModal ? 'Actualizando...' : 'Creando...')
                          : (showEditModal ? 'Actualizar Plantilla' : 'Crear Plantilla')
                        }
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* View Modal */}
      {showViewModal && selectedTemplate && (
        <div className="fixed inset-0 z-[9999] overflow-y-auto modal-overlay">
          <div className="flex items-end justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
            <div className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity" onClick={() => setShowViewModal(false)}></div>
            <span className="hidden sm:inline-block sm:align-middle sm:h-screen">&#8203;</span>
            <div className="inline-block align-bottom bg-white rounded-lg px-4 pt-5 pb-4 text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-4xl sm:w-full sm:p-6 modal-content">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg leading-6 font-medium text-gray-900">{selectedTemplate.title}</h3>
                <button
                  onClick={() => setShowViewModal(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <X size={24} />
                </button>
              </div>

              <div className="space-y-6">
                {/* Template metadata */}
                <div className="grid grid-cols-2 gap-4 p-4 bg-gray-50 rounded-lg">
                  <div>
                    <span className="text-sm font-medium text-gray-700">Descripción:</span>
                    <p className="text-sm text-gray-900">{selectedTemplate.description || 'Sin descripción'}</p>
                  </div>
                  <div>
                    <span className="text-sm font-medium text-gray-700">Campos:</span>
                    <p className="text-sm text-gray-900">{selectedTemplate.fields.length}</p>
                  </div>
                  <div>
                    <span className="text-sm font-medium text-gray-700">Acceso operarios:</span>
                    <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                      selectedTemplate.operatorAccess
                        ? 'bg-green-100 text-green-800'
                        : 'bg-yellow-100 text-yellow-800'
                    }`}>
                      {selectedTemplate.operatorAccess ? 'Permitido' : 'Solo supervisores'}
                    </span>
                  </div>
                  <div>
                    <span className="text-sm font-medium text-gray-700">Respuestas:</span>
                    <p className="text-sm text-gray-900">{selectedTemplate.responseCount}</p>
                  </div>
                </div>

                {/* Fields preview */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Campos del formulario:</label>
                  <div className="border border-gray-200 rounded-lg p-4 space-y-3 max-h-96 overflow-y-auto">
                    {selectedTemplate.fields.map((field, index) => {
                      const Icon = getFieldIcon(field.type)
                      return (
                        <div key={field.id} className="flex items-center p-2 bg-gray-50 rounded">
                          <Icon size={16} className="text-gray-500 mr-3" />
                          <div className="flex-1">
                            <span className="text-sm font-medium text-gray-900">{field.label}</span>
                            {field.required && <span className="text-red-500 ml-1">*</span>}
                            <div className="text-xs text-gray-500">
                              {getFieldLabel(field.type)}
                              {field.options && ` (${field.options.length} opciones)`}
                            </div>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              </div>

              <div className="flex justify-end pt-4">
                <button
                  onClick={() => setShowViewModal(false)}
                  className="btn-secondary"
                >
                  Cerrar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteModal && selectedTemplate && (
        <div className="fixed inset-0 z-[9999] overflow-y-auto modal-overlay">
          <div className="flex items-end justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
            <div className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity" onClick={() => !deleting && setShowDeleteModal(false)}></div>
            <span className="hidden sm:inline-block sm:align-middle sm:h-screen">&#8203;</span>
            <div className="inline-block align-bottom bg-white rounded-lg px-4 pt-5 pb-4 text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full sm:p-6 modal-content">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center">
                  <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-red-100">
                    <Trash2 className="h-6 w-6 text-red-600" />
                  </div>
                  <div className="ml-4">
                    <h3 className="text-lg leading-6 font-medium text-gray-900">
                      Eliminar Plantilla
                    </h3>
                    <p className="text-sm text-gray-500">
                      {selectedTemplate.title}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => !deleting && setShowDeleteModal(false)}
                  className="text-gray-400 hover:text-gray-600"
                  disabled={deleting}
                >
                  <X size={24} />
                </button>
              </div>

              <div className="space-y-4">
                <div className="bg-yellow-50 border border-yellow-200 rounded-md p-4">
                  <div className="flex">
                    <div className="ml-3">
                      <h3 className="text-sm font-medium text-yellow-800">
                        Advertencia
                      </h3>
                      <p className="text-sm text-yellow-700 mt-1">
                        Esta acción no se puede deshacer. Se eliminará la plantilla y todas sus respuestas asociadas.
                      </p>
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
                  />
                </div>

                {error && (
                  <div className="text-sm text-red-600 bg-red-50 p-2 rounded">
                    {error}
                  </div>
                )}
              </div>

              <div className="flex justify-end space-x-3 mt-6">
                <button
                  type="button"
                  onClick={() => setShowDeleteModal(false)}
                  disabled={deleting}
                  className="btn-secondary"
                >
                  Cancelar
                </button>
                <button
                  onClick={confirmDeleteTemplate}
                  disabled={deleting || !deletePassword.trim()}
                  className="bg-red-600 text-white px-4 py-2 rounded-md hover:bg-red-700 disabled:opacity-50 flex items-center"
                >
                  <Trash2 size={16} className="mr-2" />
                  {deleting ? 'Eliminando...' : 'Eliminar Plantilla'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}