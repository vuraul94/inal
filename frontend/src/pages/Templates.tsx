import { useState, useEffect } from 'react'
import {
  Layout,
  Plus,
  Search,
  Eye,
  Edit,
  Trash2,
  FileText,
  Calendar,
  User,
  X,
  Save,
  AlertCircle,
  CheckCircle,
  Clock,
  Filter,
  Download,
  Upload,
  Hash,
  Mail,
  Phone,
  Globe,
  List,
  CheckSquare,
  Settings,
  GripVertical,
  Copy,
  ChevronDown
} from 'lucide-react'
import { templatesApi, templateResponsesApi, supervisorsApi, sedesApi } from '../services/api'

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

interface TemplateResponse {
  id: string
  templateId: string
  templateTitle: string
  responses: Record<string, any>
  status: 'draft' | 'submitted' | 'reviewed'
  createdAt: string
  updatedAt: string
}

export default function Templates() {
  const [templates, setTemplates] = useState<Template[]>([])
  const [responses, setResponses] = useState<TemplateResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | 'available' | 'completed'>('all')
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showViewModal, setShowViewModal] = useState(false)
  const [showResponseModal, setShowResponseModal] = useState(false)
  const [showCreateTemplateModal, setShowCreateTemplateModal] = useState(false)
  const [showTemplateFormBuilder, setShowTemplateFormBuilder] = useState(false)
  const [showDeleteTemplateModal, setShowDeleteTemplateModal] = useState(false)
  const [showQuickEditModal, setShowQuickEditModal] = useState(false)
  const [selectedTemplate, setSelectedTemplate] = useState<Template | null>(null)
  const [selectedResponse, setSelectedResponse] = useState<TemplateResponse | null>(null)
  const [deletePassword, setDeletePassword] = useState('')
  const [deleting, setDeleting] = useState(false)
  const [quickEditData, setQuickEditData] = useState({
    title: '',
    description: '',
    supervisorAccess: [] as string[]
  })
  const [updatingQuick, setUpdatingQuick] = useState(false)
  const [quickEditSupervisorSearchTerm, setQuickEditSupervisorSearchTerm] = useState('')
  const [showQuickEditSupervisorDropdown, setShowQuickEditSupervisorDropdown] = useState(false)
  const [quickEditSelectedSedeFilter, setQuickEditSelectedSedeFilter] = useState<string>('')

  const [formData, setFormData] = useState<Record<string, any>>({})
  const [submitting, setSubmitting] = useState(false)
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({})

  // Template creation states
  const [createTemplateData, setCreateTemplateData] = useState({
    title: '',
    description: '',
    fields: [] as TemplateField[],
    operatorAccess: false,
    supervisorAccess: [] as string[]
  })
  const [creatingTemplate, setCreatingTemplate] = useState(false)
  const [expandedFieldConfig, setExpandedFieldConfig] = useState<string | null>(null)
  const [supervisors, setSupervisors] = useState<any[]>([])
  const [sedes, setSedes] = useState<any[]>([])
  const [selectedSedeFilter, setSelectedSedeFilter] = useState<string>('')
  const [supervisorSearchTerm, setSupervisorSearchTerm] = useState('')
  const [showSupervisorDropdown, setShowSupervisorDropdown] = useState(false)
  const [editingSupervisors, setEditingSupervisors] = useState(false)
  const [detailSupervisorSearchTerm, setDetailSupervisorSearchTerm] = useState('')
  const [showDetailSupervisorDropdown, setShowDetailSupervisorDropdown] = useState(false)
  const [detailSelectedSedeFilter, setDetailSelectedSedeFilter] = useState<string>('')
  const [updatingSupervisors, setUpdatingSupervisors] = useState(false)

  // Load data on component mount
  useEffect(() => {
    loadData()
  }, [])

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (showSupervisorDropdown && !(event.target as Element).closest('.supervisor-dropdown')) {
        setShowSupervisorDropdown(false)
      }
      if (showDetailSupervisorDropdown && !(event.target as Element).closest('.detail-supervisor-dropdown')) {
        setShowDetailSupervisorDropdown(false)
      }
      if (showQuickEditSupervisorDropdown && !(event.target as Element).closest('.quick-edit-supervisor-dropdown')) {
        setShowQuickEditSupervisorDropdown(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [showSupervisorDropdown, showDetailSupervisorDropdown, showQuickEditSupervisorDropdown])

  const loadData = async () => {
    try {
      setLoading(true)
      const [templatesResponse, responsesResponse, supervisorsResponse, sedesResponse] = await Promise.all([
        templatesApi.getTemplates(),
        templateResponsesApi.getResponses(),
        supervisorsApi.getSupervisors(),
        sedesApi.getSedes()
      ])

      setTemplates(templatesResponse.templates)
      setResponses(responsesResponse.responses || [])
      setSupervisors(supervisorsResponse.supervisors || [])
      setSedes(sedesResponse.sedes || [])
    } catch (err: any) {
      setError('Error al cargar datos: ' + (err.response?.data?.error || err.message))
    } finally {
      setLoading(false)
    }
  }

  const handleCreateResponse = (template: Template) => {
    setSelectedTemplate(template)
    setFormData({})
    setValidationErrors({})
    setShowCreateModal(true)
  }

  const handleViewTemplate = (template: Template) => {
    setSelectedTemplate(template)
    setEditingSupervisors(false)
    setDetailSupervisorSearchTerm('')
    setShowDetailSupervisorDropdown(false)
    setDetailSelectedSedeFilter('')
    setShowViewModal(true)
  }

  const handleViewResponse = (response: TemplateResponse) => {
    setSelectedResponse(response)
    setShowResponseModal(true)
  }

  const handleEditResponse = async (response: TemplateResponse) => {
    try {
      // Find the template for this response
      const template = templates.find(t => t.id === response.templateId)
      if (!template) {
        setError('No se pudo encontrar la plantilla asociada')
        return
      }

      setSelectedTemplate(template)
      setFormData(response.responses)
      setValidationErrors({})
      setShowCreateModal(true)
    } catch (err: any) {
      setError('Error al cargar la respuesta: ' + (err.response?.data?.error || err.message))
    }
  }

  const handleDeleteResponse = async (response: TemplateResponse) => {
    if (!confirm('¿Está seguro de que desea eliminar este registro?')) return

    try {
      const password = prompt('Ingrese su contraseña para confirmar:')
      if (!password) return

      await templateResponsesApi.deleteResponse(response.id, password)
      await loadData()
    } catch (err: any) {
      setError('Error al eliminar respuesta: ' + (err.response?.data?.error || err.message))
    }
  }

  // Template Creation Functions
  const handleCreateTemplate = async () => {
    if (!createTemplateData.title.trim()) {
      setError('El título es requerido')
      return
    }

    if (createTemplateData.fields.length === 0) {
      setError('Debe agregar al menos un campo al formulario')
      return
    }

    try {
      setCreatingTemplate(true)
      setError('')

      if (selectedTemplate) {
        // Update existing template
        await templatesApi.updateTemplate(selectedTemplate.id, {
          title: createTemplateData.title.trim(),
          description: createTemplateData.description,
          fields: createTemplateData.fields,
          operatorAccess: createTemplateData.operatorAccess,
          supervisorAccess: createTemplateData.supervisorAccess
        })
      } else {
        // Create new template
        await templatesApi.createTemplate({
          title: createTemplateData.title.trim(),
          description: createTemplateData.description,
          fields: createTemplateData.fields,
          operatorAccess: createTemplateData.operatorAccess,
          supervisorAccess: createTemplateData.supervisorAccess
        })
      }

      // Reload data and close modal
      await loadData()
      setShowCreateTemplateModal(false)
      setShowTemplateFormBuilder(false)
      setSelectedTemplate(null)
      setCreateTemplateData({
        title: '',
        description: '',
        fields: [],
        operatorAccess: false,
        supervisorAccess: []
      })
      setSupervisorSearchTerm('')
      setShowSupervisorDropdown(false)
      setSelectedSedeFilter('')
    } catch (err: any) {
      setError(err.response?.data?.error || (selectedTemplate ? 'Error al actualizar plantilla' : 'Error al crear plantilla'))
    } finally {
      setCreatingTemplate(false)
    }
  }

  const addTemplateField = (type: TemplateField['type']) => {
    const newField: TemplateField = {
      id: `field_${Date.now()}`,
      label: getFieldLabel(type),
      type,
      required: false,
      placeholder: getFieldPlaceholder(type),
      options: type === 'select' || type === 'radio' ? ['Opción 1', 'Opción 2'] : undefined
    }

    setCreateTemplateData(prev => ({
      ...prev,
      fields: [...prev.fields, newField]
    }))
  }

  const updateTemplateField = (fieldId: string, updates: Partial<TemplateField>) => {
    setCreateTemplateData(prev => ({
      ...prev,
      fields: prev.fields.map(field =>
        field.id === fieldId ? { ...field, ...updates } : field
      )
    }))
  }

  const removeTemplateField = (fieldId: string) => {
    setCreateTemplateData(prev => ({
      ...prev,
      fields: prev.fields.filter(field => field.id !== fieldId)
    }))
  }

  const moveTemplateField = (fieldId: string, direction: 'up' | 'down') => {
    setCreateTemplateData(prev => {
      const fields = [...prev.fields]
      const index = fields.findIndex(f => f.id === fieldId)

      if (direction === 'up' && index > 0) {
        [fields[index], fields[index - 1]] = [fields[index - 1], fields[index]]
      } else if (direction === 'down' && index < fields.length - 1) {
        [fields[index], fields[index + 1]] = [fields[index + 1], fields[index]]
      }

      return { ...prev, fields }
    })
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
      text: FileText,
      number: Hash,
      email: Mail,
      tel: Phone,
      url: Globe,
      textarea: FileText,
      select: List,
      checkbox: CheckSquare,
      radio: CheckSquare,
      date: Calendar,
      file: Upload
    }
    return icons[type]
  }

  // Supervisor management functions
  const handleAddSupervisor = (supervisorId: string) => {
    if (!createTemplateData.supervisorAccess.includes(supervisorId)) {
      setCreateTemplateData(prev => ({
        ...prev,
        supervisorAccess: [...prev.supervisorAccess, supervisorId]
      }))
    }
    setSupervisorSearchTerm('')
    setShowSupervisorDropdown(false)
  }

  const handleRemoveSupervisor = (supervisorId: string) => {
    setCreateTemplateData(prev => ({
      ...prev,
      supervisorAccess: prev.supervisorAccess.filter(id => id !== supervisorId)
    }))
  }

  const getSelectedSupervisors = () => {
    return supervisors.filter(supervisor =>
      createTemplateData.supervisorAccess.includes(supervisor.id)
    )
  }

  const getFilteredSupervisors = () => {
    return supervisors.filter(supervisor => {
      // Exclude already selected supervisors
      if (createTemplateData.supervisorAccess.includes(supervisor.id)) return false

      // Search term filter
      const matchesSearch = supervisor.name.toLowerCase().includes(supervisorSearchTerm.toLowerCase()) ||
                           supervisor.email.toLowerCase().includes(supervisorSearchTerm.toLowerCase())

      // Sede filter
      const matchesSede = !selectedSedeFilter ||
                         (supervisor.assignedSede && supervisor.assignedSede.id === selectedSedeFilter)

      return matchesSearch && matchesSede
    })
  }

  // Detail modal supervisor management
  const handleDetailAddSupervisor = async (supervisorId: string) => {
    if (!selectedTemplate) return

    const currentSupervisorIds = selectedTemplate.supervisorAccess.map(s => s.id)
    if (currentSupervisorIds.includes(supervisorId)) return

    try {
      setUpdatingSupervisors(true)
      setError('')

      const newSupervisorIds = [...currentSupervisorIds, supervisorId]
      await templatesApi.updateTemplate(selectedTemplate.id, {
        supervisorAccess: newSupervisorIds
      })

      // Update local state
      const updatedTemplate = {
        ...selectedTemplate,
        supervisorAccess: [
          ...selectedTemplate.supervisorAccess,
          supervisors.find(s => s.id === supervisorId) || { id: supervisorId, name: 'Supervisor' }
        ]
      }
      setSelectedTemplate(updatedTemplate)

      // Update templates list
      setTemplates(prev => prev.map(t =>
        t.id === selectedTemplate.id ? updatedTemplate : t
      ))

      setDetailSupervisorSearchTerm('')
      setShowDetailSupervisorDropdown(false)
    } catch (err: any) {
      setError(err.response?.data?.error || 'Error al asignar supervisor')
    } finally {
      setUpdatingSupervisors(false)
    }
  }

  const handleDetailRemoveSupervisor = async (supervisorId: string) => {
    if (!selectedTemplate) return

    try {
      setUpdatingSupervisors(true)
      setError('')

      const newSupervisorIds = selectedTemplate.supervisorAccess
        .filter(s => s.id !== supervisorId)
        .map(s => s.id)

      await templatesApi.updateTemplate(selectedTemplate.id, {
        supervisorAccess: newSupervisorIds
      })

      // Update local state
      const updatedTemplate = {
        ...selectedTemplate,
        supervisorAccess: selectedTemplate.supervisorAccess.filter(s => s.id !== supervisorId)
      }
      setSelectedTemplate(updatedTemplate)

      // Update templates list
      setTemplates(prev => prev.map(t =>
        t.id === selectedTemplate.id ? updatedTemplate : t
      ))
    } catch (err: any) {
      setError(err.response?.data?.error || 'Error al remover supervisor')
    } finally {
      setUpdatingSupervisors(false)
    }
  }

  const getDetailFilteredSupervisors = () => {
    if (!selectedTemplate) return []
    const assignedIds = selectedTemplate.supervisorAccess.map(s => s.id)
    return supervisors.filter(supervisor => {
      // Exclude already assigned supervisors
      if (assignedIds.includes(supervisor.id)) return false

      // Search term filter
      const matchesSearch = supervisor.name.toLowerCase().includes(detailSupervisorSearchTerm.toLowerCase()) ||
                           supervisor.email.toLowerCase().includes(detailSupervisorSearchTerm.toLowerCase())

      // Sede filter
      const matchesSede = !detailSelectedSedeFilter ||
                         (supervisor.assignedSede && supervisor.assignedSede.id === detailSelectedSedeFilter)

      return matchesSearch && matchesSede
    })
  }

  const handleEditTemplate = async (template: Template) => {
    try {
      const response = await templatesApi.getTemplateById(template.id)
      const templateData = response.template
      setCreateTemplateData({
        title: templateData.title,
        description: templateData.description || '',
        fields: templateData.fields,
        operatorAccess: templateData.operatorAccess,
        supervisorAccess: templateData.supervisorAccess.map(s => s.id)
      })
      setSelectedTemplate(templateData)
      setShowCreateTemplateModal(true)
      setShowTemplateFormBuilder(true)
    } catch (err: any) {
      setError('Error al cargar plantilla: ' + (err.response?.data?.error || err.message))
    }
  }

  const handleDuplicateTemplate = async (template: Template) => {
    try {
      setError('')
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
      await loadData()
    } catch (err: any) {
      setError('Error al duplicar plantilla: ' + (err.response?.data?.error || err.message))
    }
  }

  const handleDeleteTemplate = async (template: Template) => {
    setSelectedTemplate(template)
    setShowDeleteTemplateModal(true)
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
      setShowDeleteTemplateModal(false)
      setSelectedTemplate(null)
      setDeletePassword('')
    } catch (err: any) {
      setError(err.response?.data?.error || 'Error al eliminar plantilla')
    } finally {
      setDeleting(false)
    }
  }

  const handleQuickEdit = (template: Template) => {
    setSelectedTemplate(template)
    setQuickEditData({
      title: template.title,
      description: template.description || '',
      supervisorAccess: template.supervisorAccess.map(s => s.id)
    })
    setQuickEditSupervisorSearchTerm('')
    setShowQuickEditSupervisorDropdown(false)
    setQuickEditSelectedSedeFilter('')
    setShowQuickEditModal(true)
  }

  const handleQuickUpdate = async () => {
    if (!selectedTemplate) return

    if (!quickEditData.title.trim()) {
      setError('El título es requerido')
      return
    }

    try {
      setUpdatingQuick(true)
      setError('')

      await templatesApi.updateTemplate(selectedTemplate.id, {
        title: quickEditData.title.trim(),
        description: quickEditData.description,
        supervisorAccess: quickEditData.supervisorAccess
      })

      // Reload data and close modal
      await loadData()
      setShowQuickEditModal(false)
      setSelectedTemplate(null)
      setQuickEditSupervisorSearchTerm('')
      setShowQuickEditSupervisorDropdown(false)
      setQuickEditSelectedSedeFilter('')
    } catch (err: any) {
      setError(err.response?.data?.error || 'Error al actualizar plantilla')
    } finally {
      setUpdatingQuick(false)
    }
  }

  // Quick edit supervisor management
  const handleQuickEditAddSupervisor = (supervisorId: string) => {
    if (!quickEditData.supervisorAccess.includes(supervisorId)) {
      setQuickEditData(prev => ({
        ...prev,
        supervisorAccess: [...prev.supervisorAccess, supervisorId]
      }))
    }
    setQuickEditSupervisorSearchTerm('')
    setShowQuickEditSupervisorDropdown(false)
  }

  const handleQuickEditRemoveSupervisor = (supervisorId: string) => {
    setQuickEditData(prev => ({
      ...prev,
      supervisorAccess: prev.supervisorAccess.filter(id => id !== supervisorId)
    }))
  }

  const getQuickEditSelectedSupervisors = () => {
    return supervisors.filter(supervisor =>
      quickEditData.supervisorAccess.includes(supervisor.id)
    )
  }

  const getQuickEditFilteredSupervisors = () => {
    return supervisors.filter(supervisor => {
      // Exclude already selected supervisors
      if (quickEditData.supervisorAccess.includes(supervisor.id)) return false

      // Search term filter
      const matchesSearch = supervisor.name.toLowerCase().includes(quickEditSupervisorSearchTerm.toLowerCase()) ||
                           supervisor.email.toLowerCase().includes(quickEditSupervisorSearchTerm.toLowerCase())

      // Sede filter
      const matchesSede = !quickEditSelectedSedeFilter ||
                         (supervisor.assignedSede && supervisor.assignedSede.id === quickEditSelectedSedeFilter)

      return matchesSearch && matchesSede
    })
  }

  const validateField = (field: TemplateField, value: any): string | null => {
    if (field.required && (!value || (typeof value === 'string' && !value.trim()))) {
      return `${field.label} es requerido`
    }

    if (!value && !field.required) return null

    const validation = field.validation
    if (!validation) return null

    if (field.type === 'text' || field.type === 'textarea') {
      const length = value?.toString().length || 0
      if (validation.minLength && length < validation.minLength) {
        return validation.customMessage || `${field.label} debe tener al menos ${validation.minLength} caracteres`
      }
      if (validation.maxLength && length > validation.maxLength) {
        return validation.customMessage || `${field.label} no puede tener más de ${validation.maxLength} caracteres`
      }
    }

    if (field.type === 'number') {
      const numValue = parseFloat(value)
      if (validation.min !== undefined && numValue < validation.min) {
        return validation.customMessage || `${field.label} debe ser mayor o igual a ${validation.min}`
      }
      if (validation.max !== undefined && numValue > validation.max) {
        return validation.customMessage || `${field.label} debe ser menor o igual a ${validation.max}`
      }
    }

    if (validation.pattern) {
      const regex = new RegExp(validation.pattern)
      if (!regex.test(value?.toString() || '')) {
        return validation.customMessage || `${field.label} no cumple con el formato requerido`
      }
    }

    return null
  }

  const validateForm = (): boolean => {
    if (!selectedTemplate) return false

    const errors: Record<string, string> = {}

    for (const field of selectedTemplate.fields) {
      const error = validateField(field, formData[field.id])
      if (error) {
        errors[field.id] = error
      }
    }

    setValidationErrors(errors)
    return Object.keys(errors).length === 0
  }

  const handleSubmitResponse = async () => {
    if (!selectedTemplate || !validateForm()) return

    try {
      setSubmitting(true)
      setError('')

      await templateResponsesApi.createResponse({
        templateId: selectedTemplate.id,
        responses: formData,
        status: 'submitted'
      })

      // Reload data and close modal
      await loadData()
      setShowCreateModal(false)
      setSelectedTemplate(null)
      setFormData({})
    } catch (err: any) {
      setError(err.response?.data?.error || 'Error al guardar respuesta')
    } finally {
      setSubmitting(false)
    }
  }

  const renderFormField = (field: TemplateField) => {
    const value = formData[field.id] || ''
    const error = validationErrors[field.id]

    const updateValue = (newValue: any) => {
      setFormData(prev => ({ ...prev, [field.id]: newValue }))
      // Clear validation error when user starts typing
      if (error) {
        setValidationErrors(prev => {
          const newErrors = { ...prev }
          delete newErrors[field.id]
          return newErrors
        })
      }
    }

    const commonProps = {
      id: field.id,
      required: field.required,
      className: `form-input w-full ${error ? 'border-red-300 focus:border-red-500 focus:ring-red-500' : ''}`
    }

    return (
      <div key={field.id} className="space-y-1">
        <label htmlFor={field.id} className="block text-sm font-medium text-gray-700">
          {field.label}
          {field.required && <span className="text-red-500 ml-1">*</span>}
        </label>

        {field.helpText && (
          <p className="text-xs text-gray-500">{field.helpText}</p>
        )}

        {field.type === 'text' && (
          <input
            {...commonProps}
            type="text"
            value={value}
            onChange={(e) => updateValue(e.target.value)}
            placeholder={field.placeholder}
          />
        )}

        {field.type === 'textarea' && (
          <textarea
            {...commonProps}
            value={value}
            onChange={(e) => updateValue(e.target.value)}
            placeholder={field.placeholder}
            rows={3}
          />
        )}

        {field.type === 'number' && (
          <input
            {...commonProps}
            type="number"
            value={value}
            onChange={(e) => updateValue(e.target.value)}
            placeholder={field.placeholder}
            min={field.validation?.min}
            max={field.validation?.max}
          />
        )}

        {field.type === 'email' && (
          <input
            {...commonProps}
            type="email"
            value={value}
            onChange={(e) => updateValue(e.target.value)}
            placeholder={field.placeholder}
          />
        )}

        {field.type === 'tel' && (
          <input
            {...commonProps}
            type="tel"
            value={value}
            onChange={(e) => updateValue(e.target.value)}
            placeholder={field.placeholder}
          />
        )}

        {field.type === 'url' && (
          <input
            {...commonProps}
            type="url"
            value={value}
            onChange={(e) => updateValue(e.target.value)}
            placeholder={field.placeholder}
          />
        )}

        {field.type === 'date' && (
          <input
            {...commonProps}
            type="date"
            value={value}
            onChange={(e) => updateValue(e.target.value)}
          />
        )}

        {field.type === 'select' && (
          <select
            {...commonProps}
            value={value}
            onChange={(e) => updateValue(e.target.value)}
          >
            <option value="">{field.placeholder || 'Seleccione una opción'}</option>
            {field.options?.map((option, index) => (
              <option key={index} value={option}>{option}</option>
            ))}
          </select>
        )}

        {field.type === 'radio' && (
          <div className="space-y-2">
            {field.options?.map((option, index) => (
              <label key={index} className="flex items-center">
                <input
                  type="radio"
                  name={field.id}
                  value={option}
                  checked={value === option}
                  onChange={(e) => updateValue(e.target.value)}
                  className="mr-2"
                />
                <span className="text-sm">{option}</span>
              </label>
            ))}
          </div>
        )}

        {field.type === 'checkbox' && (
          <label className="flex items-center">
            <input
              type="checkbox"
              checked={!!value}
              onChange={(e) => updateValue(e.target.checked)}
              className="mr-2"
            />
            <span className="text-sm">{field.placeholder || field.label}</span>
          </label>
        )}

        {field.type === 'file' && (
          <input
            {...commonProps}
            type="file"
            onChange={(e) => updateValue(e.target.files?.[0] || null)}
          />
        )}

        {error && (
          <p className="text-sm text-red-600 flex items-center">
            <AlertCircle size={14} className="mr-1" />
            {error}
          </p>
        )}
      </div>
    )
  }

  const filteredTemplates = templates.filter(template => {
    const matchesSearch = template.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         template.description.toLowerCase().includes(searchTerm.toLowerCase())

    if (statusFilter === 'all') return matchesSearch
    if (statusFilter === 'available') return matchesSearch && template.operatorAccess
    if (statusFilter === 'completed') {
      // TODO: Check if user has completed this template
      return matchesSearch
    }

    return matchesSearch
  })

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('es-CR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Plantillas de Registro</h1>
          <p className="text-gray-600">Complete formularios dinámicos para registrar información</p>
        </div>
        <button
          onClick={() => {
            setShowCreateTemplateModal(true)
            setSelectedSedeFilter('')
            setSupervisorSearchTerm('')
            setShowSupervisorDropdown(false)
          }}
          className="btn-primary flex items-center"
        >
          <Plus size={16} className="mr-2" />
          Nueva Plantilla
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="card p-4">
          <div className="flex items-center">
            <div className="p-2 bg-blue-100 rounded-lg">
              <Layout className="text-blue-600" size={20} />
            </div>
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-600">Plantillas Disponibles</p>
              <p className="text-2xl font-bold text-gray-900">{templates.filter(t => t.operatorAccess).length}</p>
            </div>
          </div>
        </div>

        <div className="card p-4">
          <div className="flex items-center">
            <div className="p-2 bg-green-100 rounded-lg">
              <CheckCircle className="text-green-600" size={20} />
            </div>
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-600">Completadas</p>
              <p className="text-2xl font-bold text-gray-900">{responses.filter(r => r.status === 'submitted').length}</p>
            </div>
          </div>
        </div>

        <div className="card p-4">
          <div className="flex items-center">
            <div className="p-2 bg-yellow-100 rounded-lg">
              <Clock className="text-yellow-600" size={20} />
            </div>
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-600">Borradores</p>
              <p className="text-2xl font-bold text-gray-900">{responses.filter(r => r.status === 'draft').length}</p>
            </div>
          </div>
        </div>

        <div className="card p-4">
          <div className="flex items-center">
            <div className="p-2 bg-purple-100 rounded-lg">
              <FileText className="text-purple-600" size={20} />
            </div>
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-600">Total Registros</p>
              <p className="text-2xl font-bold text-gray-900">{responses.length}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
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
          <div className="flex items-center space-x-2">
            <Filter size={16} className="text-gray-500" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
              className="form-input"
            >
              <option value="all">Todas</option>
              <option value="available">Disponibles</option>
              <option value="completed">Completadas</option>
            </select>
          </div>
        </div>
      </div>

      {/* Error Alert */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-md p-4">
          <div className="text-sm text-red-600">{error}</div>
        </div>
      )}

      {/* My Responses Section */}
      {responses.length > 0 && (
        <div className="card p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900">Mis Registros</h2>
            <span className="text-sm text-gray-500">{responses.length} registros</span>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Plantilla
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Estado
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Fecha
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Acciones
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {responses.slice(0, 5).map((response) => (
                  <tr key={response.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900">{response.templateTitle}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                        response.status === 'submitted'
                          ? 'bg-green-100 text-green-800'
                          : response.status === 'draft'
                          ? 'bg-yellow-100 text-yellow-800'
                          : 'bg-blue-100 text-blue-800'
                      }`}>
                        {response.status === 'submitted' ? 'Enviado' : response.status === 'draft' ? 'Borrador' : 'Revisado'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {formatDate(response.updatedAt)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => handleViewResponse(response)}
                          className="text-blue-600 hover:text-blue-900"
                          title="Ver respuesta"
                        >
                          <Eye size={16} />
                        </button>
                        {response.status === 'draft' && (
                          <button
                            onClick={() => handleEditResponse(response)}
                            className="text-gray-600 hover:text-gray-900"
                            title="Editar borrador"
                          >
                            <Edit size={16} />
                          </button>
                        )}
                        <button
                          onClick={() => handleDeleteResponse(response)}
                          className="text-red-600 hover:text-red-900"
                          title="Eliminar respuesta"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {responses.length > 5 && (
            <div className="mt-4 text-center">
              <button className="text-blue-600 hover:text-blue-800 text-sm font-medium">
                Ver todos los registros ({responses.length})
              </button>
            </div>
          )}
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
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold text-gray-900 mb-1">{template.title}</h3>
                  <button
                    onClick={() => handleQuickEdit(template)}
                    className="text-gray-400 hover:text-blue-600 p-1 rounded"
                    title="Editar título y descripción"
                  >
                    <Edit size={14} />
                  </button>
                </div>
                <p className="text-sm text-gray-600 line-clamp-2">{template.description || 'Sin descripción'}</p>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-500">{template.fields.length} campos</span>
                <span className="text-gray-500">{template.responseCount} registros</span>
              </div>

              <div className="flex items-center space-x-2">
                <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                  template.operatorAccess
                    ? 'bg-green-100 text-green-800'
                    : 'bg-yellow-100 text-yellow-800'
                }`}>
                  {template.operatorAccess ? 'Disponible' : 'Solo Supervisores'}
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

              <div className="space-y-2 pt-2">
                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => handleViewTemplate(template)}
                    className="flex-1 btn-secondary text-sm py-2"
                  >
                    <Eye size={14} className="mr-1" />
                    Ver Detalles
                  </button>
                  {template.operatorAccess && (
                    <button
                      onClick={() => handleCreateResponse(template)}
                      className="flex-1 btn-primary text-sm py-2"
                    >
                      <Plus size={14} className="mr-1" />
                      Completar
                    </button>
                  )}
                </div>

                {/* Template Management Actions */}
                <div className="flex items-center justify-center space-x-1 pt-1 border-t border-gray-100">
                  <button
                    onClick={() => handleEditTemplate(template)}
                    className="text-gray-400 hover:text-blue-600 p-2 rounded"
                    title="Editar plantilla"
                  >
                    <Edit size={16} />
                  </button>
                  <button
                    onClick={() => handleDuplicateTemplate(template)}
                    className="text-gray-400 hover:text-green-600 p-2 rounded"
                    title="Duplicar plantilla"
                  >
                    <Copy size={16} />
                  </button>
                  <button
                    onClick={() => handleDeleteTemplate(template)}
                    className="text-gray-400 hover:text-red-600 p-2 rounded"
                    title="Eliminar plantilla"
                  >
                    <Trash2 size={16} />
                  </button>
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
            {templates.length === 0 ? 'No hay plantillas disponibles' : 'No se encontraron plantillas'}
          </h3>
          <p className="mt-1 text-sm text-gray-500">
            {templates.length === 0
              ? 'Las plantillas serán creadas por los gestores.'
              : 'Intente ajustar los filtros de búsqueda.'
            }
          </p>
        </div>
      )}

      {/* Create Response Modal */}
      {showCreateModal && selectedTemplate && (
        <div className="fixed inset-0 z-[9999] overflow-y-auto modal-overlay">
          <div className="flex items-end justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
            <div className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity" onClick={() => !submitting && setShowCreateModal(false)}></div>
            <span className="hidden sm:inline-block sm:align-middle sm:h-screen">&#8203;</span>
            <div className="inline-block align-bottom bg-white rounded-lg px-4 pt-5 pb-4 text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-2xl sm:w-full sm:p-6 modal-content">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg leading-6 font-medium text-gray-900">
                  Completar: {selectedTemplate.title}
                </h3>
                <button
                  onClick={() => !submitting && setShowCreateModal(false)}
                  className="text-gray-400 hover:text-gray-600"
                  disabled={submitting}
                >
                  <X size={24} />
                </button>
              </div>

              {selectedTemplate.description && (
                <div className="mb-6 p-4 bg-blue-50 rounded-lg">
                  <p className="text-sm text-blue-800">{selectedTemplate.description}</p>
                </div>
              )}

              <form onSubmit={(e) => { e.preventDefault(); handleSubmitResponse(); }} className="space-y-6">
                <div className="max-h-96 overflow-y-auto space-y-4">
                  {selectedTemplate.fields.map(renderFormField)}
                </div>

                {error && (
                  <div className="text-sm text-red-600 bg-red-50 p-2 rounded">
                    {error}
                  </div>
                )}

                <div className="flex justify-end space-x-3 pt-4 border-t">
                  <button
                    type="button"
                    onClick={() => setShowCreateModal(false)}
                    disabled={submitting}
                    className="btn-secondary"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="btn-primary flex items-center"
                  >
                    <Save size={16} className="mr-2" />
                    {submitting ? 'Guardando...' : 'Guardar Registro'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* View Template Modal */}
      {showViewModal && selectedTemplate && (
        <div className="fixed inset-0 z-[9999] overflow-y-auto modal-overlay">
          <div className="flex items-end justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
            <div className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity" onClick={() => {
              setShowViewModal(false)
              setEditingSupervisors(false)
              setDetailSupervisorSearchTerm('')
              setShowDetailSupervisorDropdown(false)
            }}></div>
            <span className="hidden sm:inline-block sm:align-middle sm:h-screen">&#8203;</span>
            <div className="inline-block align-bottom bg-white rounded-lg px-4 pt-5 pb-4 text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-4xl sm:w-full sm:p-6 modal-content">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg leading-6 font-medium text-gray-900">{selectedTemplate.title}</h3>
                <button
                  onClick={() => {
                    setShowViewModal(false)
                    setEditingSupervisors(false)
                    setDetailSupervisorSearchTerm('')
                    setShowDetailSupervisorDropdown(false)
                  }}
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
                    <span className="text-sm font-medium text-gray-700">Acceso:</span>
                    <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                      selectedTemplate.operatorAccess
                        ? 'bg-green-100 text-green-800'
                        : 'bg-yellow-100 text-yellow-800'
                    }`}>
                      {selectedTemplate.operatorAccess ? 'Disponible para completar' : 'Solo supervisores'}
                    </span>
                  </div>
                  <div>
                    <span className="text-sm font-medium text-gray-700">Total registros:</span>
                    <p className="text-sm text-gray-900">{selectedTemplate.responseCount}</p>
                  </div>
                </div>

                {/* Supervisors Assignment */}
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <label className="block text-sm font-medium text-gray-700">Supervisores Asignados:</label>
                    <button
                      onClick={() => setEditingSupervisors(!editingSupervisors)}
                      className={`text-sm px-3 py-1 rounded transition-colors ${
                        editingSupervisors
                          ? 'bg-blue-100 text-blue-700 hover:bg-blue-200'
                          : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                      }`}
                      disabled={updatingSupervisors}
                    >
                      {editingSupervisors ? 'Terminar Edición' : 'Editar Supervisores'}
                    </button>
                  </div>

                  <div className="border border-gray-200 rounded-lg p-4">
                    {/* Current Supervisors */}
                    {selectedTemplate.supervisorAccess.length > 0 ? (
                      <div className="mb-3">
                        <div className="flex flex-wrap gap-2">
                          {selectedTemplate.supervisorAccess.map(supervisor => (
                            <span
                              key={supervisor.id}
                              className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-blue-100 text-blue-800"
                            >
                              {supervisor.name}
                              {editingSupervisors && (
                                <button
                                  type="button"
                                  onClick={() => handleDetailRemoveSupervisor(supervisor.id)}
                                  disabled={updatingSupervisors}
                                  className="ml-2 text-blue-600 hover:text-blue-800 disabled:opacity-50"
                                  title="Remover supervisor"
                                >
                                  <X size={14} />
                                </button>
                              )}
                            </span>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <p className="text-sm text-gray-500 mb-3">No hay supervisores asignados</p>
                    )}

                    {/* Add Supervisor Interface */}
                    {editingSupervisors && (
                      <div className="space-y-3">
                        {/* Sede Filter */}
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Filtrar por Sede
                          </label>
                          <select
                            value={detailSelectedSedeFilter}
                            onChange={(e) => setDetailSelectedSedeFilter(e.target.value)}
                            className="form-input w-full text-sm"
                            disabled={updatingSupervisors}
                          >
                            <option value="">Todas las sedes</option>
                            {sedes.map(sede => (
                              <option key={sede.id} value={sede.id}>
                                {sede.name} ({sede.codigo})
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="relative detail-supervisor-dropdown">
                          <input
                          type="text"
                          value={detailSupervisorSearchTerm}
                          onChange={(e) => {
                            setDetailSupervisorSearchTerm(e.target.value)
                            setShowDetailSupervisorDropdown(true)
                          }}
                          onFocus={() => setShowDetailSupervisorDropdown(true)}
                          className="form-input w-full text-sm"
                          placeholder="Buscar y agregar supervisores..."
                          disabled={updatingSupervisors}
                        />

                        {showDetailSupervisorDropdown && (
                          <div className="absolute z-[9999] w-full mt-1 bg-white border border-gray-200 rounded-md shadow-lg max-h-48 overflow-y-auto">
                            {getDetailFilteredSupervisors().length > 0 ? (
                              getDetailFilteredSupervisors().map(supervisor => (
                                <button
                                  key={supervisor.id}
                                  type="button"
                                  onClick={() => handleDetailAddSupervisor(supervisor.id)}
                                  disabled={updatingSupervisors}
                                  className="w-full px-4 py-2 text-left hover:bg-gray-50 flex items-center disabled:opacity-50"
                                >
                                  <div className="w-8 h-8 bg-gray-500 rounded-full flex items-center justify-center text-white text-sm font-medium mr-3">
                                    {supervisor.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)}
                                  </div>
                                  <div>
                                    <p className="text-sm font-medium text-gray-900">{supervisor.name}</p>
                                    <p className="text-xs text-gray-500">{supervisor.email}</p>
                                    {supervisor.assignedSede && (
                                      <p className="text-xs text-blue-600">
                                        {supervisor.assignedSede.name} ({supervisor.assignedSede.codigo})
                                      </p>
                                    )}
                                  </div>
                                </button>
                              ))
                            ) : (
                              <div className="px-4 py-2 text-sm text-gray-500">
                                {supervisors.length === selectedTemplate?.supervisorAccess.length
                                  ? 'Todos los supervisores están seleccionados'
                                  : 'No se encontraron supervisores'
                                }
                              </div>
                            )}
                          </div>
                        )}

                        {updatingSupervisors && (
                          <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
                          </div>
                        )}
                        </div>
                      </div>
                    )}

                    {editingSupervisors && getDetailFilteredSupervisors().length === 0 && detailSupervisorSearchTerm && (
                      <p className="text-sm text-gray-500 mt-2">No se encontraron supervisores disponibles</p>
                    )}
                  </div>
                </div>

                {/* Fields preview */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Campos del formulario:</label>
                  <div className="border border-gray-200 rounded-lg p-4 space-y-3 max-h-96 overflow-y-auto">
                    {selectedTemplate.fields.map((field, index) => (
                      <div key={field.id} className="flex items-center p-2 bg-gray-50 rounded">
                        <div className="flex-1">
                          <span className="text-sm font-medium text-gray-900">{field.label}</span>
                          {field.required && <span className="text-red-500 ml-1">*</span>}
                          <div className="text-xs text-gray-500">
                            Tipo: {field.type}
                            {field.options && ` (${field.options.length} opciones)`}
                            {field.helpText && ` • ${field.helpText}`}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex justify-end pt-4">
                <button
                  onClick={() => {
                    setShowViewModal(false)
                    setEditingSupervisors(false)
                    setDetailSupervisorSearchTerm('')
                    setShowDetailSupervisorDropdown(false)
                  }}
                  className="btn-secondary"
                >
                  Cerrar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Create/Edit Template Modal */}
      {showCreateTemplateModal && (
        <div className="fixed inset-0 z-[9999] overflow-y-auto modal-overlay">
          <div className="flex items-end justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
            <div className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity" onClick={() => !creatingTemplate && setShowCreateTemplateModal(false)}></div>
            <span className="hidden sm:inline-block sm:align-middle sm:h-screen">&#8203;</span>
            <div className="inline-block align-bottom bg-white rounded-lg px-4 pt-5 pb-4 text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-6xl sm:w-full sm:p-6 modal-content">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg leading-6 font-medium text-gray-900">
                  {selectedTemplate
                    ? (showTemplateFormBuilder ? 'Editar Plantilla - Constructor de Formulario' : 'Editar Plantilla')
                    : (showTemplateFormBuilder ? 'Crear Nueva Plantilla - Constructor de Formulario' : 'Crear Nueva Plantilla')
                  }
                </h3>
                <button
                  onClick={() => {
                    if (!creatingTemplate) {
                      setShowCreateTemplateModal(false)
                      setShowTemplateFormBuilder(false)
                      setSelectedTemplate(null)
                      setCreateTemplateData({
                        title: '',
                        description: '',
                        fields: [],
                        operatorAccess: false,
                        supervisorAccess: []
                      })
                    }
                  }}
                  className="text-gray-400 hover:text-gray-600"
                  disabled={creatingTemplate}
                >
                  <X size={24} />
                </button>
              </div>

              {!showTemplateFormBuilder ? (
                /* Basic Info Form */
                <form onSubmit={(e) => {
                  e.preventDefault()
                  setShowTemplateFormBuilder(true)
                }} className="space-y-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Título de la Plantilla
                    </label>
                    <input
                      type="text"
                      value={createTemplateData.title}
                      onChange={(e) => setCreateTemplateData(prev => ({ ...prev, title: e.target.value }))}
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
                      value={createTemplateData.description}
                      onChange={(e) => setCreateTemplateData(prev => ({ ...prev, description: e.target.value }))}
                      className="form-input w-full"
                      rows={3}
                      placeholder="Formulario para inspecciones de calidad en productos..."
                    />
                  </div>

                  <div>
                    <label className="flex items-center">
                      <input
                        type="checkbox"
                        checked={createTemplateData.operatorAccess}
                        onChange={(e) => setCreateTemplateData(prev => ({ ...prev, operatorAccess: e.target.checked }))}
                        className="mr-2"
                      />
                      <span className="text-sm text-gray-700">Permitir acceso a operarios</span>
                    </label>
                  </div>

                  {/* Supervisor Assignment */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Asignar Supervisores
                    </label>

                    {/* Selected Supervisors */}
                    {getSelectedSupervisors().length > 0 && (
                      <div className="mb-3 space-y-2">
                        {getSelectedSupervisors().map(supervisor => (
                          <div key={supervisor.id} className="flex items-center justify-between p-2 bg-blue-50 rounded-lg">
                            <div className="flex items-center">
                              <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center text-white text-sm font-medium mr-3">
                                {supervisor.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)}
                              </div>
                              <div>
                                <p className="text-sm font-medium text-gray-900">{supervisor.name}</p>
                                <p className="text-xs text-gray-500">{supervisor.email}</p>
                                {supervisor.assignedSede && (
                                  <p className="text-xs text-blue-600">
                                    {supervisor.assignedSede.name} ({supervisor.assignedSede.codigo})
                                  </p>
                                )}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleRemoveSupervisor(supervisor.id)}
                              className="text-red-500 hover:text-red-700"
                            >
                              <X size={16} />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Sede Filter */}
                    <div className="mb-3">
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Filtrar por Sede
                      </label>
                      <select
                        value={selectedSedeFilter}
                        onChange={(e) => setSelectedSedeFilter(e.target.value)}
                        className="form-input w-full"
                      >
                        <option value="">Todas las sedes</option>
                        {sedes.map(sede => (
                          <option key={sede.id} value={sede.id}>
                            {sede.name} ({sede.codigo})
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Supervisor Search */}
                    <div className="relative supervisor-dropdown">
                      <div className="flex">
                        <input
                          type="text"
                          value={supervisorSearchTerm}
                          onChange={(e) => {
                            setSupervisorSearchTerm(e.target.value)
                            setShowSupervisorDropdown(true)
                          }}
                          onFocus={() => setShowSupervisorDropdown(true)}
                          className="form-input flex-1"
                          placeholder="Buscar supervisores..."
                        />
                        <button
                          type="button"
                          onClick={() => setShowSupervisorDropdown(!showSupervisorDropdown)}
                          className="ml-2 px-3 py-2 border border-gray-300 rounded-md hover:bg-gray-50"
                        >
                          <ChevronDown size={16} />
                        </button>
                      </div>

                      {showSupervisorDropdown && (
                        <div className="absolute z-[9999] w-full mt-1 bg-white border border-gray-200 rounded-md shadow-lg max-h-48 overflow-y-auto">
                          {getFilteredSupervisors().length > 0 ? (
                            getFilteredSupervisors().map(supervisor => (
                              <button
                                key={supervisor.id}
                                type="button"
                                onClick={() => handleAddSupervisor(supervisor.id)}
                                className="w-full px-4 py-2 text-left hover:bg-gray-50 flex items-center"
                              >
                                <div className="w-8 h-8 bg-gray-500 rounded-full flex items-center justify-center text-white text-sm font-medium mr-3">
                                  {supervisor.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)}
                                </div>
                                <div>
                                  <p className="text-sm font-medium text-gray-900">{supervisor.name}</p>
                                  <p className="text-xs text-gray-500">{supervisor.email}</p>
                                  {supervisor.assignedSede && (
                                    <p className="text-xs text-blue-600">
                                      {supervisor.assignedSede.name} ({supervisor.assignedSede.codigo})
                                    </p>
                                  )}
                                </div>
                              </button>
                            ))
                          ) : (
                            <div className="px-4 py-2 text-sm text-gray-500">
                              {supervisors.length === createTemplateData.supervisorAccess.length
                                ? 'Todos los supervisores están seleccionados'
                                : 'No se encontraron supervisores'
                              }
                            </div>
                          )}
                        </div>
                      )}
                    </div>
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
                        setShowCreateTemplateModal(false)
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
                      {(['text', 'textarea', 'number', 'email', 'tel', 'url', 'select', 'radio', 'checkbox', 'date', 'file'] as TemplateField['type'][]).map(type => {
                        const Icon = getFieldIcon(type)
                        return (
                          <button
                            key={type}
                            type="button"
                            onClick={() => addTemplateField(type)}
                            className="w-full flex items-center p-3 border border-gray-200 rounded-lg hover:bg-gray-50 text-left"
                            disabled={creatingTemplate}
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
                      <span className="text-sm text-gray-500">{createTemplateData.fields.length} campos</span>
                    </div>

                    <div className="border border-gray-200 rounded-lg p-4 max-h-96 overflow-y-auto">
                      {createTemplateData.fields.length === 0 ? (
                        <div className="text-center py-8 text-gray-500">
                          <Layout className="mx-auto h-8 w-8 mb-2" />
                          <p className="text-sm">Agregue campos desde el panel izquierdo</p>
                        </div>
                      ) : (
                        <div className="space-y-4">
                          {createTemplateData.fields.map((field, index) => {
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
                                      onChange={(e) => updateTemplateField(field.id, { label: e.target.value })}
                                      className="text-sm font-medium text-gray-900 bg-transparent border-none p-0 focus:ring-0"
                                      placeholder="Etiqueta del campo"
                                    />
                                  </div>
                                  <div className="flex items-center space-x-1">
                                    <button
                                      type="button"
                                      onClick={() => moveTemplateField(field.id, 'up')}
                                      disabled={index === 0}
                                      className="p-1 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded disabled:opacity-50 disabled:hover:bg-transparent disabled:hover:text-gray-400 transition-all"
                                      title="Mover hacia arriba"
                                    >
                                      ↑
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => moveTemplateField(field.id, 'down')}
                                      disabled={index === createTemplateData.fields.length - 1}
                                      className="p-1 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded disabled:opacity-50 disabled:hover:bg-transparent disabled:hover:text-gray-400 transition-all"
                                      title="Mover hacia abajo"
                                    >
                                      ↓
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => removeTemplateField(field.id)}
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
                                      onChange={(e) => updateTemplateField(field.id, { required: e.target.checked })}
                                      className="mr-1"
                                    />
                                    Campo requerido
                                  </label>

                                  {(field.type === 'text' || field.type === 'textarea' || field.type === 'email' || field.type === 'tel' || field.type === 'url') && (
                                    <input
                                      type="text"
                                      value={field.placeholder || ''}
                                      onChange={(e) => updateTemplateField(field.id, { placeholder: e.target.value })}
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
                                              updateTemplateField(field.id, { options: newOptions })
                                            }}
                                            className="flex-1 text-xs form-input"
                                            placeholder={`Opción ${optIndex + 1}`}
                                          />
                                          <button
                                            type="button"
                                            onClick={() => {
                                              const newOptions = field.options?.filter((_, i) => i !== optIndex)
                                              updateTemplateField(field.id, { options: newOptions })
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
                                          updateTemplateField(field.id, { options: newOptions })
                                        }}
                                        className="text-xs text-blue-600 hover:text-blue-800"
                                      >
                                        + Agregar opción
                                      </button>
                                    </div>
                                  )}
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
                        onClick={() => setShowTemplateFormBuilder(false)}
                        disabled={creatingTemplate}
                        className="btn-secondary"
                      >
                        Atrás
                      </button>
                      <button
                        type="button"
                        onClick={handleCreateTemplate}
                        disabled={creatingTemplate || createTemplateData.fields.length === 0}
                        className="btn-primary flex items-center"
                      >
                        <Save size={16} className="mr-2" />
                        {creatingTemplate ? 'Guardando...' : (selectedTemplate ? 'Actualizar Plantilla' : 'Crear Plantilla')}
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* View Response Modal */}
      {showResponseModal && selectedResponse && (
        <div className="fixed inset-0 z-[9999] overflow-y-auto modal-overlay">
          <div className="flex items-end justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
            <div className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity" onClick={() => setShowResponseModal(false)}></div>
            <span className="hidden sm:inline-block sm:align-middle sm:h-screen">&#8203;</span>
            <div className="inline-block align-bottom bg-white rounded-lg px-4 pt-5 pb-4 text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-4xl sm:w-full sm:p-6 modal-content">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-lg leading-6 font-medium text-gray-900">{selectedResponse.templateTitle}</h3>
                  <p className="text-sm text-gray-500">
                    Registro creado el {formatDate(selectedResponse.createdAt)}
                  </p>
                </div>
                <button
                  onClick={() => setShowResponseModal(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <X size={24} />
                </button>
              </div>

              <div className="space-y-6">
                {/* Response status */}
                <div className="flex items-center space-x-2">
                  <span className="text-sm font-medium text-gray-700">Estado:</span>
                  <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                    selectedResponse.status === 'submitted'
                      ? 'bg-green-100 text-green-800'
                      : selectedResponse.status === 'draft'
                      ? 'bg-yellow-100 text-yellow-800'
                      : 'bg-blue-100 text-blue-800'
                  }`}>
                    {selectedResponse.status === 'submitted' ? 'Enviado' : selectedResponse.status === 'draft' ? 'Borrador' : 'Revisado'}
                  </span>
                </div>

                {/* Response data */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Respuestas:</label>
                  <div className="border border-gray-200 rounded-lg p-4 space-y-4 max-h-96 overflow-y-auto">
                    {Object.entries(selectedResponse.responses).map(([fieldId, value]) => {
                      // Find the field definition from the original template
                      const template = templates.find(t => t.id === selectedResponse.templateId)
                      const field = template?.fields.find(f => f.id === fieldId)

                      if (!field) return null

                      return (
                        <div key={fieldId} className="p-3 bg-gray-50 rounded">
                          <div className="text-sm font-medium text-gray-900 mb-1">{field.label}</div>
                          <div className="text-sm text-gray-700">
                            {field.type === 'checkbox'
                              ? (value ? 'Sí' : 'No')
                              : field.type === 'file'
                              ? (value ? 'Archivo adjunto' : 'Sin archivo')
                              : Array.isArray(value)
                              ? value.join(', ')
                              : value?.toString() || 'Sin respuesta'
                            }
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>

                {/* Metadata */}
                <div className="grid grid-cols-2 gap-4 p-4 bg-gray-50 rounded-lg text-sm">
                  <div>
                    <span className="font-medium text-gray-700">Creado:</span>
                    <p className="text-gray-900">{formatDate(selectedResponse.createdAt)}</p>
                  </div>
                  <div>
                    <span className="font-medium text-gray-700">Última modificación:</span>
                    <p className="text-gray-900">{formatDate(selectedResponse.updatedAt)}</p>
                  </div>
                </div>
              </div>

              <div className="flex justify-end space-x-3 pt-4">
                {selectedResponse.status === 'draft' && (
                  <button
                    onClick={() => {
                      setShowResponseModal(false)
                      handleEditResponse(selectedResponse)
                    }}
                    className="btn-primary flex items-center"
                  >
                    <Edit size={16} className="mr-2" />
                    Editar Borrador
                  </button>
                )}
                <button
                  onClick={() => setShowResponseModal(false)}
                  className="btn-secondary"
                >
                  Cerrar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Quick Edit Template Modal */}
      {showQuickEditModal && selectedTemplate && (
        <div className="fixed inset-0 z-[9999] overflow-y-auto modal-overlay">
          <div className="flex items-end justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
            <div className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity" onClick={() => {
              if (!updatingQuick) {
                setShowQuickEditModal(false)
                setQuickEditSupervisorSearchTerm('')
                setShowQuickEditSupervisorDropdown(false)
              }
            }}></div>
            <span className="hidden sm:inline-block sm:align-middle sm:h-screen">&#8203;</span>
            <div className="inline-block align-bottom bg-white rounded-lg px-4 pt-5 pb-4 text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full sm:p-6 modal-content">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg leading-6 font-medium text-gray-900">
                  Editar Información Básica
                </h3>
                <button
                  onClick={() => {
                    if (!updatingQuick) {
                      setShowQuickEditModal(false)
                      setQuickEditSupervisorSearchTerm('')
                      setShowQuickEditSupervisorDropdown(false)
                    }
                  }}
                  className="text-gray-400 hover:text-gray-600"
                  disabled={updatingQuick}
                >
                  <X size={24} />
                </button>
              </div>

              <form onSubmit={(e) => { e.preventDefault(); handleQuickUpdate(); }} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Título de la Plantilla
                  </label>
                  <input
                    type="text"
                    value={quickEditData.title}
                    onChange={(e) => setQuickEditData(prev => ({ ...prev, title: e.target.value }))}
                    className="form-input w-full"
                    placeholder="Título de la plantilla"
                    required
                    disabled={updatingQuick}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Descripción
                  </label>
                  <textarea
                    value={quickEditData.description}
                    onChange={(e) => setQuickEditData(prev => ({ ...prev, description: e.target.value }))}
                    className="form-input w-full"
                    rows={3}
                    placeholder="Descripción de la plantilla"
                    disabled={updatingQuick}
                  />
                </div>

                {/* Supervisor Assignment */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Asignar Supervisores
                  </label>

                  {/* Selected Supervisors */}
                  {getQuickEditSelectedSupervisors().length > 0 && (
                    <div className="mb-3 space-y-2">
                      {getQuickEditSelectedSupervisors().map(supervisor => (
                        <div key={supervisor.id} className="flex items-center justify-between p-2 bg-blue-50 rounded-lg">
                          <div className="flex items-center">
                            <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center text-white text-sm font-medium mr-3">
                              {supervisor.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)}
                            </div>
                            <div>
                              <p className="text-sm font-medium text-gray-900">{supervisor.name}</p>
                              <p className="text-xs text-gray-500">{supervisor.email}</p>
                              {supervisor.assignedSede && (
                                <p className="text-xs text-blue-600">
                                  {supervisor.assignedSede.name} ({supervisor.assignedSede.codigo})
                                </p>
                              )}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleQuickEditRemoveSupervisor(supervisor.id)}
                            disabled={updatingQuick}
                            className="text-red-500 hover:text-red-700 disabled:opacity-50"
                          >
                            <X size={16} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Sede Filter */}
                  <div className="mb-3">
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Filtrar por Sede
                    </label>
                    <select
                      value={quickEditSelectedSedeFilter}
                      onChange={(e) => setQuickEditSelectedSedeFilter(e.target.value)}
                      className="form-input w-full"
                      disabled={updatingQuick}
                    >
                      <option value="">Todas las sedes</option>
                      {sedes.map(sede => (
                        <option key={sede.id} value={sede.id}>
                          {sede.name} ({sede.codigo})
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Supervisor Search */}
                  <div className="relative quick-edit-supervisor-dropdown">
                    <div className="flex">
                      <input
                        type="text"
                        value={quickEditSupervisorSearchTerm}
                        onChange={(e) => {
                          setQuickEditSupervisorSearchTerm(e.target.value)
                          setShowQuickEditSupervisorDropdown(true)
                        }}
                        onFocus={() => setShowQuickEditSupervisorDropdown(true)}
                        className="form-input flex-1"
                        placeholder="Buscar supervisores..."
                        disabled={updatingQuick}
                      />
                      <button
                        type="button"
                        onClick={() => setShowQuickEditSupervisorDropdown(!showQuickEditSupervisorDropdown)}
                        className="ml-2 px-3 py-2 border border-gray-300 rounded-md hover:bg-gray-50"
                        disabled={updatingQuick}
                      >
                        <ChevronDown size={16} />
                      </button>
                    </div>

                    {showQuickEditSupervisorDropdown && (
                      <div className="absolute z-[9999] w-full mt-1 bg-white border border-gray-200 rounded-md shadow-lg max-h-48 overflow-y-auto">
                        {getQuickEditFilteredSupervisors().length > 0 ? (
                          getQuickEditFilteredSupervisors().map(supervisor => (
                            <button
                              key={supervisor.id}
                              type="button"
                              onClick={() => handleQuickEditAddSupervisor(supervisor.id)}
                              disabled={updatingQuick}
                              className="w-full px-4 py-2 text-left hover:bg-gray-50 flex items-center disabled:opacity-50"
                            >
                              <div className="w-8 h-8 bg-gray-500 rounded-full flex items-center justify-center text-white text-sm font-medium mr-3">
                                {supervisor.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)}
                              </div>
                              <div>
                                <p className="text-sm font-medium text-gray-900">{supervisor.name}</p>
                                <p className="text-xs text-gray-500">{supervisor.email}</p>
                                {supervisor.assignedSede && (
                                  <p className="text-xs text-blue-600">
                                    {supervisor.assignedSede.name} ({supervisor.assignedSede.codigo})
                                  </p>
                                )}
                              </div>
                            </button>
                          ))
                        ) : (
                          <div className="px-4 py-2 text-sm text-gray-500">
                            {supervisors.length === quickEditData.supervisorAccess.length
                              ? 'Todos los supervisores están seleccionados'
                              : 'No se encontraron supervisores'
                            }
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {error && (
                  <div className="text-sm text-red-600 bg-red-50 p-2 rounded">
                    {error}
                  </div>
                )}

                <div className="flex justify-end space-x-3 pt-4">
                  <button
                    type="button"
                    onClick={() => {
                      setShowQuickEditModal(false)
                      setQuickEditSupervisorSearchTerm('')
                      setShowQuickEditSupervisorDropdown(false)
                    }}
                    disabled={updatingQuick}
                    className="btn-secondary"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={updatingQuick || !quickEditData.title.trim()}
                    className="btn-primary flex items-center"
                  >
                    <Save size={16} className="mr-2" />
                    {updatingQuick ? 'Guardando...' : 'Guardar Cambios'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Delete Template Confirmation Modal */}
      {showDeleteTemplateModal && selectedTemplate && (
        <div className="fixed inset-0 z-[9999] overflow-y-auto modal-overlay">
          <div className="flex items-end justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
            <div className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity" onClick={() => !deleting && setShowDeleteTemplateModal(false)}></div>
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
                  onClick={() => !deleting && setShowDeleteTemplateModal(false)}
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
                  onClick={() => setShowDeleteTemplateModal(false)}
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