import { X, CheckCircle, XCircle, Clock } from 'lucide-react'

interface ResponseDetailModalProps {
  isOpen: boolean
  onClose: () => void
  response: any
  onApprove?: (id: string) => void
  onReject?: (id: string) => void
}

export default function ResponseDetailModal({
  isOpen,
  onClose,
  response,
  onApprove,
  onReject
}: ResponseDetailModalProps) {
  if (!isOpen || !response) return null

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
        return <span className="px-3 py-1 text-sm rounded-full bg-blue-100 text-blue-700">Enviado</span>
      case 'reviewed':
        return <span className="px-3 py-1 text-sm rounded-full bg-yellow-100 text-yellow-700">Revisado</span>
      case 'approved':
        return <span className="px-3 py-1 text-sm rounded-full bg-green-100 text-green-700">Aprobado</span>
      case 'rejected':
        return <span className="px-3 py-1 text-sm rounded-full bg-red-100 text-red-700">Rechazado</span>
      default:
        return <span className="px-3 py-1 text-sm rounded-full bg-gray-100 text-gray-700">{status}</span>
    }
  }

  return (
    <div className="fixed inset-0 z-[9999] overflow-y-auto">
      <div className="flex items-center justify-center min-h-screen px-4">
        <div className="fixed inset-0 bg-black opacity-50" onClick={onClose}></div>

        <div className="relative bg-white rounded-lg shadow-xl max-w-4xl w-full z-[10000] max-h-[90vh] overflow-y-auto">
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b sticky top-0 bg-white z-10">
            <div>
              <h2 className="text-2xl font-bold text-gray-900">{response.templateTitle}</h2>
              <p className="text-sm text-gray-600 mt-1">
                Operario: {response.createdBy?.name || response.createdBy?.email || 'Desconocido'}
              </p>
            </div>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600"
            >
              <X size={24} />
            </button>
          </div>

          {/* Content */}
          <div className="p-6">
            {/* Status and Date */}
            <div className="flex items-center justify-between mb-6 p-4 bg-gray-50 rounded-lg">
              <div>
                <p className="text-sm text-gray-600">Estado</p>
                <div className="mt-1">{getStatusBadge(response.status)}</div>
              </div>
              <div className="text-right">
                <p className="text-sm text-gray-600">Fecha de envío</p>
                <p className="mt-1 font-medium">{formatDate(response.createdAt)}</p>
              </div>
            </div>

            {/* Response Data */}
            <div className="space-y-4">
              <h3 className="font-semibold text-lg text-gray-900 mb-4">Respuestas del Formulario</h3>

              {response.responses && Object.entries(response.responses).map(([key, value]: [string, any]) => (
                <div key={key} className="border-b pb-3">
                  <p className="text-sm font-medium text-gray-700 mb-1 capitalize">
                    {key.replace(/_/g, ' ')}
                  </p>
                  <p className="text-gray-900">
                    {typeof value === 'boolean'
                      ? (value ? 'Sí' : 'No')
                      : value?.toString() || 'N/A'
                    }
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Actions */}
          {response.status === 'submitted' && (onApprove || onReject) && (
            <div className="flex items-center justify-end gap-3 p-6 border-t bg-gray-50">
              {onReject && (
                <button
                  onClick={() => {
                    onReject(response.id)
                    onClose()
                  }}
                  className="px-4 py-2 border border-red-300 text-red-700 rounded-md hover:bg-red-50 flex items-center gap-2"
                >
                  <XCircle size={18} />
                  Rechazar
                </button>
              )}
              {onApprove && (
                <button
                  onClick={() => {
                    onApprove(response.id)
                    onClose()
                  }}
                  className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 flex items-center gap-2"
                >
                  <CheckCircle size={18} />
                  Aprobar
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
