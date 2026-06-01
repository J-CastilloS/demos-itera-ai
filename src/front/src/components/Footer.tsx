import React from 'react'

const Footer: React.FC = () => {
  const currentYear = new Date().getFullYear()

  return (
    <footer className="bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 text-white mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="text-center">
          <p className="text-sm text-slate-400">
            © {currentYear} <span className="font-semibold text-slate-300">Itera AI</span>. Todos los derechos reservados.
          </p>
          <p className="text-xs text-slate-500 mt-2">
            Sistema de Procesamiento de Facturas con IA
          </p>
        </div>
      </div>
    </footer>
  )
}

export default Footer
