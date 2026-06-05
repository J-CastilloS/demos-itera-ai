import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { InvoiceDocument } from '../types'
import ApiService from '../services/api'

const InvoiceList: React.FC = () => {
  const [invoices, setInvoices] = useState<InvoiceDocument[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filter, setFilter] = useState<'all' | 'pending' | 'processing' | 'completed' | 'error'>('all')
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null)
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [bulkDeleting, setBulkDeleting] = useState(false)
  const [showBulkConfirm, setShowBulkConfirm] = useState(false)

  useEffect(() => {
    fetchInvoices()
  }, [])

  // Poll for pending/processing invoices
  useEffect(() => {
    const pendingInvoices = invoices.filter(inv => inv.status === 'pending' || inv.status === 'processing')
    if (pendingInvoices.length === 0) return

    const interval = setInterval(() => {
      fetchInvoices()
    }, 3000)

    return () => clearInterval(interval)
  }, [invoices])

  const fetchInvoices = async () => {
    try {
      setLoading(true)
      setError(null)
      const invoiceList = await ApiService.getInvoices()
      setInvoices(invoiceList)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load invoices')
    } finally {
      setLoading(false)
    }
  }

  const filteredInvoices = invoices.filter(invoice => 
    filter === 'all' || invoice.status === filter
  )

  // Clear selection whenever the active filter changes
  useEffect(() => {
    setSelectedIds(new Set())
    setShowBulkConfirm(false)
  }, [filter])

  const allVisibleSelected = filteredInvoices.length > 0 && filteredInvoices.every(inv => selectedIds.has(inv.id))
  const someVisibleSelected = filteredInvoices.some(inv => selectedIds.has(inv.id))

  const getStatusBadge = (status: InvoiceDocument['status']) => {
    const baseClasses = 'px-2 py-1 text-xs font-medium rounded-full'
    switch (status) {
      case 'completed':
        return `${baseClasses} bg-green-100 text-green-800`
      case 'processing':
        return `${baseClasses} bg-blue-100 text-blue-800`
      case 'pending':
        return `${baseClasses} bg-yellow-100 text-yellow-800`
      case 'error':
        return `${baseClasses} bg-red-100 text-red-800`
      default:
        return `${baseClasses} bg-gray-100 text-gray-800`
    }
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString()
  }

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    
    if (deleteConfirm !== id) {
      setDeleteConfirm(id)
      return
    }

    try {
      setDeletingId(id)
      await ApiService.deleteInvoice(id)
      setInvoices(prev => prev.filter(inv => inv.id !== id))
      setDeleteConfirm(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al eliminar la factura')
    } finally {
      setDeletingId(null)
    }
  }

  const cancelDelete = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setDeleteConfirm(null)
  }

  const toggleSelect = (id: string, e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setSelectedIds(prev => {
      const next = new Set(prev)
      if (next.has(id)) {
        next.delete(id)
      } else {
        next.add(id)
      }
      return next
    })
  }

  const toggleSelectAll = () => {
    setSelectedIds(prev => {
      // If every visible invoice is already selected, clear the selection
      const allSelected = filteredInvoices.length > 0 && filteredInvoices.every(inv => prev.has(inv.id))
      if (allSelected) {
        return new Set()
      }
      return new Set(filteredInvoices.map(inv => inv.id))
    })
  }

  const clearSelection = () => {
    setSelectedIds(new Set())
    setShowBulkConfirm(false)
  }

  const handleBulkDelete = async () => {
    if (selectedIds.size === 0) return

    try {
      setBulkDeleting(true)
      setError(null)
      const ids = Array.from(selectedIds)
      const result = await ApiService.deleteMultipleInvoices(ids)

      const deletedSet = new Set(result.deleted)
      setInvoices(prev => prev.filter(inv => !deletedSet.has(inv.id)))

      if (result.failed.length > 0) {
        setError(`No se pudieron eliminar ${result.failed.length} de ${ids.length} factura(s).`)
      }

      setSelectedIds(new Set())
      setShowBulkConfirm(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al eliminar las facturas')
    } finally {
      setBulkDeleting(false)
    }
  }

  const getProcessingTime = (invoice: InvoiceDocument) => {
    if (!invoice.processedData?.processingDate || !invoice.uploadDate) return null
    const uploadTime = new Date(invoice.uploadDate).getTime()
    const processTime = new Date(invoice.processedData.processingDate).getTime()
    const diffMs = processTime - uploadTime
    
    if (diffMs < 1000) return 'menos de 1s'
    if (diffMs < 60000) return `${Math.round(diffMs / 1000)}s`
    return `${Math.round(diffMs / 60000)}min`
  }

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
        <button 
          onClick={fetchInvoices}
          className="btn-primary"
        >
          Reintentar
        </button>
      </div>
    )
  }

  const getStatusLabel = (status: string) => {
    const labels: Record<string, string> = {
      'all': 'Todas',
      'pending': 'Pendientes',
      'processing': 'Procesando',
      'completed': 'Completadas',
      'error': 'Con Error'
    }
    return labels[status] || status
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold text-gray-900">Facturas</h1>
        <Link to="/" className="btn-secondary">
          Volver al Panel
        </Link>
      </div>

      {/* Filter Tabs */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          {(['all', 'pending', 'processing', 'completed', 'error'] as const).map((status) => (
            <button
              key={status}
              onClick={() => setFilter(status)}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                filter === status
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              {getStatusLabel(status)}
              {status !== 'all' && (
                <span className="ml-2 bg-gray-100 text-gray-900 py-0.5 px-2 rounded-full text-xs">
                  {invoices.filter(inv => inv.status === status).length}
                </span>
              )}
            </button>
          ))}
        </nav>
      </div>

      {/* Invoice List */}
      {filteredInvoices.length === 0 ? (
        <div className="text-center py-12">
          <div className="text-gray-500 mb-4">
            {filter === 'all' ? 'No se encontraron facturas' : `No hay facturas ${getStatusLabel(filter).toLowerCase()}`}
          </div>
          <Link to="/" className="btn-primary">
            Subir tu Primera Factura
          </Link>
        </div>
      ) : (
        <div className="bg-white shadow overflow-hidden sm:rounded-md">
          {/* Selection toolbar */}
          <div className="flex items-center justify-between px-4 py-3 sm:px-6 border-b border-gray-200 bg-gray-50">
            <label className="flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={allVisibleSelected}
                ref={el => {
                  if (el) el.indeterminate = someVisibleSelected && !allVisibleSelected
                }}
                onChange={toggleSelectAll}
                className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
              />
              <span className="text-sm font-medium text-gray-700">
                {selectedIds.size > 0
                  ? `${selectedIds.size} seleccionada(s)`
                  : 'Seleccionar todas'}
              </span>
            </label>

            {selectedIds.size > 0 && (
              <div className="flex items-center gap-2">
                {showBulkConfirm ? (
                  <>
                    <span className="text-sm text-gray-600">
                      ¿Eliminar {selectedIds.size} factura(s)?
                    </span>
                    <button
                      onClick={handleBulkDelete}
                      disabled={bulkDeleting}
                      className="px-3 py-1.5 text-sm bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors disabled:opacity-50"
                    >
                      {bulkDeleting ? 'Eliminando...' : 'Confirmar'}
                    </button>
                    <button
                      onClick={() => setShowBulkConfirm(false)}
                      disabled={bulkDeleting}
                      className="btn-secondary py-1.5 px-3 text-sm"
                    >
                      Cancelar
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      onClick={clearSelection}
                      className="btn-secondary py-1.5 px-3 text-sm"
                    >
                      Limpiar
                    </button>
                    <button
                      onClick={() => setShowBulkConfirm(true)}
                      className="px-3 py-1.5 text-sm bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors inline-flex items-center gap-1.5"
                    >
                      <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                      Eliminar seleccionadas
                    </button>
                  </>
                )}
              </div>
            )}
          </div>

          <ul className="divide-y divide-gray-200">
            {filteredInvoices.map((invoice) => (
              <li key={invoice.id}>
                <div className="flex items-center hover:bg-gray-50">
                  <div className="pl-4 sm:pl-6 flex-shrink-0">
                    <input
                      type="checkbox"
                      checked={selectedIds.has(invoice.id)}
                      onChange={() => {}}
                      onClick={(e) => toggleSelect(invoice.id, e)}
                      className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                    />
                  </div>
                  <Link
                    to={`/invoices/${invoice.id}`}
                    className="block flex-1 px-4 py-4 sm:px-6"
                  >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center">
                      <div className="flex-shrink-0">
                        {(invoice.status === 'pending' || invoice.status === 'processing') ? (
                          <div className="h-10 w-10 rounded-full bg-blue-100 flex items-center justify-center">
                            <div className="animate-spin rounded-full h-6 w-6 border-2 border-blue-600 border-t-transparent"></div>
                          </div>
                        ) : (
                          <div className={`h-10 w-10 rounded-full flex items-center justify-center ${
                            invoice.status === 'completed' ? 'bg-green-100' : 
                            invoice.status === 'error' ? 'bg-red-100' : 'bg-gray-300'
                          }`}>
                            {invoice.status === 'completed' ? (
                              <svg className="h-6 w-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                              </svg>
                            ) : invoice.status === 'error' ? (
                              <svg className="h-6 w-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                              </svg>
                            ) : (
                              <span className="text-sm font-medium text-gray-700">
                                {invoice.filename.charAt(0).toUpperCase()}
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                      <div className="ml-4">
                        <div className="text-sm font-medium text-gray-900">
                          {invoice.filename}
                        </div>
                        <div className="text-sm text-gray-500">
                          Subido el {formatDate(invoice.uploadDate)}
                          {invoice.status === 'completed' && getProcessingTime(invoice) && (
                            <span className="ml-2 text-green-600">• Procesado en {getProcessingTime(invoice)}</span>
                          )}
                        </div>
                        {(invoice.status === 'pending' || invoice.status === 'processing') && (
                          <div className="text-sm text-blue-600 flex items-center gap-1">
                            <span className="animate-pulse">●</span> Procesando documento...
                          </div>
                        )}
                        {invoice.processedData && invoice.status === 'completed' && (
                          <div className="text-sm text-gray-500">
                            {invoice.processedData.vendor?.name || 'Proveedor no identificado'} • 
                            ${(invoice.processedData.totalAmount || 0).toLocaleString()}
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <span className={getStatusBadge(invoice.status)}>
                        {getStatusLabel(invoice.status)}
                      </span>
                      
                      {/* Delete button */}
                      {deleteConfirm === invoice.id ? (
                        <div className="flex items-center gap-1">
                          <button
                            onClick={(e) => handleDelete(invoice.id, e)}
                            disabled={deletingId === invoice.id}
                            className="px-2 py-1 text-xs bg-red-600 text-white rounded hover:bg-red-700 disabled:opacity-50"
                          >
                            {deletingId === invoice.id ? '...' : 'Confirmar'}
                          </button>
                          <button
                            onClick={cancelDelete}
                            className="px-2 py-1 text-xs bg-gray-300 text-gray-700 rounded hover:bg-gray-400"
                          >
                            Cancelar
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={(e) => handleDelete(invoice.id, e)}
                          className="p-1 text-gray-400 hover:text-red-600 transition-colors"
                          title="Eliminar factura"
                        >
                          <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                        </button>
                      )}
                      
                      <svg className="h-5 w-5 text-gray-400" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" />
                      </svg>
                    </div>
                  </div>
                  {invoice.errorMessage && (
                    <div className="mt-2 text-sm text-red-600">
                      Error: {invoice.errorMessage}
                    </div>
                  )}
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}

export default InvoiceList