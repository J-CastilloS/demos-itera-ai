import React from 'react'

const Footer: React.FC = () => {
  const currentYear = new Date().getFullYear()

  return (
    <footer className="bg-white border-t border-gray-200 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col items-center space-y-4">
          {/* Título y descripción */}
          <div className="text-center">
            <h3 className="text-lg font-semibold text-gray-900 mb-1">
              Procesamiento de Facturas Inteligente
            </h3>
            <p className="text-sm text-gray-600">
              Extracción automática de datos con IA • Análisis en tiempo real • Gestión eficiente
            </p>
          </div>

          {/* Divider */}
          <div className="w-24 h-px bg-gradient-to-r from-transparent via-gray-300 to-transparent"></div>

          {/* Copyright y demo info */}
          <div className="text-center space-y-1">
            <p className="text-sm text-gray-600">
              © {currentYear} <span className="font-semibold text-gray-900">Itera AI</span>. Todos los derechos reservados.
            </p>
            <p className="text-xs text-gray-500">
              Demo exclusiva para presentaciones a clientes
            </p>
          </div>
        </div>
      </div>
    </footer>
  )
}

export default Footer
