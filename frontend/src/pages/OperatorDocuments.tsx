import { useState, useEffect } from 'react'
import { documentsApi } from '../services/api'
import { FileText, Download, Eye, Calendar, AlertCircle } from 'lucide-react'

export default function OperatorDocuments() {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [documents, setDocuments] = useState<any[]>([])
  const [selectedDocument, setSelectedDocument] = useState<any>(null)
  const [showDetailModal, setShowDetailModal] = useState(false)

  useEffect(() => {
    loadDocuments()
  }, [])

  const loadDocuments = async () => {
    try {
      setLoading(true)
      setError('')

      const data = await documentsApi.getDocuments()
      // Filter documents available to operators
      const operatorDocuments = data.documents.filter((d: any) => d.operatorAccess)

      setDocuments(operatorDocuments)
    } catch (err: any) {
      setError('Error al cargar documentos: ' + (err.response?.data?.error || err.message))
    } finally {
      setLoading(false)
    }
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('es-CR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    })
  }

  const handleViewDocument = (document: any) => {
    setSelectedDocument(document)
    setShowDetailModal(true)
  }

  const handleDownloadFile = (fileUrl: string, fileName: string) => {
    // Create a temporary link element
    const link = document.createElement('a')
    link.href = fileUrl
    link.download = fileName
    link.target = '_blank'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-green mx-auto"></div>
          <p className="mt-4 text-gray-600">Cargando documentos...</p>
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

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Documentos y Procedimientos</h1>
        <p className="text-gray-600 mt-2">Manuales, guías y documentos de referencia</p>
      </div>

      {/* Stats Card */}
      <div className="bg-white rounded-lg shadow p-6 mb-8">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-gray-600">Total Documentos Disponibles</p>
            <p className="text-3xl font-bold text-gray-900 mt-2">{documents.length}</p>
          </div>
          <div className="bg-blue-100 p-4 rounded-lg">
            <FileText className="text-blue-600" size={32} />
          </div>
        </div>
      </div>

      {/* Documents List */}
      {documents.length === 0 ? (
        <div className="bg-white rounded-lg shadow p-12 text-center">
          <AlertCircle className="mx-auto text-gray-400 mb-4" size={48} />
          <p className="text-gray-600">No hay documentos disponibles en este momento</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {documents.map((document) => (
            <div key={document.id} className="bg-white rounded-lg shadow hover:shadow-lg transition-shadow">
              <div className="p-6">
                <div className="flex items-start justify-between mb-4">
                  <div className="bg-blue-100 p-3 rounded-lg">
                    <FileText className="text-blue-600" size={24} />
                  </div>
                  {document.files && document.files.length > 0 && (
                    <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded-full">
                      {document.files.length} archivo{document.files.length !== 1 ? 's' : ''}
                    </span>
                  )}
                </div>

                <h3 className="text-lg font-semibold text-gray-900 mb-2">{document.title}</h3>

                {document.body && (
                  <p className="text-sm text-gray-600 mb-4 line-clamp-3">
                    {document.body.replace(/<[^>]*>/g, '').substring(0, 150)}...
                  </p>
                )}

                <div className="flex items-center gap-2 text-sm text-gray-500 mb-4">
                  <Calendar size={14} />
                  <span>Actualizado: {formatDate(document.changed)}</span>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => handleViewDocument(document)}
                    className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 flex items-center justify-center gap-2"
                  >
                    <Eye size={16} />
                    Ver
                  </button>
                  {document.files && document.files.length > 0 && (
                    <button
                      onClick={() => handleDownloadFile(document.files[0].url, document.files[0].filename)}
                      className="px-4 py-2 bg-gray-100 text-gray-700 rounded-md hover:bg-gray-200 flex items-center justify-center"
                    >
                      <Download size={16} />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Detail Modal */}
      {showDetailModal && selectedDocument && (
        <div className="fixed inset-0 z-[9999] overflow-y-auto">
          <div className="flex items-center justify-center min-h-screen px-4">
            <div className="fixed inset-0 bg-black opacity-50" onClick={() => setShowDetailModal(false)}></div>

            <div className="relative bg-white rounded-lg shadow-xl max-w-4xl w-full z-[10000] max-h-[90vh] overflow-hidden flex flex-col">
              <div className="p-6 border-b border-gray-200">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="bg-blue-100 p-2 rounded-lg">
                      <FileText className="text-blue-600" size={24} />
                    </div>
                    <div>
                      <h2 className="text-2xl font-bold text-gray-900">{selectedDocument.title}</h2>
                      <p className="text-sm text-gray-600 mt-1">
                        Actualizado: {formatDate(selectedDocument.changed)}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => setShowDetailModal(false)}
                    className="text-gray-400 hover:text-gray-600"
                  >
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-6">
                {selectedDocument.body ? (
                  <div
                    className="prose max-w-none"
                    dangerouslySetInnerHTML={{ __html: selectedDocument.body }}
                  />
                ) : (
                  <p className="text-gray-500 italic">No hay contenido disponible para este documento</p>
                )}

                {selectedDocument.files && selectedDocument.files.length > 0 && (
                  <div className="mt-6 pt-6 border-t border-gray-200">
                    <h3 className="font-semibold text-gray-900 mb-4">Archivos Adjuntos</h3>
                    <div className="space-y-2">
                      {selectedDocument.files.map((file: any, index: number) => (
                        <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                          <div className="flex items-center gap-3">
                            <FileText className="text-gray-600" size={20} />
                            <div>
                              <p className="font-medium text-gray-900">{file.filename}</p>
                              {file.filesize && (
                                <p className="text-sm text-gray-500">
                                  {(file.filesize / 1024).toFixed(2)} KB
                                </p>
                              )}
                            </div>
                          </div>
                          <button
                            onClick={() => handleDownloadFile(file.url, file.filename)}
                            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 flex items-center gap-2"
                          >
                            <Download size={16} />
                            Descargar
                          </button>
                        </div>
                      ))}
                    </div>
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
