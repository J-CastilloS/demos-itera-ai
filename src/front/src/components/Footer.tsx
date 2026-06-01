import React from 'react'

const Footer: React.FC = () => {
  const currentYear = new Date().getFullYear()

  return (
    <footer className="bg-white border-t border-gray-200 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="text-center">
          <p className="text-sm text-gray-600">
            © {currentYear} <span className="font-semibold text-gray-900">Itera Process</span> • Procesamiento de Facturas Inteligente • Demo exclusiva para presentaciones a clientes
          </p>
        </div>
      </div>
    </footer>
  )
}

export default Footer
