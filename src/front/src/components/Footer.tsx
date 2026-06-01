import React from 'react'

const Footer: React.FC = () => {
  const currentYear = new Date().getFullYear()

  return (
    <footer className="bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 text-white mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col md:flex-row items-center justify-between gap-6">
          {/* Logo y Branding */}
          <div className="flex items-center gap-4">
            <div className="bg-white p-2 rounded-lg">
              <img 
                src="/itera-logo.png" 
                alt="Itera Logo" 
                className="h-10 w-auto"
              />
            </div>
            <div className="border-l border-slate-600 pl-4">
              <h3 className="text-lg font-bold bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">
                Procesador de Facturas IA
              </h3>
              <p className="text-sm text-slate-400">Powered by AWS & Claude AI</p>
            </div>
          </div>

          {/* Info y Copyright */}
          <div className="text-center md:text-right">
            <div className="flex items-center gap-2 justify-center md:justify-end mb-2">
              <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-gradient-to-r from-blue-500/20 to-cyan-500/20 text-blue-300 border border-blue-500/30">
                <svg className="w-3 h-3 mr-1.5" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M6.267 3.455a3.066 3.066 0 001.745-.723 3.066 3.066 0 013.976 0 3.066 3.066 0 001.745.723 3.066 3.066 0 012.812 2.812c.051.643.304 1.254.723 1.745a3.066 3.066 0 010 3.976 3.066 3.066 0 00-.723 1.745 3.066 3.066 0 01-2.812 2.812 3.066 3.066 0 00-1.745.723 3.066 3.066 0 01-3.976 0 3.066 3.066 0 00-1.745-.723 3.066 3.066 0 01-2.812-2.812 3.066 3.066 0 00-.723-1.745 3.066 3.066 0 010-3.976 3.066 3.066 0 00.723-1.745 3.066 3.066 0 012.812-2.812zm7.44 5.252a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
                Demo Exclusiva
              </span>
            </div>
            <p className="text-sm text-slate-400">
              © {currentYear} <span className="font-semibold text-slate-300">Itera AI</span>. Todos los derechos reservados.
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Uso exclusivo para demostraciones a clientes
            </p>
          </div>
        </div>


      </div>
    </footer>
  )
}

export default Footer
