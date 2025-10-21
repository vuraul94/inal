import { X, Eye, CheckCircle } from 'lucide-react'

interface ResponsesListModalProps {
  isOpen: boolean
  onClose: () => void
  responses: any[]
  onViewDetail: (response: any) => void
  title?: string
}

export default function ResponsesListModal({
  isOpen,
  onClose,
  responses,
  onViewDetail,
  title = 'Registros'
}: ResponsesListModalProps) {
  if (!isOpen) return null

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('es-CR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'submitted':
        return <span className="px-2 py-1 text-xs rounded-full bg-blue-100 text-blue-700">Enviado</span>
      case 'reviewed':
        return <span className="px-2 py-1 text-xs rounded-full bg-yellow-100 text-yellow-700">Revisado</span>
      case 'approved':
        return <span className="px-2 py-1 text-xs rounded-full bg-green-100 text-green-700">Aprobado</span>
      case 'draft':
        return <span className="px-2 py-1 text-xs rounded-full bg-gray-100 text-gray-700">Borrador</span>
      default:
        return <span className="px-2 py-1 text-xs rounded-full bg-gray-100 text-gray-700">{status}</span>
    }
  }

  return (
    <div className="fixed inset-0 z-[9999] overflow-y-auto">
      <div className="flex items-center justify-center min-h-screen px-4">
        <div className="fixed inset-0 bg-black opacity-50" onClick={onClose}></div>

        <div className="relative bg-white rounded-lg shadow-xl max-w-5xl w-full z-[10000] max-h-[90vh] overflow-hidden flex flex-col">
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b">
            <h2 className="text-2xl font-bold text-gray-900">{title}</h2>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600"
            >
              <X size={24} />
            </button>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto p-6">
            {responses.length === 0 ? (
              <div className="text-center py-12">
                <CheckCircle className="mx-auto h-12 w-12 text-gray-300 mb-3" />
                <p className="text-gray-500">No hay registros para mostrar</p>
              </div>
            ) : (
              <div className="space-y-3">
                {responses.map((response) => (
                  <div
                    key={response.id}
                    className="border rounded-lg p-4 hover:border-brand-green transition-colors"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <h3 className="font-semibold text-gray-900">
                            {response.templateTitle}
                          </h3>
                          {getStatusBadge(response.status)}
                        </div>
                        <p className="text-sm text-gray-600 mb-1">
                          Operario: {response.createdBy?.name || response.createdBy?.email || 'Desconocido'}
                        </p>
                        <p className="text-xs text-gray-500">
                          {formatDate(response.createdAt)}
                        </p>
                      </div>
                      <button
                        onClick={() => onViewDetail(response)}
                        className="btn-secondary text-sm py-2 px-3 flex items-center gap-1"
                      >
                        <Eye size={16} />
                        Ver
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
