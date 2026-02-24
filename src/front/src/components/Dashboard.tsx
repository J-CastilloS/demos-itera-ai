import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { InvoiceStatistics, InvoiceDocument } from '../types'
import FileUpload from './FileUpload'
import ApiService from '../services/api'

const Dashboard: React.FC = () => {
  const [statistics, setStatistics] = useState<InvoiceStatistics | null>(null)
  const [recentInvoices, setRecentInvoices] = useState<InvoiceDocument[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      setLoading(true)
      setError(null)
      const [stats, invoices] = await Promise.all([
        ApiService.getStatistics(),
        ApiService.getInvoices()
      ])
      setStatistics(stats)
      // Get last 5 invoices
      setRecentInvoices(invoices.slice(0, 5))
    } catch (err) {
      console.error('Error fetching data:', err)
      setError(err instanceof Error ? err.message : 'Failed to load data')
    } finally {
      setLoading(false)
    }
  }

  const formatCurrency = (amount: number, currency: string = 'USD') => {
    return new Intl.NumberFormat('es-ES', {
      style: 'currency',
      currency: currency
    }).format(amount)
  }

  const formatCurrencyMixed = (invoices: InvoiceDocument[]) => {
    // Group by currency
    const byCurrency: Record<string, number> = {}
    invoices.forEach(inv => {
      if (inv.processedData && inv.status === 'completed') {
        const currency = inv.processedData.currency || 'USD'
        byCurrency[currency] = (byCurrency[currency] || 0) + inv.processedData.totalAmount
      }
    })

    // Get the most common currency
    const currencies = Object.entries(byCurrency).sort((a, b) => b[1] - a[1])
    if (currencies.length === 0) return { amount: 0, currency: 'USD', display: '$0.00' }
    
    const [mainCurrency, mainAmount] = currencies[0]
    
    // If there's only one currency, show it normally
    if (currencies.length === 1) {
      return {
        amount: mainAmount,
        currency: mainCurrency,
        display: formatCurrency(mainAmount, mainCurrency)
      }
    }
    
    // If there are multiple currencies, show the main one with a note
    return {
      amount: mainAmount,
      currency: mainCurrency,
      display: formatCurrency(mainAmount, mainCurrency),
      hasMultiple: true,
      others: currencies.slice(1).map(([curr, amt]) => `${formatCurrency(amt, curr)}`)
    }
  }

  const formatDate = (dateString: string) => {
    if (!dateString) return '-'
    return new Date(dateString).toLocaleDateString('es-ES', {
      day: '2-digit',
      month: 'short'
    })
  }

  const getStatusBadge = (status: string) => {
    const styles: Record<string, string> = {
      completed: 'bg-green-100 text-green-800',
      processing: 'bg-blue-100 text-blue-800',
      pending: 'bg-yellow-100 text-yellow-800',
      error: 'bg-red-100 text-red-800'
    }
    const labels: Record<string, string> = {
      completed: 'Completada',
      processing: 'Procesando',
      pending: 'Pendiente',
      error: 'Error'
    }
    return (
      <span className={`px-2 py-1 text-xs font-medium rounded-full ${styles[status] || 'bg-gray-100 text-gray-800'}`}>
        {labels[status] || status}
      </span>
    )
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex justify-center items-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Cargando...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex justify-center items-center">
        <div className="text-center bg-white p-8 rounded-lg shadow-md max-w-md">
          <div className="text-red-600 mb-4 text-lg font-semibold">Error de Conexión</div>
          <p className="text-gray-600 mb-6">{error}</p>
          <button 
            onClick={fetchData}
            className="bg-blue-600 text-white px-6 py-2 rounded hover:bg-blue-700 transition-colors"
          >
            Reintentar
          </button>
        </div>
      </div>
    )
  }

  if (!statistics || statistics.totalInvoices === 0) {
    return (
      <div className="text-center py-12">
        <div className="max-w-md mx-auto">
          <h2 className="text-2xl font-semibold text-gray-900 mb-4">
            Bienvenido al Sistema de Procesamiento de Facturas
          </h2>
          <p className="text-gray-600 mb-8">
            Comienza subiendo tu primera factura usando el botón de abajo.
          </p>
          <FileUpload onUploadSuccess={fetchData} />
          <div className="mt-6 text-sm text-gray-500">
            <p>Formatos soportados: PDF, PNG, JPG, JPEG</p>
          </div>
        </div>
      </div>
    )
  }

  const totalAmountInfo = formatCurrencyMixed(recentInvoices)
  const avgAmountInfo = formatCurrencyMixed(recentInvoices.map(inv => ({
    ...inv,
    processedData: inv.processedData ? {
      ...inv.processedData,
      totalAmount: inv.processedData.totalAmount / Math.max(recentInvoices.filter(i => i.status === 'completed').length, 1)
    } : undefined
  })))

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold text-gray-900">Panel Principal</h1>
        <div className="flex gap-2">
          <Link to="/statistics" className="btn-secondary">
            Ver Estadísticas
          </Link>
          <Link to="/invoices" className="btn-primary">
            Ver Facturas
          </Link>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="card bg-gradient-to-br from-blue-500 to-blue-600 text-white">
          <div className="text-sm opacity-90">Total Facturas</div>
          <div className="text-3xl font-bold">{statistics.totalInvoices}</div>
        </div>
        <div className="card bg-gradient-to-br from-green-500 to-green-600 text-white">
          <div className="text-sm opacity-90">Monto Total</div>
          <div className="text-2xl font-bold">{totalAmountInfo.display}</div>
          {totalAmountInfo.hasMultiple && (
            <div className="text-xs opacity-75 mt-1">+ {totalAmountInfo.others?.join(', ')}</div>
          )}
        </div>
        <div className="card bg-gradient-to-br from-purple-500 to-purple-600 text-white">
          <div className="text-sm opacity-90">Promedio</div>
          <div className="text-2xl font-bold">{avgAmountInfo.display}</div>
        </div>
        <div className="card bg-gradient-to-br from-orange-500 to-orange-600 text-white">
          <div className="text-sm opacity-90">Tasa de Éxito</div>
          <div className="text-3xl font-bold">{(statistics.processingStats.successRate * 100).toFixed(0)}%</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Invoices */}
        <div className="card">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-medium text-gray-900">Facturas Recientes</h3>
            <Link to="/invoices" className="text-sm text-blue-600 hover:underline">Ver todas →</Link>
          </div>
          {recentInvoices.length > 0 ? (
            <div className="space-y-3">
              {recentInvoices.map((invoice) => (
                <Link 
                  key={invoice.id} 
                  to={`/invoices/${invoice.id}`}
                  className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                >
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium text-gray-900 truncate">{invoice.filename}</div>
                    <div className="text-xs text-gray-500">
                      {invoice.processedData?.vendor?.name || 'Sin proveedor'} • {formatDate(invoice.uploadDate)}
                    </div>
                  </div>
                  <div className="flex items-center gap-3 ml-4">
                    <div className="text-sm font-semibold text-gray-900">
                      {invoice.processedData ? formatCurrency(invoice.processedData.totalAmount, invoice.processedData.currency) : '-'}
                    </div>
                    {getStatusBadge(invoice.status)}
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <p className="text-gray-500 text-center py-4">No hay facturas recientes</p>
          )}
        </div>

        {/* Upload Section */}
        <div className="card">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Subir Nueva Factura</h3>
          <FileUpload onUploadSuccess={fetchData} />
        </div>
      </div>

      {/* Top Vendors Quick View */}
      {statistics.topVendors.length > 0 && (
        <div className="card">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-medium text-gray-900">Principales Proveedores</h3>
            <Link to="/statistics" className="text-sm text-blue-600 hover:underline">Ver detalles →</Link>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
            {statistics.topVendors.slice(0, 5).map((vendor, index) => (
              <div key={vendor.name} className="text-center p-3 bg-gray-50 rounded-lg">
                <div className="text-2xl font-bold text-gray-400 mb-1">#{index + 1}</div>
                <div className="text-sm font-medium text-gray-900 truncate" title={vendor.name}>{vendor.name}</div>
                <div className="text-xs text-gray-500">{vendor.invoiceCount} facturas</div>
                <div className="text-sm font-semibold text-green-600">{formatCurrency(vendor.totalAmount, 'USD')}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

export default Dashboard