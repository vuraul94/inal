import { useState, useEffect, useRef } from 'react'
import ReactQuill from 'react-quill'
import 'react-quill/dist/quill.snow.css'
import {
  FileText,
  Plus,
  Search,
  Filter,
  Edit,
  Trash2,
  Eye,
  Users,
  Clock,
  Calendar,
  User,
  FileIcon,
  Download,
  X,
  Shield,
  ShieldOff,
  UserPlus,
  ChevronDown,
  Upload,
  Paperclip
} from 'lucide-react'
import { documentsApi, supervisorsApi } from '../services/api'

interface Document {
  id: string
  uuid: string
  title: string
  body: string
  operatorAccess: boolean
  createdBy: {
    id: string
    name: string
  } | null
  supervisorAccess: Array<{
    id: string
    name: string
  }>
  attachments: Array<{
    id: string
    filename: string
    url: string
    size: number
  }>
  createdAt: string
  updatedAt: string
}

interface Supervisor {
  id: string
  name: string
  email: string
}

export default function DocumentManagement() {
  const [documents, setDocuments] = useState<Document[]>([])
  const [supervisors, setSupervisors] = useState<Supervisor[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [searchTerm, setSearchTerm] = useState('')
  const [showFilters, setShowFilters] = useState(false)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showViewModal, setShowViewModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [selectedDocument, setSelectedDocument] = useState<Document | null>(null)

  const [createFormData, setCreateFormData] = useState({
    title: '',
    body: '',
    supervisorAccess: [] as string[],
    operatorAccessBySupervisor: {} as Record<string, boolean>,
    attachments: [] as File[]
  })
  const [creating, setCreating] = useState(false)
  const [supervisorSearchTerm, setSupervisorSearchTerm] = useState('')
  const [showSupervisorDropdown, setShowSupervisorDropdown] = useState(false)
  const supervisorInputRef = useRef<HTMLInputElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [uploadingFiles, setUploadingFiles] = useState(false)
  const [editing, setEditing] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [deletePassword, setDeletePassword] = useState('')

  const [editFormData, setEditFormData] = useState({
    title: '',
    body: '',
    supervisorAccess: [] as string[],
    operatorAccessBySupervisor: {} as Record<string, boolean>,
    attachments: [] as File[],
    existingAttachments: [] as any[]
  })
  const [editSupervisorSearchTerm, setEditSupervisorSearchTerm] = useState('')
  const [showEditSupervisorDropdown, setShowEditSupervisorDropdown] = useState(false)
  const editSupervisorInputRef = useRef<HTMLInputElement>(null)
  const editFileInputRef = useRef<HTMLInputElement>(null)

  // Load data on component mount
  useEffect(() => {
    loadData()
  }, [])

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const dropdownContainer = supervisorInputRef.current?.closest('.supervisor-dropdown-container')
      if (dropdownContainer && !dropdownContainer.contains(event.target as Node)) {
        setShowSupervisorDropdown(false)
      }
    }

    if (showSupervisorDropdown) {
      document.addEventListener('mousedown', handleClickOutside)
      return () => {
        document.removeEventListener('mousedown', handleClickOutside)
      }
    }
  }, [showSupervisorDropdown])

  // Close edit supervisor dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const dropdownContainer = editSupervisorInputRef.current?.closest('.edit-supervisor-dropdown-container')
      if (dropdownContainer && !dropdownContainer.contains(event.target as Node)) {
        setShowEditSupervisorDropdown(false)
      }
    }

    if (showEditSupervisorDropdown) {
      document.addEventListener('mousedown', handleClickOutside)
      return () => {
        document.removeEventListener('mousedown', handleClickOutside)
      }
    }
  }, [showEditSupervisorDropdown])

  const loadData = async () => {
    try {
      setLoading(true)
      const [documentsResponse, supervisorsResponse] = await Promise.all([
        documentsApi.getDocuments(),
        supervisorsApi.getSupervisors()
      ])

      setDocuments(documentsResponse.documents)
      setSupervisors(supervisorsResponse.supervisors)
    } catch (err: any) {
      setError('Error al cargar datos: ' + (err.response?.data?.error || err.message))
    } finally {
      setLoading(false)
    }
  }

  const handleCreateDocument = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!createFormData.title.trim()) {
      setError('El título es requerido')
      return
    }

    // Validate files before proceeding
    if (createFormData.attachments.length > 0) {
      const validationError = validateFiles(createFormData.attachments)
      if (validationError) {
        setError(validationError)
        return
      }
    }

    try {
      setCreating(true)
      setError('')

      // Check if any supervisor has operator access enabled
      const hasOperatorAccess = Object.values(createFormData.operatorAccessBySupervisor).some(access => access)

      // Create the document first
      const documentResponse = await documentsApi.createDocument({
        title: createFormData.title.trim(),
        body: createFormData.body,
        operatorAccess: hasOperatorAccess,
        supervisorAccess: createFormData.supervisorAccess
      })

      // Upload files if any
      if (createFormData.attachments.length > 0 && documentResponse.document) {
        setUploadingFiles(true)
        for (const file of createFormData.attachments) {
          try {
            await documentsApi.uploadFile('document', documentResponse.document.id, file)
          } catch (uploadErr: any) {
            console.error('Error uploading file:', uploadErr)
            setError(`Error al subir archivo "${file.name}": ${uploadErr.response?.data?.error || uploadErr.message}`)
          }
        }
        setUploadingFiles(false)
      }

      // Reload data and close modal
      await loadData()
      setShowCreateModal(false)
      setCreateFormData({
        title: '',
        body: '',
        supervisorAccess: [],
        operatorAccessBySupervisor: {},
        attachments: []
      })
    } catch (err: any) {
      setError(err.response?.data?.error || 'Error al crear documento')
    } finally {
      setCreating(false)
      setUploadingFiles(false)
    }
  }

  const handleViewDocument = async (document: Document) => {
    try {
      const response = await documentsApi.getDocumentById(document.id)
      setSelectedDocument(response.document)
      setShowViewModal(true)
    } catch (err: any) {
      setError('Error al cargar documento: ' + (err.response?.data?.error || err.message))
    }
  }

  const handleEditDocument = async (document: Document) => {
    try {
      const response = await documentsApi.getDocumentById(document.id)
      const doc = response.document

      // Populate edit form with existing data
      const operatorAccessBySupervisor: Record<string, boolean> = {}
      doc.supervisorAccess.forEach(supervisor => {
        operatorAccessBySupervisor[supervisor.id] = doc.operatorAccess
      })

      setEditFormData({
        title: doc.title,
        body: doc.body,
        supervisorAccess: doc.supervisorAccess.map(s => s.id),
        operatorAccessBySupervisor,
        attachments: [],
        existingAttachments: doc.attachments || []
      })

      setSelectedDocument(doc)
      setShowEditModal(true)
    } catch (err: any) {
      setError('Error al cargar documento: ' + (err.response?.data?.error || err.message))
    }
  }

  const handleUpdateDocument = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!selectedDocument || !editFormData.title.trim()) {
      setError('El título es requerido')
      return
    }

    // Validate new files before proceeding
    if (editFormData.attachments.length > 0) {
      const validationError = validateFiles(editFormData.attachments)
      if (validationError) {
        setError(validationError)
        return
      }
    }

    try {
      setEditing(true)
      setError('')

      const hasOperatorAccess = Object.values(editFormData.operatorAccessBySupervisor).some(access => access)

      // Update document data
      await documentsApi.updateDocument(selectedDocument.id, {
        title: editFormData.title.trim(),
        body: editFormData.body,
        operatorAccess: hasOperatorAccess,
        supervisorAccess: editFormData.supervisorAccess
      })

      // Upload new files if any
      if (editFormData.attachments.length > 0) {
        setUploadingFiles(true)
        for (const file of editFormData.attachments) {
          try {
            await documentsApi.uploadFile('document', selectedDocument.id, file)
          } catch (uploadErr: any) {
            console.error('Error uploading file:', uploadErr)
            setError(`Error al subir archivo "${file.name}": ${uploadErr.response?.data?.error || uploadErr.message}`)
          }
        }
        setUploadingFiles(false)
      }

      await loadData()
      setShowEditModal(false)
      setSelectedDocument(null)
    } catch (err: any) {
      setError(err.response?.data?.error || 'Error al actualizar documento')
    } finally {
      setEditing(false)
      setUploadingFiles(false)
    }
  }

  const handleDeleteDocument = async (document: Document) => {
    setSelectedDocument(document)
    setShowDeleteModal(true)
    setDeletePassword('')
  }

  const handleConfirmDelete = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!selectedDocument || !deletePassword.trim()) {
      setError('La contraseña es requerida')
      return
    }

    try {
      setDeleting(true)
      setError('')

      await documentsApi.deleteDocument(selectedDocument.id, deletePassword)

      await loadData()
      setShowDeleteModal(false)
      setSelectedDocument(null)
      setDeletePassword('')
    } catch (err: any) {
      setError(err.response?.data?.error || 'Error al eliminar documento')
    } finally {
      setDeleting(false)
    }
  }

  const handleAddSupervisor = (supervisor: Supervisor) => {
    if (!createFormData.supervisorAccess.includes(supervisor.id)) {
      setCreateFormData(prev => ({
        ...prev,
        supervisorAccess: [...prev.supervisorAccess, supervisor.id],
        operatorAccessBySupervisor: {
          ...prev.operatorAccessBySupervisor,
          [supervisor.id]: false
        }
      }))
    }
    setSupervisorSearchTerm('')
    setShowSupervisorDropdown(false)
  }

  const handleRemoveSupervisor = (supervisorId: string) => {
    setCreateFormData(prev => {
      const newOperatorAccess = { ...prev.operatorAccessBySupervisor }
      delete newOperatorAccess[supervisorId]

      return {
        ...prev,
        supervisorAccess: prev.supervisorAccess.filter(id => id !== supervisorId),
        operatorAccessBySupervisor: newOperatorAccess
      }
    })
  }

  const handleOperatorAccessChange = (supervisorId: string, hasAccess: boolean) => {
    setCreateFormData(prev => ({
      ...prev,
      operatorAccessBySupervisor: {
        ...prev.operatorAccessBySupervisor,
        [supervisorId]: hasAccess
      }
    }))
  }

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || [])
    if (files.length > 0) {
      setCreateFormData(prev => ({
        ...prev,
        attachments: [...prev.attachments, ...files]
      }))
    }
  }

  const handleRemoveFile = (index: number) => {
    setCreateFormData(prev => ({
      ...prev,
      attachments: prev.attachments.filter((_, i) => i !== index)
    }))
  }

  // Edit modal functions
  const handleAddEditSupervisor = (supervisor: Supervisor) => {
    if (!editFormData.supervisorAccess.includes(supervisor.id)) {
      setEditFormData(prev => ({
        ...prev,
        supervisorAccess: [...prev.supervisorAccess, supervisor.id],
        operatorAccessBySupervisor: {
          ...prev.operatorAccessBySupervisor,
          [supervisor.id]: false
        }
      }))
    }
    setEditSupervisorSearchTerm('')
    setShowEditSupervisorDropdown(false)
  }

  const handleRemoveEditSupervisor = (supervisorId: string) => {
    setEditFormData(prev => {
      const newOperatorAccess = { ...prev.operatorAccessBySupervisor }
      delete newOperatorAccess[supervisorId]

      return {
        ...prev,
        supervisorAccess: prev.supervisorAccess.filter(id => id !== supervisorId),
        operatorAccessBySupervisor: newOperatorAccess
      }
    })
  }

  const handleEditOperatorAccessChange = (supervisorId: string, hasAccess: boolean) => {
    setEditFormData(prev => ({
      ...prev,
      operatorAccessBySupervisor: {
        ...prev.operatorAccessBySupervisor,
        [supervisorId]: hasAccess
      }
    }))
  }

  const handleEditFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || [])
    if (files.length > 0) {
      const validationError = validateFiles(files)
      if (validationError) {
        setError(validationError)
        return
      }
      setEditFormData(prev => ({
        ...prev,
        attachments: [...prev.attachments, ...files]
      }))
    }
  }

  const handleRemoveEditFile = (index: number) => {
    setEditFormData(prev => ({
      ...prev,
      attachments: prev.attachments.filter((_, i) => i !== index)
    }))
  }

  const handleRemoveExistingFile = async (fileId: string) => {
    try {
      await documentsApi.deleteFile(fileId)
      setEditFormData(prev => ({
        ...prev,
        existingAttachments: prev.existingAttachments.filter(file => file.id !== fileId)
      }))
    } catch (err: any) {
      setError('Error al eliminar archivo: ' + (err.response?.data?.error || err.message))
    }
  }

  const getEditSelectedSupervisors = () => {
    return supervisors.filter(supervisor =>
      editFormData.supervisorAccess.includes(supervisor.id)
    )
  }

  const getEditFilteredSupervisors = () => {
    return supervisors.filter(supervisor =>
      !editFormData.supervisorAccess.includes(supervisor.id) &&
      (supervisor.name.toLowerCase().includes(editSupervisorSearchTerm.toLowerCase()) ||
       supervisor.email.toLowerCase().includes(editSupervisorSearchTerm.toLowerCase()))
    )
  }

  const validateFiles = (files: File[]) => {
    const maxSize = 10 * 1024 * 1024 // 10MB
    const allowedTypes = [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'text/plain',
      'image/jpeg',
      'image/png',
      'image/gif'
    ]

    for (const file of files) {
      if (file.size > maxSize) {
        return `El archivo "${file.name}" excede el tamaño máximo de 10MB`
      }
      if (!allowedTypes.includes(file.type)) {
        return `El tipo de archivo "${file.name}" no está permitido`
      }
    }
    return null
  }

  const getSelectedSupervisors = () => {
    return supervisors.filter(supervisor =>
      createFormData.supervisorAccess.includes(supervisor.id)
    )
  }

  const getFilteredSupervisors = () => {
    return supervisors.filter(supervisor =>
      !createFormData.supervisorAccess.includes(supervisor.id) &&
      (supervisor.name.toLowerCase().includes(supervisorSearchTerm.toLowerCase()) ||
       supervisor.email.toLowerCase().includes(supervisorSearchTerm.toLowerCase()))
    )
  }

  const filteredDocuments = documents.filter(document =>
    document.title.toLowerCase().includes(searchTerm.toLowerCase())
  )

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

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  // Quill editor modules
  const modules = {
    toolbar: [
      [{ 'header': [1, 2, 3, false] }],
      ['bold', 'italic', 'underline', 'strike'],
      [{ 'list': 'ordered' }, { 'list': 'bullet' }],
      [{ 'color': [] }, { 'background': [] }],
      [{ 'align': [] }],
      ['link', 'image'],
      ['clean']
    ],
  }

  const formats = [
    'header', 'bold', 'italic', 'underline', 'strike',
    'list', 'bullet', 'color', 'background', 'align',
    'link', 'image'
  ]

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Gestión de Documentos</h1>
          <p className="text-gray-600">Administre documentos con control de acceso</p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="btn-primary flex items-center"
        >
          <Plus size={16} className="mr-2" />
          Nuevo Documento
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="card p-4">
          <div className="flex items-center">
            <div className="p-2 bg-blue-100 rounded-lg">
              <FileText className="text-blue-600" size={20} />
            </div>
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-600">Total Documentos</p>
              <p className="text-2xl font-bold text-gray-900">{documents.length}</p>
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
                {documents.filter(d => d.operatorAccess).length}
              </p>
            </div>
          </div>
        </div>

        <div className="card p-4">
          <div className="flex items-center">
            <div className="p-2 bg-purple-100 rounded-lg">
              <Users className="text-purple-600" size={20} />
            </div>
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-600">Solo Supervisores</p>
              <p className="text-2xl font-bold text-gray-900">
                {documents.filter(d => !d.operatorAccess).length}
              </p>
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
              placeholder="Buscar documentos..."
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
      </div>

      {/* Error Alert */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-md p-4">
          <div className="text-sm text-red-600">{error}</div>
        </div>
      )}

      {/* Documents Table */}
      <div className="card">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Documento
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Acceso
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Supervisores Asignados
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Archivos
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Fecha Creación
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Acciones
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-6 py-4 text-center text-gray-500">
                    Cargando documentos...
                  </td>
                </tr>
              ) : filteredDocuments.map(document => (
                <tr key={document.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <div className="h-10 w-10 flex-shrink-0">
                        <div className="h-10 w-10 rounded-lg bg-blue-100 flex items-center justify-center">
                          <FileText className="text-blue-600" size={20} />
                        </div>
                      </div>
                      <div className="ml-4">
                        <div className="text-sm font-medium text-gray-900">{document.title}</div>
                        {document.createdBy && (
                          <div className="text-sm text-gray-500 flex items-center">
                            <User size={12} className="mr-1" />
                            {document.createdBy.name}
                          </div>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="space-y-1">
                      <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                        document.operatorAccess
                          ? 'bg-green-100 text-green-800'
                          : 'bg-yellow-100 text-yellow-800'
                      }`}>
                        {document.operatorAccess ? (
                          <>
                            <Shield size={12} className="mr-1" />
                            Supervisores + Operarios
                          </>
                        ) : (
                          <>
                            <ShieldOff size={12} className="mr-1" />
                            Solo Supervisores
                          </>
                        )}
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900">
                      {document.supervisorAccess.length > 0 ? (
                        <div className="space-y-1">
                          {document.supervisorAccess.slice(0, 2).map(supervisor => (
                            <div key={supervisor.id} className="text-xs bg-gray-100 px-2 py-1 rounded">
                              {supervisor.name}
                            </div>
                          ))}
                          {document.supervisorAccess.length > 2 && (
                            <div className="text-xs text-gray-500">
                              +{document.supervisorAccess.length - 2} más
                            </div>
                          )}
                        </div>
                      ) : (
                        <span className="text-sm text-gray-500">Sin asignar</span>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900">
                      {document.attachments.length} archivo(s)
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900">
                      {formatDate(document.createdAt)}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    <div className="flex items-center justify-end space-x-2">
                      <button
                        onClick={() => handleViewDocument(document)}
                        className="text-gray-400 hover:text-gray-600"
                        title="Ver documento"
                      >
                        <Eye size={16} />
                      </button>
                      <button
                        onClick={() => handleEditDocument(document)}
                        className="text-gray-400 hover:text-gray-600"
                        title="Editar documento"
                      >
                        <Edit size={16} />
                      </button>
                      <button
                        onClick={() => handleDeleteDocument(document)}
                        className="text-gray-400 hover:text-red-600"
                        title="Eliminar documento"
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
      </div>

      {!loading && filteredDocuments.length === 0 && (
        <div className="text-center py-12">
          <FileText className="mx-auto h-12 w-12 text-gray-400" />
          <h3 className="mt-2 text-sm font-medium text-gray-900">
            {documents.length === 0 ? 'No hay documentos creados' : 'No se encontraron documentos'}
          </h3>
          <p className="mt-1 text-sm text-gray-500">
            {documents.length === 0
              ? 'Cree su primer documento para comenzar.'
              : 'Intente ajustar los filtros o crear un nuevo documento.'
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
            <div className="inline-block align-bottom bg-white rounded-lg px-4 pt-5 pb-4 text-left shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-4xl sm:w-full sm:p-6 modal-content">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg leading-6 font-medium text-gray-900">Crear Nuevo Documento</h3>
                <button
                  onClick={() => !creating && setShowCreateModal(false)}
                  className="text-gray-400 hover:text-gray-600"
                  disabled={creating}
                >
                  <X size={24} />
                </button>
              </div>

              <form onSubmit={handleCreateDocument} className="space-y-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Título del Documento
                  </label>
                  <input
                    type="text"
                    value={createFormData.title}
                    onChange={(e) => setCreateFormData(prev => ({ ...prev, title: e.target.value }))}
                    className="form-input w-full"
                    placeholder="Manual de Procedimientos"
                    disabled={creating}
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Contenido
                  </label>
                  <div className="border rounded-lg overflow-hidden">
                    <ReactQuill
                      theme="snow"
                      value={createFormData.body}
                      onChange={(value) => setCreateFormData(prev => ({ ...prev, body: value }))}
                      modules={modules}
                      formats={formats}
                      placeholder="Escriba el contenido del documento..."
                      style={{ height: '300px', marginBottom: '42px' }}
                    />
                  </div>
                </div>

                {/* File Upload Section */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Archivos Adjuntos
                  </label>
                  <p className="text-xs text-gray-500 mb-3">
                    Formatos permitidos: PDF, DOC, DOCX, XLS, XLSX, TXT, JPG, PNG, GIF. Tamaño máximo: 10MB por archivo.
                  </p>

                  {/* File Input */}
                  <div className="flex items-center space-x-2 mb-3">
                    <input
                      ref={fileInputRef}
                      type="file"
                      multiple
                      accept=".pdf,.doc,.docx,.xls,.xlsx,.txt,.jpg,.jpeg,.png,.gif"
                      onChange={handleFileSelect}
                      className="hidden"
                      disabled={creating || uploadingFiles}
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={creating || uploadingFiles}
                      className="btn-secondary flex items-center"
                    >
                      <Paperclip size={16} className="mr-2" />
                      Adjuntar Archivos
                    </button>
                    {uploadingFiles && (
                      <span className="text-sm text-blue-600">Subiendo archivos...</span>
                    )}
                  </div>

                  {/* Selected Files List */}
                  {createFormData.attachments.length > 0 && (
                    <div className="space-y-2 border border-gray-200 rounded-lg p-3">
                      <h4 className="text-sm font-medium text-gray-700">Archivos seleccionados:</h4>
                      {createFormData.attachments.map((file, index) => (
                        <div key={index} className="flex items-center justify-between p-2 bg-gray-50 rounded-lg">
                          <div className="flex items-center">
                            <FileIcon size={16} className="text-gray-400 mr-2" />
                            <div>
                              <p className="text-sm font-medium text-gray-900">{file.name}</p>
                              <p className="text-xs text-gray-500">{formatFileSize(file.size)}</p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleRemoveFile(index)}
                            disabled={creating || uploadingFiles}
                            className="text-red-500 hover:text-red-700"
                          >
                            <X size={16} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Supervisores con Acceso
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
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleRemoveSupervisor(supervisor.id)}
                            className="text-red-500 hover:text-red-700"
                            disabled={creating}
                          >
                            <X size={16} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Supervisor Search/Autocomplete */}
                  <div className="relative supervisor-dropdown-container">
                    <div className="flex">
                      <input
                        ref={supervisorInputRef}
                        type="text"
                        placeholder="Buscar supervisores..."
                        value={supervisorSearchTerm}
                        onChange={(e) => {
                          setSupervisorSearchTerm(e.target.value)
                          setShowSupervisorDropdown(true)
                        }}
                        onFocus={() => setShowSupervisorDropdown(true)}
                        className="form-input flex-1"
                        disabled={creating}
                      />
                      <button
                        type="button"
                        onClick={() => setShowSupervisorDropdown(!showSupervisorDropdown)}
                        className="ml-2 px-3 py-2 border border-gray-300 rounded-md hover:bg-gray-50"
                        disabled={creating}
                      >
                        <ChevronDown size={16} />
                      </button>
                    </div>

                    {/* Dropdown */}
                    {showSupervisorDropdown && (
                      <div className="absolute z-[9999] w-full mt-1 bg-white border border-gray-200 rounded-md shadow-lg max-h-48 overflow-y-auto">
                        {getFilteredSupervisors().length > 0 ? (
                          getFilteredSupervisors().map(supervisor => (
                            <button
                              key={supervisor.id}
                              type="button"
                              onClick={() => handleAddSupervisor(supervisor)}
                              className="w-full px-4 py-2 text-left hover:bg-gray-50 flex items-center"
                              disabled={creating}
                            >
                              <div className="w-8 h-8 bg-gray-500 rounded-full flex items-center justify-center text-white text-sm font-medium mr-3">
                                {supervisor.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)}
                              </div>
                              <div>
                                <p className="text-sm font-medium text-gray-900">{supervisor.name}</p>
                                <p className="text-xs text-gray-500">{supervisor.email}</p>
                              </div>
                            </button>
                          ))
                        ) : (
                          <div className="px-4 py-2 text-sm text-gray-500">
                            {supervisors.length === createFormData.supervisorAccess.length
                              ? 'Todos los supervisores están seleccionados'
                              : 'No se encontraron supervisores'
                            }
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Individual Operator Access Controls */}
                {getSelectedSupervisors().length > 0 && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Control de Acceso para Operarios
                    </label>
                    <div className="space-y-3 border border-gray-200 rounded-lg p-3">
                      {getSelectedSupervisors().map(supervisor => (
                        <div key={supervisor.id} className="flex items-center justify-between">
                          <div className="flex items-center">
                            <div className="w-6 h-6 bg-blue-500 rounded-full flex items-center justify-center text-white text-xs font-medium mr-3">
                              {supervisor.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)}
                            </div>
                            <span className="text-sm text-gray-900">{supervisor.name}</span>
                          </div>
                          <label className="flex items-center">
                            <input
                              type="checkbox"
                              checked={createFormData.operatorAccessBySupervisor[supervisor.id] || false}
                              onChange={(e) => handleOperatorAccessChange(supervisor.id, e.target.checked)}
                              className="mr-2"
                              disabled={creating}
                            />
                            <span className="text-xs text-gray-600">
                              Permitir acceso a sus operarios
                            </span>
                          </label>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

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
                    disabled={creating || uploadingFiles}
                    className="btn-primary"
                  >
                    {uploadingFiles ? 'Subiendo archivos...' : creating ? 'Creando...' : 'Crear Documento'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {showEditModal && selectedDocument && (
        <div className="fixed inset-0 z-[9999] overflow-y-auto modal-overlay">
          <div className="flex items-end justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
            <div className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity" onClick={() => !editing && setShowEditModal(false)}></div>
            <span className="hidden sm:inline-block sm:align-middle sm:h-screen">&#8203;</span>
            <div className="inline-block align-bottom bg-white rounded-lg px-4 pt-5 pb-4 text-left shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-4xl sm:w-full sm:p-6 modal-content">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg leading-6 font-medium text-gray-900">Editar Documento</h3>
                <button
                  onClick={() => !editing && setShowEditModal(false)}
                  className="text-gray-400 hover:text-gray-600"
                  disabled={editing}
                >
                  <X size={24} />
                </button>
              </div>

              <form onSubmit={handleUpdateDocument} className="space-y-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Título del Documento
                  </label>
                  <input
                    type="text"
                    value={editFormData.title}
                    onChange={(e) => setEditFormData(prev => ({ ...prev, title: e.target.value }))}
                    className="form-input w-full"
                    placeholder="Manual de Procedimientos"
                    disabled={editing}
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Contenido
                  </label>
                  <div className="border rounded-lg">
                    <ReactQuill
                      theme="snow"
                      value={editFormData.body}
                      onChange={(value) => setEditFormData(prev => ({ ...prev, body: value }))}
                      modules={modules}
                      formats={formats}
                      placeholder="Escriba el contenido del documento..."
                      style={{ height: '300px', marginBottom: '42px' }}
                      readOnly={editing}
                    />
                  </div>
                </div>

                {/* File Management Section */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Archivos Adjuntos
                  </label>

                  {/* Existing Files */}
                  {editFormData.existingAttachments.length > 0 && (
                    <div className="mb-3">
                      <h4 className="text-sm font-medium text-gray-700 mb-2">Archivos existentes:</h4>
                      <div className="space-y-2 border border-gray-200 rounded-lg p-3">
                        {editFormData.existingAttachments.map((file) => (
                          <div key={file.id} className="flex items-center justify-between p-2 bg-gray-50 rounded-lg">
                            <div className="flex items-center">
                              <FileIcon size={16} className="text-gray-400 mr-2" />
                              <div>
                                <p className="text-sm font-medium text-gray-900">{file.filename}</p>
                                <p className="text-xs text-gray-500">{formatFileSize(file.size)}</p>
                              </div>
                            </div>
                            <div className="flex items-center space-x-2">
                              <a
                                href={file.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-blue-600 hover:text-blue-800"
                                title="Descargar archivo"
                              >
                                <Download size={16} />
                              </a>
                              <button
                                type="button"
                                onClick={() => handleRemoveExistingFile(file.id)}
                                disabled={editing || uploadingFiles}
                                className="text-red-500 hover:text-red-700"
                                title="Eliminar archivo"
                              >
                                <X size={16} />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* New File Upload */}
                  <p className="text-xs text-gray-500 mb-3">
                    Agregar nuevos archivos: PDF, DOC, DOCX, XLS, XLSX, TXT, JPG, PNG, GIF. Tamaño máximo: 10MB por archivo.
                  </p>

                  <div className="flex items-center space-x-2 mb-3">
                    <input
                      ref={editFileInputRef}
                      type="file"
                      multiple
                      accept=".pdf,.doc,.docx,.xls,.xlsx,.txt,.jpg,.jpeg,.png,.gif"
                      onChange={handleEditFileSelect}
                      className="hidden"
                      disabled={editing || uploadingFiles}
                    />
                    <button
                      type="button"
                      onClick={() => editFileInputRef.current?.click()}
                      disabled={editing || uploadingFiles}
                      className="btn-secondary flex items-center"
                    >
                      <Paperclip size={16} className="mr-2" />
                      Agregar Archivos
                    </button>
                    {uploadingFiles && (
                      <span className="text-sm text-blue-600">Subiendo archivos...</span>
                    )}
                  </div>

                  {/* New Files List */}
                  {editFormData.attachments.length > 0 && (
                    <div className="space-y-2 border border-gray-200 rounded-lg p-3">
                      <h4 className="text-sm font-medium text-gray-700">Nuevos archivos a subir:</h4>
                      {editFormData.attachments.map((file, index) => (
                        <div key={index} className="flex items-center justify-between p-2 bg-blue-50 rounded-lg">
                          <div className="flex items-center">
                            <FileIcon size={16} className="text-gray-400 mr-2" />
                            <div>
                              <p className="text-sm font-medium text-gray-900">{file.name}</p>
                              <p className="text-xs text-gray-500">{formatFileSize(file.size)}</p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleRemoveEditFile(index)}
                            disabled={editing || uploadingFiles}
                            className="text-red-500 hover:text-red-700"
                          >
                            <X size={16} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Supervisores con Acceso
                  </label>

                  {/* Selected Supervisors in Edit Mode */}
                  {getEditSelectedSupervisors().length > 0 && (
                    <div className="mb-3 space-y-2">
                      {getEditSelectedSupervisors().map(supervisor => (
                        <div key={supervisor.id} className="flex items-center justify-between p-2 bg-blue-50 rounded-lg">
                          <div className="flex items-center">
                            <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center text-white text-sm font-medium mr-3">
                              {supervisor.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)}
                            </div>
                            <div>
                              <p className="text-sm font-medium text-gray-900">{supervisor.name}</p>
                              <p className="text-xs text-gray-500">{supervisor.email}</p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleRemoveEditSupervisor(supervisor.id)}
                            className="text-red-500 hover:text-red-700"
                            disabled={editing || uploadingFiles}
                          >
                            <X size={16} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Edit Supervisor Search/Autocomplete */}
                  <div className="relative edit-supervisor-dropdown-container">
                    <div className="flex">
                      <input
                        ref={editSupervisorInputRef}
                        type="text"
                        placeholder="Buscar supervisores..."
                        value={editSupervisorSearchTerm}
                        onChange={(e) => {
                          setEditSupervisorSearchTerm(e.target.value)
                          setShowEditSupervisorDropdown(true)
                        }}
                        onFocus={() => setShowEditSupervisorDropdown(true)}
                        className="form-input flex-1"
                        disabled={editing || uploadingFiles}
                      />
                      <button
                        type="button"
                        onClick={() => setShowEditSupervisorDropdown(!showEditSupervisorDropdown)}
                        className="ml-2 px-3 py-2 border border-gray-300 rounded-md hover:bg-gray-50"
                        disabled={editing || uploadingFiles}
                      >
                        <ChevronDown size={16} />
                      </button>
                    </div>

                    {/* Edit Dropdown */}
                    {showEditSupervisorDropdown && (
                      <div className="absolute z-[9999] w-full mt-1 bg-white border border-gray-200 rounded-md shadow-lg max-h-48 overflow-y-auto">
                        {getEditFilteredSupervisors().length > 0 ? (
                          getEditFilteredSupervisors().map(supervisor => (
                            <button
                              key={supervisor.id}
                              type="button"
                              onClick={() => handleAddEditSupervisor(supervisor)}
                              className="w-full px-4 py-2 text-left hover:bg-gray-50 flex items-center"
                              disabled={editing || uploadingFiles}
                            >
                              <div className="w-8 h-8 bg-gray-500 rounded-full flex items-center justify-center text-white text-sm font-medium mr-3">
                                {supervisor.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)}
                              </div>
                              <div>
                                <p className="text-sm font-medium text-gray-900">{supervisor.name}</p>
                                <p className="text-xs text-gray-500">{supervisor.email}</p>
                              </div>
                            </button>
                          ))
                        ) : (
                          <div className="px-4 py-2 text-sm text-gray-500">
                            {supervisors.length === editFormData.supervisorAccess.length
                              ? 'Todos los supervisores están seleccionados'
                              : 'No se encontraron supervisores'
                            }
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Individual Operator Access Controls for Edit */}
                {getEditSelectedSupervisors().length > 0 && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Control de Acceso para Operarios
                    </label>
                    <div className="space-y-3 border border-gray-200 rounded-lg p-3">
                      {getEditSelectedSupervisors().map(supervisor => (
                        <div key={supervisor.id} className="flex items-center justify-between">
                          <div className="flex items-center">
                            <div className="w-6 h-6 bg-blue-500 rounded-full flex items-center justify-center text-white text-xs font-medium mr-3">
                              {supervisor.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)}
                            </div>
                            <span className="text-sm text-gray-900">{supervisor.name}</span>
                          </div>
                          <label className="flex items-center">
                            <input
                              type="checkbox"
                              checked={editFormData.operatorAccessBySupervisor[supervisor.id] || false}
                              onChange={(e) => handleEditOperatorAccessChange(supervisor.id, e.target.checked)}
                              className="mr-2"
                              disabled={editing || uploadingFiles}
                            />
                            <span className="text-xs text-gray-600">
                              Permitir acceso a sus operarios
                            </span>
                          </label>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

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
                    disabled={editing || uploadingFiles}
                    className="btn-primary"
                  >
                    {uploadingFiles ? 'Subiendo archivos...' : editing ? 'Actualizando...' : 'Actualizar Documento'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteModal && selectedDocument && (
        <div className="fixed inset-0 z-[9999] overflow-y-auto modal-overlay">
          <div className="flex items-end justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
            <div className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity" onClick={() => !deleting && setShowDeleteModal(false)}></div>
            <span className="hidden sm:inline-block sm:align-middle sm:h-screen">&#8203;</span>
            <div className="inline-block align-bottom bg-white rounded-lg px-4 pt-5 pb-4 text-left shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full sm:p-6 modal-content">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg leading-6 font-medium text-gray-900">Eliminar Documento</h3>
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
                        ¿Está seguro que desea eliminar este documento?
                      </h3>
                      <div className="mt-2 text-sm text-red-700">
                        <p>Esta acción no se puede deshacer. El documento "{selectedDocument.title}" será eliminado permanentemente.</p>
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
                    {deleting ? 'Eliminando...' : 'Eliminar Documento'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* View Modal */}
      {showViewModal && selectedDocument && (
        <div className="fixed inset-0 z-[9999] overflow-y-auto modal-overlay">
          <div className="flex items-end justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
            <div className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity" onClick={() => setShowViewModal(false)}></div>
            <span className="hidden sm:inline-block sm:align-middle sm:h-screen">&#8203;</span>
            <div className="inline-block align-bottom bg-white rounded-lg px-4 pt-5 pb-4 text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-4xl sm:w-full sm:p-6 modal-content">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg leading-6 font-medium text-gray-900">{selectedDocument.title}</h3>
                <button
                  onClick={() => setShowViewModal(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <X size={24} />
                </button>
              </div>

              <div className="space-y-6">
                {/* Document metadata */}
                <div className="grid grid-cols-2 gap-4 p-4 bg-gray-50 rounded-lg">
                  <div>
                    <span className="text-sm font-medium text-gray-700">Creado por:</span>
                    <p className="text-sm text-gray-900">{selectedDocument.createdBy?.name || 'Desconocido'}</p>
                  </div>
                  <div>
                    <span className="text-sm font-medium text-gray-700">Fecha:</span>
                    <p className="text-sm text-gray-900">{formatDateTime(selectedDocument.createdAt)}</p>
                  </div>
                  <div>
                    <span className="text-sm font-medium text-gray-700">Acceso operarios:</span>
                    <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                      selectedDocument.operatorAccess
                        ? 'bg-green-100 text-green-800'
                        : 'bg-yellow-100 text-yellow-800'
                    }`}>
                      {selectedDocument.operatorAccess ? 'Permitido' : 'Solo supervisores'}
                    </span>
                  </div>
                  <div>
                    <span className="text-sm font-medium text-gray-700">Supervisores:</span>
                    <p className="text-sm text-gray-900">
                      {selectedDocument.supervisorAccess.length > 0
                        ? selectedDocument.supervisorAccess.map(s => s.name).join(', ')
                        : 'Sin asignar'
                      }
                    </p>
                  </div>
                </div>

                {/* Document content */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Contenido:</label>
                  <div
                    className="prose max-w-none border border-gray-200 rounded-lg p-4 min-h-[200px] bg-white"
                    dangerouslySetInnerHTML={{ __html: selectedDocument.body || '<p>Sin contenido</p>' }}
                  />
                </div>

                {/* Attachments */}
                {selectedDocument.attachments.length > 0 && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Archivos adjuntos:</label>
                    <div className="space-y-2">
                      {selectedDocument.attachments.map(attachment => (
                        <div key={attachment.id} className="flex items-center justify-between p-3 border border-gray-200 rounded-lg">
                          <div className="flex items-center">
                            <FileIcon size={16} className="text-gray-400 mr-2" />
                            <div>
                              <p className="text-sm font-medium text-gray-900">{attachment.filename}</p>
                              <p className="text-xs text-gray-500">{formatFileSize(attachment.size)}</p>
                            </div>
                          </div>
                          <a
                            href={attachment.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-blue-600 hover:text-blue-800"
                          >
                            <Download size={16} />
                          </a>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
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
    </div>
  )
}