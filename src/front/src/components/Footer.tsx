import React from 'react'

const Footer: React.FC = () => {
  const currentYear = new Date().getFullYear()

  return (
    <footer className="bg-white border-t border-gray-200 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="text-center">
          <p className="text-sm text-gray-600">
            © {currentYear} Procesamiento de Facturas Inteligente • Demo
          </p>
        </div>
      </div>
    </footer>
  )
}

export default Footer
