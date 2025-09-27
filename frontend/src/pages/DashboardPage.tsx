import { useAuth } from '../hooks/useAuth'
import { DashboardCard } from '../types'
import { ArrowLeft, Calendar, Search, Download, FileText } from 'lucide-react'

// Mock data based on the design images
const mockCards: DashboardCard[] = [
  {
    id: '1',
    title: 'BPM',
    status: 'pending',
    description: 'Buenas Prácticas de Manufactura',
  },
  {
    id: '2',
    title: 'FSSC 22000',
    status: 'completed',
    description: 'Sistema de Gestión de Seguridad Alimentaria',
  },
  {
    id: '3',
    title: 'Otro',
    status: 'completed',
  },
  {
    id: '4',
    title: 'Otro',
    status: 'completed',
  },
  {
    id: '5',
    title: 'Otro',
    status: 'completed',
  },
  {
    id: '6',
    title: 'Otro',
    status: 'completed',
  },
]

const tableData = [
  {
    id: '1',
    registro: 'Limpieza y desinfección\nDiario de área de Proceso\n(Panadería)',
    estado: 'pending',
  },
  {
    id: '2',
    registro: 'Limpieza y desinfección\nProfunda de Almacenamiento\nde Materia prima',
    estado: 'completed',
  },
  {
    id: '3',
    registro: 'Limpieza y desinfección\nProfunda de Almacenamiento\nde Cobra',
    estado: 'completed',
  },
  {
    id: '4',
    registro: 'Limpieza y desinfección\nProfunda de Área de\nCocina',
    estado: 'completed',
  },
  {
    id: '5',
    registro: 'Limpieza y desinfección\nProfunda de Coffee Bar',
    estado: 'completed',
  },
  {
    id: '6',
    registro: 'Limpieza Y Desinfección\nServicios Sanitarios',
    estado: 'completed',
  },
  {
    id: '7',
    registro: 'Limpieza y desinfección de\nÁrea al público',
    estado: 'completed',
  },
]

export default function DashboardPage() {
  const { user } = useAuth()

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center space-x-4">
        <button className="p-2 hover:bg-gray-100 rounded-lg">
          <ArrowLeft size={20} className="text-gray-600" />
        </button>
        <h1 className="text-2xl font-semibold text-brand-green">
          Limpieza y desinfección
        </h1>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg p-6 shadow-sm">
        <div className="flex items-center space-x-4">
          <div className="flex-1">
            <label className="block text-sm font-medium text-gray-700 mb-2">Fecha</label>
            <div className="relative">
              <input
                type="text"
                placeholder="DD/MM/YYYY"
                className="form-input pr-10"
              />
              <Calendar size={16} className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
            </div>
          </div>
          <button className="bg-brand-green text-white px-6 py-2 rounded-lg hover:bg-brand-dark-green">
            Ir
          </button>
          
          <div className="flex-1">
            <label className="block text-sm font-medium text-gray-700 mb-2">Estado</label>
            <select className="form-input">
              <option>Selecciona Estado</option>
              <option value="pending">Pendiente</option>
              <option value="completed">Completado</option>
              <option value="in-progress">En Progreso</option>
            </select>
          </div>
          <button className="bg-brand-green text-white px-6 py-2 rounded-lg hover:bg-brand-dark-green">
            Buscar
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-3">
          {/* Table */}
          <div className="bg-white rounded-lg shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Registro
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Estado
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Acciones
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {tableData.map((item) => (
                    <tr key={item.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 text-sm text-gray-900 whitespace-pre-line">
                        {item.registro}
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`status-badge ${
                            item.estado === 'pending'
                              ? 'status-pending'
                              : 'status-completed'
                          }`}
                        >
                          {item.estado === 'pending' ? 'Pendiente' : 'Listo'}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <button className="bg-brand-green text-white px-4 py-2 rounded-lg text-sm hover:bg-brand-dark-green">
                          Ir
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Instructions */}
          <div className="bg-white rounded-lg p-6 shadow-sm">
            <h3 className="text-lg font-semibold text-brand-green mb-4">Instructivos</h3>
            <div className="space-y-3">
              <div className="p-3 bg-gray-50 rounded-lg">
                <h4 className="font-medium text-sm text-gray-900 mb-2">
                  Programa de limpieza y desinfección
                </h4>
                <div className="flex space-x-2">
                  <button className="flex items-center space-x-1 text-sm text-brand-green hover:text-brand-dark-green">
                    <FileText size={16} />
                    <span>Leer</span>
                  </button>
                  <button className="flex items-center space-x-1 text-sm text-brand-green hover:text-brand-dark-green">
                    <Download size={16} />
                    <span>Descargar</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}