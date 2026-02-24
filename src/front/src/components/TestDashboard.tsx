import React from 'react'

const TestDashboard: React.FC = () => {
  return (
    <div className="p-8">
      <h1 className="text-3xl font-bold text-gray-900 mb-6">
        Sistema de Procesamiento de Facturas
      </h1>
      <div className="bg-white rounded-lg shadow p-6">
        <p className="text-lg text-gray-700">
          ¡La aplicación está funcionando correctamente!
        </p>
        <div className="mt-4">
          <button className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700">
            Botón de Prueba
          </button>
        </div>
      </div>
    </div>
  )
}

export default TestDashboard