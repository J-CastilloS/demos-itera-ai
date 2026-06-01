import React, { useState, useEffect } from 'react'
import { InvoiceStatistics, InvoiceDocument } from '../types'
import SpendingTrendsChart from './SpendingTrendsChart'
import VendorComparisonChart from './VendorComparisonChart'
import CurrencyBreakdownChart from './CurrencyBreakdownChart'
import ApiService from '../services/api'

interface DateRange {
  startDate: string
  endDate: string
}

interface FilterOptions {
  dateRange: DateRange
  selectedVendors: string[]
  selectedCurrencies: string[]
  minAmount: number
  maxAmount: number
}

const StatisticsDashboard: React.FC = () => {
  const [statistics, setStatistics] = useState<InvoiceStatistics | null>(null)
  const [filteredStatistics, setFilteredStatistics] = useState<InvoiceStatistics | null>(null)
  const [invoices, setInvoices] = useState<InvoiceDocument[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filters, setFilters] = useState<FilterOptions>({
    dateRange: {
      startDate: '',
      endDate: ''
    },
    selectedVendors: [],
    selectedCurrencies: [],
    minAmount: 0,
    maxAmount: 0
  })
  const [showFilters, setShowFilters] = useState(false)

  useEffect(() => {
    fetchData()
  }, [])

  useEffect(() => {
    if (statistics && invoices.length > 0) {
      applyFilters()
    }
  }, [filters, statistics, invoices])

  const fetchData = async () => {
    try {
      setLoading(true)
      setError(null)
      const [statsData, invoicesData] = await Promise.all([
        ApiService.getStatistics(),
        ApiService.getInvoices()
      ])
      setStatistics(statsData)
      setInvoices(invoicesData)
      
      // Set initial date range
      if (invoicesData.length > 0) {
        const validDates = invoicesData
          .filter(inv => inv.processedData?.invoiceDate)
          .map(inv => new Date(inv.processedData!.invoiceDate))
          .filter(date => !isNaN(date.getTime())) // Filter out invalid dates
          .sort((a, b) => a.getTime() - b.getTime())
        
        if (validDates.length > 0) {
          setFilters(prev => ({
            ...prev,
            dateRange: {
              startDate: validDates[0].toISOString().split('T')[0],
              endDate: validDates[validDates.length - 1].toISOString().split('T')[0]
            },
            maxAmount: Math.max(...invoicesData.map(inv => inv.processedData?.totalAmount || 0))
          }))
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load data')
    } finally {
      setLoading(false)
    }
  }

  const applyFilters = () => {
    if (!statistics) return

    const filteredInvoices = invoices.filter(invoice => {
      if (!invoice.processedData) return false

      const invoiceDate = new Date(invoice.processedData.invoiceDate)
      const startDate = filters.dateRange.startDate ? new Date(filters.dateRange.startDate) : null
      const endDate = filters.dateRange.endDate ? new Date(filters.dateRange.endDate) : null

      // Date range filter
      if (startDate && invoiceDate < startDate) return false
      if (endDate && invoiceDate > endDate) return false

      // Vendor filter
      if (filters.selectedVendors.length > 0 && 
          !filters.selectedVendors.includes(invoice.processedData.vendor.name)) {
        return false
      }

      // Currency filter
      if (filters.selectedCurrencies.length > 0 && 
          !filters.selectedCurrencies.includes(invoice.processedData.currency)) {
        return false
      }

      // Amount range filter
      const amount = invoice.processedData.totalAmount
      if (amount < filters.minAmount || (filters.maxAmount > 0 && amount > filters.maxAmount)) {
        return false
      }

      return true
    })

    // Recalculate statistics based on filtered invoices
    const newStats = calculateStatistics(filteredInvoices)
    setFilteredStatistics(newStats)
  }

  const calculateStatistics = (invoiceList: InvoiceDocument[]): InvoiceStatistics => {
    const validInvoices = invoiceList.filter(inv => inv.processedData)
    
    if (validInvoices.length === 0) {
      return {
        totalInvoices: 0,
        totalAmount: 0,
        averageAmount: 0,
        topVendors: [],
        monthlyTrends: [],
        currencyBreakdown: [],
        processingStats: {
          averageProcessingTime: 0,
          successRate: 0,
          totalProcessed: 0
        }
      }
    }

    const totalAmount = validInvoices.reduce((sum, inv) => sum + (inv.processedData?.totalAmount || 0), 0)
    const averageAmount = totalAmount / validInvoices.length

    // Calculate vendor summaries
    const vendorMap = new Map<string, { totalAmount: number, invoiceCount: number }>()
    validInvoices.forEach(inv => {
      const vendorName = inv.processedData!.vendor.name
      const existing = vendorMap.get(vendorName) || { totalAmount: 0, invoiceCount: 0 }
      vendorMap.set(vendorName, {
        totalAmount: existing.totalAmount + inv.processedData!.totalAmount,
        invoiceCount: existing.invoiceCount + 1
      })
    })

    const topVendors = Array.from(vendorMap.entries())
      .map(([name, data]) => ({ name, ...data }))
      .sort((a, b) => b.totalAmount - a.totalAmount)

    // Calculate monthly trends
    const monthlyMap = new Map<string, { totalAmount: number, invoiceCount: number }>()
    validInvoices.forEach(inv => {
      const date = new Date(inv.processedData!.invoiceDate)
      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
      const existing = monthlyMap.get(monthKey) || { totalAmount: 0, invoiceCount: 0 }
      monthlyMap.set(monthKey, {
        totalAmount: existing.totalAmount + inv.processedData!.totalAmount,
        invoiceCount: existing.invoiceCount + 1
      })
    })

    const monthlyTrends = Array.from(monthlyMap.entries())
      .map(([month, data]) => ({ month, ...data }))
      .sort((a, b) => a.month.localeCompare(b.month))

    // Calculate currency breakdown
    const currencyMap = new Map<string, { totalAmount: number, invoiceCount: number }>()
    validInvoices.forEach(inv => {
      const currency = inv.processedData!.currency
      const existing = currencyMap.get(currency) || { totalAmount: 0, invoiceCount: 0 }
      currencyMap.set(currency, {
        totalAmount: existing.totalAmount + inv.processedData!.totalAmount,
        invoiceCount: existing.invoiceCount + 1
      })
    })

    const currencyBreakdown = Array.from(currencyMap.entries())
      .map(([currency, data]) => ({ currency, ...data }))

    return {
      totalInvoices: validInvoices.length,
      totalAmount,
      averageAmount,
      topVendors,
      monthlyTrends,
      currencyBreakdown,
      processingStats: {
        averageProcessingTime: 2.5, // Mock value
        successRate: invoiceList.length > 0 ? validInvoices.length / invoiceList.length : 0,
        totalProcessed: invoiceList.length
      }
    }
  }

  const exportData = (format: 'csv' | 'json') => {
    const currentStats = filteredStatistics || statistics
    if (!currentStats) return

    let data: string
    let filename: string
    let mimeType: string

    if (format === 'csv') {
      // Export as CSV
      const csvRows = [
        ['Metric', 'Value'],
        ['Total Invoices', currentStats.totalInvoices.toString()],
        ['Total Amount', currentStats.totalAmount.toString()],
        ['Average Amount', currentStats.averageAmount.toString()],
        ['Success Rate', (currentStats.processingStats.successRate * 100).toFixed(2) + '%'],
        [''],
        ['Top Vendors', ''],
        ['Vendor Name', 'Total Amount', 'Invoice Count'],
        ...currentStats.topVendors.map(v => [v.name, v.totalAmount.toString(), v.invoiceCount.toString()]),
        [''],
        ['Monthly Trends', ''],
        ['Month', 'Total Amount', 'Invoice Count'],
        ...currentStats.monthlyTrends.map(m => [m.month, m.totalAmount.toString(), m.invoiceCount.toString()])
      ]
      data = csvRows.map(row => row.join(',')).join('\n')
      filename = 'invoice-statistics.csv'
      mimeType = 'text/csv'
    } else {
      // Export as JSON
      data = JSON.stringify(currentStats, null, 2)
      filename = 'invoice-statistics.json'
      mimeType = 'application/json'
    }

    const blob = new Blob([data], { type: mimeType })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = filename
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  const resetFilters = () => {
    setFilters({
      dateRange: { startDate: '', endDate: '' },
      selectedVendors: [],
      selectedCurrencies: [],
      minAmount: 0,
      maxAmount: 0
    })
  }

  const currentStats = filteredStatistics || statistics

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="text-center py-12">
        <div className="text-red-600 mb-4">{error}</div>
        <button onClick={fetchData} className="btn-primary">
          Reintentar
        </button>
      </div>
    )
  }

  if (!currentStats || currentStats.totalInvoices === 0) {
    return (
      <div className="text-center py-12">
        <h2 className="text-2xl font-semibold text-gray-900 mb-4">
          Sin Datos Disponibles
        </h2>
        <p className="text-gray-600">
          No hay facturas que coincidan con los filtros actuales o aún no se han procesado facturas.
        </p>
      </div>
    )
  }

  const availableVendors = statistics?.topVendors.map(v => v.name) || []

  return (
    <div className="space-y-6">
      {/* Header with Controls */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h1 className="text-3xl font-bold text-gray-900">Panel de Estadísticas</h1>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setShowFilters(!showFilters)}
            className="btn-secondary"
          >
            {showFilters ? 'Ocultar Filtros' : 'Mostrar Filtros'}
          </button>
          <button
            onClick={() => exportData('csv')}
            className="btn-secondary"
          >
            Exportar CSV
          </button>
          <button
            onClick={() => exportData('json')}
            className="btn-secondary"
          >
            Exportar JSON
          </button>
        </div>
      </div>

      {/* Filters Panel */}
      {showFilters && (
        <div className="card">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Filtros</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {/* Date Range */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Rango de Fechas</label>
              <div className="space-y-2">
                <input
                  type="date"
                  value={filters.dateRange.startDate}
                  onChange={(e) => setFilters(prev => ({
                    ...prev,
                    dateRange: { ...prev.dateRange, startDate: e.target.value }
                  }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <input
                  type="date"
                  value={filters.dateRange.endDate}
                  onChange={(e) => setFilters(prev => ({
                    ...prev,
                    dateRange: { ...prev.dateRange, endDate: e.target.value }
                  }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            {/* Amount Range */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Rango de Montos</label>
              <div className="space-y-2">
                <input
                  type="number"
                  placeholder="Monto Mínimo"
                  value={filters.minAmount || ''}
                  onChange={(e) => setFilters(prev => ({
                    ...prev,
                    minAmount: Number(e.target.value) || 0
                  }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <input
                  type="number"
                  placeholder="Monto Máximo"
                  value={filters.maxAmount || ''}
                  onChange={(e) => setFilters(prev => ({
                    ...prev,
                    maxAmount: Number(e.target.value) || 0
                  }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            {/* Vendors */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Proveedores</label>
              <select
                multiple
                value={filters.selectedVendors}
                onChange={(e) => {
                  const values = Array.from(e.target.selectedOptions, option => option.value)
                  setFilters(prev => ({ ...prev, selectedVendors: values }))
                }}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                size={4}
              >
                {availableVendors.map(vendor => (
                  <option key={vendor} value={vendor}>{vendor}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="mt-4 flex gap-2">
            <button onClick={resetFilters} className="btn-secondary">
              Limpiar Filtros
            </button>
            <span className="text-sm text-gray-500 self-center">
              Mostrando {currentStats.totalInvoices} de {statistics?.totalInvoices || 0} facturas
            </span>
          </div>
        </div>
      )}

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="card">
          <div className="text-sm font-medium text-gray-500">Total de Facturas</div>
          <div className="text-2xl font-bold text-gray-900">{currentStats.totalInvoices}</div>
          {filteredStatistics && (
            <div className="text-xs text-gray-400">
              de {statistics?.totalInvoices || 0} en total
            </div>
          )}
        </div>
        <div className="card">
          <div className="text-sm font-medium text-gray-500">Monto Total</div>
          <div className="text-2xl font-bold text-gray-900">
            ${currentStats.totalAmount.toLocaleString()}
          </div>
        </div>
        <div className="card">
          <div className="text-sm font-medium text-gray-500">Monto Promedio</div>
          <div className="text-2xl font-bold text-gray-900">
            ${currentStats.averageAmount.toLocaleString()}
          </div>
        </div>
        <div className="card">
          <div className="text-sm font-medium text-gray-500">Tasa de Éxito</div>
          <div className="text-2xl font-bold text-gray-900">
            {(currentStats.processingStats.successRate * 100).toFixed(1)}%
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <div className="card">
          <SpendingTrendsChart data={currentStats.monthlyTrends} height={400} />
        </div>
        <div className="card">
          <VendorComparisonChart data={currentStats.topVendors} height={400} maxVendors={10} />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card">
          <CurrencyBreakdownChart data={currentStats.currencyBreakdown} height={350} />
        </div>
        <div className="card">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Información de Procesamiento</h3>
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-sm font-medium text-gray-500">Tiempo Promedio de Procesamiento</span>
              <span className="text-lg font-semibold text-gray-900">
                {currentStats.processingStats.averageProcessingTime.toFixed(1)}s
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm font-medium text-gray-500">Total Procesadas</span>
              <span className="text-lg font-semibold text-gray-900">
                {currentStats.processingStats.totalProcessed}
              </span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-3">
              <div 
                className="bg-green-600 h-3 rounded-full transition-all duration-300" 
                style={{ width: `${currentStats.processingStats.successRate * 100}%` }}
              ></div>
            </div>
            <div className="text-center text-sm text-gray-600">
              Tasa de Éxito: {(currentStats.processingStats.successRate * 100).toFixed(1)}%
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default StatisticsDashboard