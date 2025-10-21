import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft, Save, Send, AlertCircle } from 'lucide-react'
import { templatesApi, templateResponsesApi } from '../services/api'

interface TemplateField {
  id: string
  label: string
  type: 'text' | 'textarea' | 'number' | 'select' | 'checkbox' | 'date' | 'time'
  required?: boolean
  options?: string[]
  placeholder?: string
  validation?: {
    min?: number
    max?: number
    pattern?: string
  }
}

interface Template {
  id: string
  title: string
  description: string
  fields: TemplateField[]
  operatorAccess: boolean
}

export default function TemplateResponseForm() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')

  const [template, setTemplate] = useState<Template | null>(null)
  const [formData, setFormData] = useState<Record<string, any>>({})
  const [existingResponse, setExistingResponse] = useState<any>(null)

  useEffect(() => {
    loadTemplateAndResponse()
  }, [id])

  const loadTemplateAndResponse = async () => {
    try {
      setLoading(true)
      setError('')

      // Load template
      const templateResponse = await templatesApi.getTemplateById(id!)
      setTemplate(templateResponse.template)

      // Load existing response if any
      const responsesData = await templateResponsesApi.getResponses()
      const existing = responsesData.responses.find((r: any) => r.templateId === id)

      if (existing) {
        setExistingResponse(existing)
        setFormData(existing.responses || {})
      }
    } catch (err: any) {
      setError('Error al cargar la plantilla: ' + (err.response?.data?.error || err.message))
    } finally {
      setLoading(false)
    }
  }

  const handleFieldChange = (fieldId: string, value: any) => {
    setFormData(prev => ({
      ...prev,
      [fieldId]: value
    }))
  }

  const validateForm = (): boolean => {
    if (!template) return false

    for (const field of template.fields) {
      if (field.required && !formData[field.id]) {
        setError(`El campo "${field.label}" es requerido`)
        return false
      }

      if (field.validation) {
        const value = formData[field.id]

        if (field.type === 'number' && value !== undefined) {
          if (field.validation.min !== undefined && value < field.validation.min) {
            setError(`"${field.label}" debe ser mayor o igual a ${field.validation.min}`)
            return false
          }
          if (field.validation.max !== undefined && value > field.validation.max) {
            setError(`"${field.label}" debe ser menor o igual a ${field.validation.max}`)
            return false
          }
        }
      }
    }

    return true
  }

  const handleSaveDraft = async () => {
    try {
      setSaving(true)
      setError('')
      setSuccessMessage('')

      const payload = {
        templateId: id,
        responses: formData,
        status: 'draft'
      }

      if (existingResponse) {
        await templateResponsesApi.updateResponse(existingResponse.id, payload)
        setSuccessMessage('Borrador guardado correctamente')
      } else {
        const response = await templateResponsesApi.createResponse(payload)
        setExistingResponse(response.response)
        setSuccessMessage('Borrador guardado correctamente')
      }

      setTimeout(() => setSuccessMessage(''), 3000)
    } catch (err: any) {
      setError('Error al guardar borrador: ' + (err.response?.data?.error || err.message))
    } finally {
      setSaving(false)
    }
  }

  const handleSubmit = async () => {
    try {
      if (!validateForm()) {
        return
      }

      setSaving(true)
      setError('')
      setSuccessMessage('')

      const payload = {
        templateId: id,
        responses: formData,
        status: 'submitted'
      }

      if (existingResponse) {
        await templateResponsesApi.updateResponse(existingResponse.id, payload)
      } else {
        await templateResponsesApi.createResponse(payload)
      }

      setSuccessMessage('Formulario enviado correctamente')
      setTimeout(() => {
        navigate('/dashboard')
      }, 2000)
    } catch (err: any) {
      setError('Error al enviar formulario: ' + (err.response?.data?.error || err.message))
    } finally {
      setSaving(false)
    }
  }

  const renderField = (field: TemplateField) => {
    const value = formData[field.id] || ''

    const baseClasses = 'w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-brand-green'

    switch (field.type) {
      case 'textarea':
        return (
          <textarea
            value={value}
            onChange={(e) => handleFieldChange(field.id, e.target.value)}
            placeholder={field.placeholder}
            required={field.required}
            rows={4}
            className={baseClasses}
          />
        )

      case 'number':
        return (
          <input
            type="number"
            value={value}
            onChange={(e) => handleFieldChange(field.id, parseFloat(e.target.value))}
            placeholder={field.placeholder}
            required={field.required}
            min={field.validation?.min}
            max={field.validation?.max}
            className={baseClasses}
          />
        )

      case 'select':
        return (
          <select
            value={value}
            onChange={(e) => handleFieldChange(field.id, e.target.value)}
            required={field.required}
            className={baseClasses}
          >
            <option value="">Seleccionar...</option>
            {field.options?.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        )

      case 'checkbox':
        return (
          <input
            type="checkbox"
            checked={!!value}
            onChange={(e) => handleFieldChange(field.id, e.target.checked)}
            className="w-5 h-5 text-brand-green border-gray-300 rounded focus:ring-brand-green"
          />
        )

      case 'date':
        return (
          <input
            type="date"
            value={value}
            onChange={(e) => handleFieldChange(field.id, e.target.value)}
            required={field.required}
            className={baseClasses}
          />
        )

      case 'time':
        return (
          <input
            type="time"
            value={value}
            onChange={(e) => handleFieldChange(field.id, e.target.value)}
            required={field.required}
            className={baseClasses}
          />
        )

      case 'text':
      default:
        return (
          <input
            type="text"
            value={value}
            onChange={(e) => handleFieldChange(field.id, e.target.value)}
            placeholder={field.placeholder}
            required={field.required}
            className={baseClasses}
          />
        )
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-green"></div>
        <span className="ml-3 text-gray-600">Cargando plantilla...</span>
      </div>
    )
  }

  if (!template) {
    return (
      <div className="card p-6">
        <div className="text-center text-red-600">
          <AlertCircle className="mx-auto h-12 w-12 mb-2" />
          <p>Plantilla no encontrada</p>
          <button onClick={() => navigate('/dashboard')} className="btn-secondary mt-4">
            Volver al inicio
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <button
            onClick={() => navigate('/dashboard')}
            className="flex items-center text-gray-600 hover:text-gray-900 mb-2"
          >
            <ArrowLeft size={20} className="mr-1" />
            Volver a Mis Tareas
          </button>
          <h1 className="text-2xl font-bold text-gray-900">{template.title}</h1>
          {template.description && (
            <p className="text-gray-600 mt-1">{template.description}</p>
          )}
        </div>

        {existingResponse && (
          <div className="text-sm">
            <span className={`px-3 py-1 rounded-full ${
              existingResponse.status === 'submitted'
                ? 'bg-green-100 text-green-700'
                : 'bg-blue-100 text-blue-700'
            }`}>
              {existingResponse.status === 'submitted' ? 'Enviado' : 'Borrador'}
            </span>
          </div>
        )}
      </div>

      {/* Success Message */}
      {successMessage && (
        <div className="bg-green-50 border border-green-200 rounded-md p-4">
          <div className="text-sm text-green-600">{successMessage}</div>
        </div>
      )}

      {/* Error Alert */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-md p-4">
          <div className="text-sm text-red-600">{error}</div>
        </div>
      )}

      {/* Form */}
      <div className="card p-6">
        <form onSubmit={(e) => { e.preventDefault(); handleSubmit(); }} className="space-y-6">
          {template.fields.map((field) => (
            <div key={field.id}>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                {field.label}
                {field.required && <span className="text-red-500 ml-1">*</span>}
              </label>
              {renderField(field)}
            </div>
          ))}

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-3 pt-6 border-t">
            <button
              type="button"
              onClick={handleSaveDraft}
              disabled={saving}
              className="btn-secondary flex items-center"
            >
              <Save size={16} className="mr-2" />
              {saving ? 'Guardando...' : 'Guardar Borrador'}
            </button>
            <button
              type="submit"
              disabled={saving || existingResponse?.status === 'submitted'}
              className="btn-primary flex items-center"
            >
              <Send size={16} className="mr-2" />
              {saving ? 'Enviando...' : 'Enviar Formulario'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
