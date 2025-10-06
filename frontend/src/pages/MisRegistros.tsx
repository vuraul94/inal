import { useState, useEffect } from 'react'
import { templateResponsesApi } from '../services/api'
import { FileText, CheckCircle, Clock, XCircle, Eye, Calendar } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'

export default function MisRegistros() {
  const { user } = useAuth()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [responses, setResponses] = useState<any[]>([])
  const [filter, setFilter] = useState<'all' | 'draft' | 'submitted' | 'approved' | 'rejected'>('all')
  const [selectedResponse, setSelectedResponse] = useState<any>(null)
  const [showDetailModal, setShowDetailModal] = useState(false)

  useEffect(() => {
    loadResponses()
  }, [])

  const loadResponses = async () => {
    try {
      setLoading(true)
      setError('')

      const data = await templateResponsesApi.getResponses()
      // Filter responses created by current user
      const myResponses = data.responses.filter((r: any) =>
        r.createdBy?.id === user?.id || r.createdBy?.email === user?.email
      )

      setResponses(myResponses)
    } catch (err: any) {
      setError('Error al cargar registros: ' + (err.response?.data?.error || err.message))
    } finally {
      setLoading(false)
    }
  }

  const getFilteredResponses = () => {
    if (filter === 'all') return responses
    return responses.filter(r => r.status === filter)
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'draft':
        return (
          <span className="px-3 py-1 text-sm rounded-full bg-gray-100 text-gray-700 flex items-center gap-1">
            <Clock size={14} />
            Borrador
          </span>
        )
      case 'submitted':
        return (
          <span className="px-3 py-1 text-sm rounded-full bg-blue-100 text-blue-700 flex items-center gap-1">
            <FileText size={14} />
            Enviado
          </span>
        )
      case 'reviewed':
        return (
          <span className="px-3 py-1 text-sm rounded-full bg-yellow-100 text-yellow-700 flex items-center gap-1">
            <Eye size={14} />
            Revisado
          </span>
        )
      case 'approved':
        return (
          <span className="px-3 py-1 text-sm rounded-full bg-green-100 text-green-700 flex items-center gap-1">
            <CheckCircle size={14} />
            Aprobado
          </span>
        )
      case 'rejected':
        return (
          <span className="px-3 py-1 text-sm rounded-full bg-red-100 text-red-700 flex items-center gap-1">
            <XCircle size={14} />
            Rechazado
          </span>
        )
      default:
        return <span className="px-3 py-1 text-sm rounded-full bg-gray-100 text-gray-700">{status}</span>
    }
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('es-CR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const handleViewDetail = (response: any) => {
    setSelectedResponse(response)
    setShowDetailModal(true)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-green mx-auto"></div>
          <p className="mt-4 text-gray-600">Cargando mis registros...</p>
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

  const filteredResponses = getFilteredResponses()
  const draftCount = responses.filter(r => r.status === 'draft').length
  const submittedCount = responses.filter(r => r.status === 'submitted').length
  const approvedCount = responses.filter(r => r.status === 'approved').length
  const rejectedCount = responses.filter(r => r.status === 'rejected').length

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Mis Registros</h1>
        <p className="text-gray-600 mt-2">Historial completo de mis formularios</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
        <button
          onClick={() => setFilter('all')}
          className={`p-4 rounded-lg border-2 transition-colors ${
            filter === 'all'
              ? 'border-brand-green bg-green-50'
              : 'border-gray-200 bg-white hover:border-gray-300'
          }`}
        >
          <div className="text-sm text-gray-600">Total</div>
          <div className="text-2xl font-bold text-gray-900">{responses.length}</div>
        </button>

        <button
          onClick={() => setFilter('draft')}
          className={`p-4 rounded-lg border-2 transition-colors ${
            filter === 'draft'
              ? 'border-gray-400 bg-gray-50'
              : 'border-gray-200 bg-white hover:border-gray-300'
          }`}
        >
          <div className="text-sm text-gray-600">Borradores</div>
          <div className="text-2xl font-bold text-gray-700">{draftCount}</div>
        </button>

        <button
          onClick={() => setFilter('submitted')}
          className={`p-4 rounded-lg border-2 transition-colors ${
            filter === 'submitted'
              ? 'border-blue-400 bg-blue-50'
              : 'border-gray-200 bg-white hover:border-gray-300'
          }`}
        >
          <div className="text-sm text-gray-600">Enviados</div>
          <div className="text-2xl font-bold text-blue-700">{submittedCount}</div>
        </button>

        <button
          onClick={() => setFilter('approved')}
          className={`p-4 rounded-lg border-2 transition-colors ${
            filter === 'approved'
              ? 'border-green-400 bg-green-50'
              : 'border-gray-200 bg-white hover:border-gray-300'
          }`}
        >
          <div className="text-sm text-gray-600">Aprobados</div>
          <div className="text-2xl font-bold text-green-700">{approvedCount}</div>
        </button>

        <button
          onClick={() => setFilter('rejected')}
          className={`p-4 rounded-lg border-2 transition-colors ${
            filter === 'rejected'
              ? 'border-red-400 bg-red-50'
              : 'border-gray-200 bg-white hover:border-gray-300'
          }`}
        >
          <div className="text-sm text-gray-600">Rechazados</div>
          <div className="text-2xl font-bold text-red-700">{rejectedCount}</div>
        </button>
      </div>

      {/* Responses List */}
      <div className="bg-white rounded-lg shadow">
        <div className="p-6 border-b border-gray-200">
          <h2 className="text-xl font-semibold text-gray-900">
            {filter === 'all' ? 'Todos los Registros' :
             filter === 'draft' ? 'Borradores' :
             filter === 'submitted' ? 'Enviados' :
             filter === 'approved' ? 'Aprobados' : 'Rechazados'}
          </h2>
          <p className="text-sm text-gray-600 mt-1">
            {filteredResponses.length} registro{filteredResponses.length !== 1 ? 's' : ''}
          </p>
        </div>

        {filteredResponses.length === 0 ? (
          <div className="p-12 text-center">
            <FileText className="mx-auto text-gray-400 mb-4" size={48} />
            <p className="text-gray-600">No hay registros con este estado</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-200">
            {filteredResponses.map((response) => (
              <div key={response.id} className="p-6 hover:bg-gray-50 transition-colors">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="font-semibold text-gray-900">{response.templateTitle}</h3>
                      {getStatusBadge(response.status)}
                    </div>

                    <div className="flex items-center gap-4 text-sm text-gray-600 mb-3">
                      <div className="flex items-center gap-1">
                        <Calendar size={14} />
                        <span>Creado: {formatDate(response.createdAt)}</span>
                      </div>
                      {response.updatedAt && response.updatedAt !== response.createdAt && (
                        <div className="flex items-center gap-1">
                          <Clock size={14} />
                          <span>Actualizado: {formatDate(response.updatedAt)}</span>
                        </div>
                      )}
                    </div>

                    {response.reviewNotes && (
                      <div className="mt-2 p-3 bg-yellow-50 border border-yellow-200 rounded-md">
                        <p className="text-sm font-medium text-yellow-800">Notas del supervisor:</p>
                        <p className="text-sm text-yellow-700 mt-1">{response.reviewNotes}</p>
                      </div>
                    )}
                  </div>

                  <button
                    onClick={() => handleViewDetail(response)}
                    className="ml-4 px-4 py-2 bg-white border border-gray-300 rounded-md hover:bg-gray-50 flex items-center gap-2"
                  >
                    <Eye size={18} />
                    Ver Detalle
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Detail Modal */}
      {showDetailModal && selectedResponse && (
        <div className="fixed inset-0 z-[9999] overflow-y-auto">
          <div className="flex items-center justify-center min-h-screen px-4">
            <div className="fixed inset-0 bg-black opacity-50" onClick={() => setShowDetailModal(false)}></div>

            <div className="relative bg-white rounded-lg shadow-xl max-w-3xl w-full z-[10000] max-h-[90vh] overflow-hidden flex flex-col">
              <div className="p-6 border-b border-gray-200">
                <div className="flex items-start justify-between">
                  <div>
                    <h2 className="text-2xl font-bold text-gray-900">{selectedResponse.templateTitle}</h2>
                    <p className="text-sm text-gray-600 mt-1">ID: {selectedResponse.id}</p>
                  </div>
                  <button
                    onClick={() => setShowDetailModal(false)}
                    className="text-gray-400 hover:text-gray-600"
                  >
                    <XCircle size={24} />
                  </button>
                </div>

                <div className="mt-4 flex items-center gap-4">
                  {getStatusBadge(selectedResponse.status)}
                  <span className="text-sm text-gray-600">
                    Creado: {formatDate(selectedResponse.createdAt)}
                  </span>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-6">
                <h3 className="font-semibold text-gray-900 mb-4">Respuestas del Formulario</h3>

                {selectedResponse.responses && Object.keys(selectedResponse.responses).length > 0 ? (
                  <div className="space-y-4">
                    {Object.entries(selectedResponse.responses).map(([key, value]: [string, any]) => (
                      <div key={key} className="border-b border-gray-200 pb-4">
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          {key}
                        </label>
                        <div className="text-gray-900">
                          {typeof value === 'boolean' ? (
                            value ? '✓ Sí' : '✗ No'
                          ) : typeof value === 'object' ? (
                            JSON.stringify(value, null, 2)
                          ) : (
                            value?.toString() || '-'
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-500 italic">No hay respuestas registradas</p>
                )}

                {selectedResponse.reviewNotes && (
                  <div className="mt-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                    <h4 className="font-semibold text-yellow-800 mb-2">Notas del Supervisor</h4>
                    <p className="text-yellow-700">{selectedResponse.reviewNotes}</p>
                  </div>
                )}
              </div>

              <div className="p-6 border-t border-gray-200 bg-gray-50">
                <button
                  onClick={() => setShowDetailModal(false)}
                  className="w-full px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700"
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
