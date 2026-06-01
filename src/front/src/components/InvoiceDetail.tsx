import React, { useState, useEffect } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { InvoiceDocument } from '../types'
import ApiService from '../services/api'

const InvoiceDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [invoice, setInvoice] = useState<InvoiceDocument | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showPreview, setShowPreview] = useState(true)
  const [previewData, setPreviewData] = useState<string | null>(null)
  const [loadingPreview, setLoadingPreview] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [deleteConfirm, setDeleteConfirm] = useState(false)

  useEffect(() => {
    if (id) {
      fetchInvoice(id)
    }
  }, [id])

  useEffect(() => {
    if (invoice && (invoice.status === 'pending' || invoice.status === 'processing')) {
      let cleanup: (() => void) | undefined

      const setupPolling = async () => {
        cleanup = await ApiService.pollInvoiceStatus(invoice.id, (updatedInvoice) => {
          setInvoice(updatedInvoice)
        })
      }

      setupPolling()

      return () => {
        if (cleanup) {
          cleanup()
        }
      }
    }
  }, [invoice?.id, invoice?.status])

  const fetchInvoice = async (invoiceId: string) => {
    try {
      setLoading(true)
      setError(null)
      const invoiceData = await ApiService.getInvoice(invoiceId)
      setInvoice(invoiceData)
      
      // Load preview for completed or error status
      if (invoiceData.status === 'completed' || invoiceData.status === 'error') {
        loadPreview(invoiceId)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cargar los detalles de la factura')
    } finally {
      setLoading(false)
    }
  }

  const loadPreview = async (invoiceId: string) => {
    try {
      setLoadingPreview(true)
      const preview = await ApiService.getInvoicePreview(invoiceId)
      setPreviewData(preview)
    } catch (err) {
      // Silently hide preview section if not available
      setShowPreview(false)
    } finally {
      setLoadingPreview(false)
    }
  }

  const handleDelete = async () => {
    if (!invoice) return
    
    if (!deleteConfirm) {
      setDeleteConfirm(true)
      return
    }

    try {
      setDeleting(true)
      await ApiService.deleteInvoice(invoice.id)
      navigate('/invoices')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al eliminar la factura')
      setDeleting(false)
      setDeleteConfirm(false)
    }
  }

  const getProcessingTime = () => {
    if (!invoice?.processedData?.processingDate || !invoice?.uploadDate) return null
    const uploadTime = new Date(invoice.uploadDate).getTime()
    const processTime = new Date(invoice.processedData.processingDate).getTime()
    const diffMs = processTime - uploadTime
    
    if (diffMs < 1000) return 'menos de 1 segundo'
    if (diffMs < 60000) return `${Math.round(diffMs / 1000)} segundos`
    return `${Math.round(diffMs / 60000)} minutos`
  }

  const getStatusBadge = (status: InvoiceDocument['status']) => {
    const baseClasses = 'px-3 py-1 text-sm font-medium rounded-full'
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

  const getStatusLabel = (status: string) => {
    const labels: Record<string, string> = {
      'pending': 'Pendiente',
      'processing': 'Procesando',
      'completed': 'Completada',
      'error': 'Error'
    }
    return labels[status] || status
  }

  const formatDate = (dateString: string) => {
    if (!dateString) return 'No disponible'
    return new Date(dateString).toLocaleDateString('es-ES', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    })
  }

  const formatCurrency = (amount: number, currency: string = 'USD') => {
    if (amount === undefined || amount === null) return 'No disponible'
    return new Intl.NumberFormat('es-ES', {
      style: 'currency',
      currency: currency
    }).format(amount)
  }

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 0.9) return 'text-green-600'
    if (confidence >= 0.7) return 'text-yellow-600'
    return 'text-red-600'
  }

  const getConfidenceLabel = (confidence: number) => {
    if (confidence >= 0.9) return 'Alta'
    if (confidence >= 0.7) return 'Media'
    return 'Baja'
  }

  const generateAISummary = (data: InvoiceDocument['processedData']) => {
    if (!data) return null
    
    const vendorName = data.vendor?.name || null
    const customerName = data.customer?.name || null
    const totalAmount = data.totalAmount || 0
    const currency = data.currency || 'USD'
    const invoiceDate = data.invoiceDate ? new Date(data.invoiceDate) : null
    const dueDate = data.dueDate ? new Date(data.dueDate) : null
    const itemCount = data.lineItems?.length || 0
    const taxAmount = data.taxAmount || 0
    const subtotal = data.subtotal || 0
    const invoiceNumber = data.invoiceNumber || null
    
    // Calculate insights
    const taxRate = subtotal > 0 ? (taxAmount / subtotal) * 100 : 0
    const today = new Date()
    const daysUntilDue = dueDate ? Math.ceil((dueDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)) : null
    
    // Find the most expensive line item
    const mostExpensiveItem = data.lineItems?.reduce((max, item) => 
      (item.totalPrice || 0) > (max?.totalPrice || 0) ? item : max, data.lineItems?.[0])
    const topItemPercent = mostExpensiveItem && totalAmount > 0 
      ? Math.round((mostExpensiveItem.totalPrice || 0) / totalAmount * 100)
      : null
    
    // Format date naturally
    const formatDateNatural = (date: Date) => {
      const monthNames = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 
                         'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
      return `${date.getDate()} de ${monthNames[date.getMonth()]} de ${date.getFullYear()}`
    }
    
    // Build a completely natural paragraph
    const parts: string[] = []
    
    // Opening sentence - the core transaction
    if (vendorName && customerName) {
      parts.push(`Esta factura${invoiceNumber ? ` (${invoiceNumber})` : ''} corresponde a una transacción entre ${vendorName} como proveedor y ${customerName} como cliente`)
    } else if (vendorName) {
      parts.push(`${vendorName} emitió esta factura${invoiceNumber ? ` con número ${invoiceNumber}` : ''}`)
    } else if (customerName) {
      parts.push(`Esta factura está dirigida a ${customerName}`)
    } else {
      parts.push(`Se procesó un documento de factura`)
    }
    
    // Amount and date in same sentence
    if (invoiceDate) {
      parts[0] += `, con fecha del ${formatDateNatural(invoiceDate)}, por un monto total de ${formatCurrency(totalAmount, currency)}`
    } else {
      parts[0] += ` por un monto total de ${formatCurrency(totalAmount, currency)}`
    }
    
    // Tax breakdown naturally
    if (taxAmount > 0 && taxRate > 0) {
      parts[0] += `, de los cuales ${formatCurrency(taxAmount, currency)} corresponden a impuestos (${taxRate.toFixed(0)}%)`
    }
    parts[0] += '.'
    
    // Second sentence - line items and main cost driver
    if (itemCount > 0) {
      let itemSentence = `El documento incluye ${itemCount} ${itemCount === 1 ? 'concepto' : 'conceptos'}`
      if (mostExpensiveItem && topItemPercent && topItemPercent > 40 && itemCount > 1) {
        const itemDesc = mostExpensiveItem.description?.substring(0, 40) || 'el concepto principal'
        itemSentence += `, siendo "${itemDesc}" el de mayor peso con el ${topItemPercent}% del total`
      }
      itemSentence += '.'
      parts.push(itemSentence)
    }
    
    // Third sentence - payment status (only if relevant)
    if (daysUntilDue !== null) {
      if (daysUntilDue < 0) {
        parts.push(`⚠️ Atención: esta factura venció hace ${Math.abs(daysUntilDue)} días y requiere acción inmediata.`)
      } else if (daysUntilDue === 0) {
        parts.push(`⏰ Importante: el vencimiento es hoy, se recomienda procesar el pago cuanto antes.`)
      } else if (daysUntilDue <= 7) {
        parts.push(`El plazo de pago vence en ${daysUntilDue} días (${formatDateNatural(dueDate!)}), conviene tenerlo presente.`)
      }
    }
    
    // Warning if missing critical data
    if (!vendorName && !customerName) {
      parts.push(`Nota: no se logró identificar claramente al proveedor ni al cliente en este documento.`)
    }
    
    return parts.join(' ')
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
        <Link to="/invoices" className="btn-primary">
          Volver a Facturas
        </Link>
      </div>
    )
  }

  if (!invoice) {
    return (
      <div className="text-center py-12">
        <div className="text-gray-500 mb-4">Factura no encontrada</div>
        <Link to="/invoices" className="btn-primary">
          Volver a Facturas
        </Link>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">{invoice.filename}</h1>
          <p className="text-gray-500">Subido el {formatDate(invoice.uploadDate)}</p>
          {invoice.status === 'completed' && getProcessingTime() && (
            <p className="text-green-600 text-sm">✓ Procesado en {getProcessingTime()}</p>
          )}
        </div>
        <div className="flex items-center space-x-4">
          <span className={getStatusBadge(invoice.status)}>
            {getStatusLabel(invoice.status)}
          </span>
          {(previewData || loadingPreview) && (
            <button
              onClick={() => setShowPreview(!showPreview)}
              className="btn-secondary"
            >
              {showPreview ? 'Ocultar Preview' : 'Ver Documento'}
            </button>
          )}
          
          {/* Delete button */}
          {deleteConfirm ? (
            <div className="flex items-center gap-2">
              <button
                onClick={handleDelete}
                disabled={deleting}
                className="px-3 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 disabled:opacity-50 text-sm"
              >
                {deleting ? 'Eliminando...' : '¿Confirmar?'}
              </button>
              <button
                onClick={() => setDeleteConfirm(false)}
                className="px-3 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400 text-sm"
              >
                Cancelar
              </button>
            </div>
          ) : (
            <button
              onClick={handleDelete}
              className="btn-secondary flex items-center gap-2 text-red-600 hover:text-red-700 hover:bg-red-50"
              title="Eliminar factura"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
              Eliminar
            </button>
          )}
          
          <Link to="/invoices" className="btn-secondary">
            Volver a Facturas
          </Link>
        </div>
      </div>

      {/* Document Preview */}
      {showPreview && (
        <div className="card">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Vista Previa del Documento</h3>
          {loadingPreview ? (
            <div className="flex justify-center items-center h-64">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            </div>
          ) : previewData ? (
            <div className="border rounded-lg overflow-auto bg-gray-100" style={{ maxHeight: '800px' }}>
              {invoice.filename.toLowerCase().endsWith('.pdf') ? (
                <iframe
                  src={previewData}
                  title="Vista previa de la factura"
                  className="w-full"
                  style={{ minHeight: '800px', border: 'none' }}
                  onError={() => setShowPreview(false)}
                />
              ) : (
                <img
                  src={previewData}
                  alt="Vista previa de la factura"
                  className="w-full h-auto"
                  style={{ maxWidth: '100%', height: 'auto' }}
                  onError={() => setShowPreview(false)}
                />
              )}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">
              <svg className="w-16 h-16 mx-auto mb-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              <p>Vista previa no disponible</p>
            </div>
          )}
        </div>
      )}

      {/* Error Message */}
      {invoice.errorMessage && (
        <div className="bg-red-50 border border-red-200 rounded-md p-4">
          <div className="text-red-800">
            <strong>Error:</strong> {invoice.errorMessage}
          </div>
        </div>
      )}

      {/* Processing Status */}
      {(invoice.status === 'processing' || invoice.status === 'pending') && (
        <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-lg p-6">
          <div className="flex items-center justify-center">
            <div className="text-center">
              <div className="relative mx-auto w-16 h-16 mb-4">
                <div className="absolute inset-0 rounded-full border-4 border-blue-200"></div>
                <div className="absolute inset-0 rounded-full border-4 border-blue-600 border-t-transparent animate-spin"></div>
                <div className="absolute inset-2 rounded-full bg-blue-100 flex items-center justify-center">
                  <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                </div>
              </div>
              <h3 className="text-lg font-medium text-blue-900 mb-1">
                {invoice.status === 'pending' ? 'En cola de procesamiento' : 'Analizando documento'}
              </h3>
              <p className="text-blue-700 text-sm mb-2">
                {invoice.status === 'pending' 
                  ? 'Tu factura está esperando ser procesada...'
                  : 'Extrayendo información con IA...'}
              </p>
              <div className="flex items-center justify-center gap-1 text-blue-600">
                <span className="animate-bounce delay-0">●</span>
                <span className="animate-bounce delay-100">●</span>
                <span className="animate-bounce delay-200">●</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Error Status - Simplified Processing Summary */}
      {invoice.status === 'error' && (
        <div className="card bg-gradient-to-r from-red-50 to-orange-50">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Resumen del Procesamiento</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <dt className="text-sm font-medium text-gray-500">Método de Extracción</dt>
              <dd className="text-lg font-semibold text-gray-900">
                Textract
              </dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-gray-500">Nivel de Confianza</dt>
              <dd className="text-lg font-semibold text-red-600">
                No disponible
              </dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-gray-500">Fecha de Procesamiento</dt>
              <dd className="text-lg font-semibold text-gray-900">
                No disponible
              </dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-gray-500">Monto Total</dt>
              <dd className="text-lg font-semibold text-gray-500">
                0,00 US$
              </dd>
            </div>
          </div>
        </div>
      )}

      {/* AI Summary for errors */}
      {invoice.status === 'error' && invoice.errorMessage && (
        <div className="card bg-gradient-to-r from-red-50 to-orange-50 border-l-4 border-red-400">
          <div className="flex items-start gap-3">
            <div className="flex-shrink-0">
              <svg className="w-6 h-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
            <div>
              <h3 className="text-lg font-medium text-gray-900 mb-2">Análisis de IA</h3>
              <p className="text-gray-700 leading-relaxed">
                {invoice.errorMessage}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Invoice Data - Only show if status is completed */}
      {invoice.processedData && invoice.status === 'completed' && (
        <>
          {/* Processing Summary Card */}
          <div className="card bg-gradient-to-r from-blue-50 to-indigo-50">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Resumen del Procesamiento</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div>
                <dt className="text-sm font-medium text-gray-500">Método de Extracción</dt>
                <dd className="text-lg font-semibold text-gray-900 capitalize">
                  {invoice.processedData.extractionMethod || 'No disponible'}
                </dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-gray-500">Nivel de Confianza</dt>
                <dd className={`text-lg font-semibold ${getConfidenceColor(invoice.processedData.confidence > 1 ? invoice.processedData.confidence / 100 : invoice.processedData.confidence)}`}>
                  {invoice.processedData.confidence 
                    ? `${invoice.processedData.confidence > 1 ? invoice.processedData.confidence.toFixed(1) : (invoice.processedData.confidence * 100).toFixed(1)}% (${getConfidenceLabel(invoice.processedData.confidence > 1 ? invoice.processedData.confidence / 100 : invoice.processedData.confidence)})`
                    : 'No disponible'}
                </dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-gray-500">Fecha de Procesamiento</dt>
                <dd className="text-lg font-semibold text-gray-900">
                  {formatDate(invoice.processedData.processingDate)}
                </dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-gray-500">Monto Total</dt>
                <dd className="text-lg font-semibold text-green-600">
                  {formatCurrency(invoice.processedData.totalAmount, invoice.processedData.currency)}
                </dd>
              </div>
            </div>
          </div>

          {/* AI Summary Card */}
          <div className="card bg-gradient-to-r from-purple-50 to-pink-50 border-l-4 border-purple-400">
            <div className="flex items-start gap-3">
              <div className="flex-shrink-0">
                <svg className="w-6 h-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                </svg>
              </div>
              <div>
                <h3 className="text-lg font-medium text-gray-900 mb-2">Análisis de IA</h3>
                <p className="text-gray-700 leading-relaxed">
                  {generateAISummary(invoice.processedData)}
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Invoice Information */}
            <div className="card">
              <h3 className="text-lg font-medium text-gray-900 mb-4">Información de la Factura</h3>
              <dl className="space-y-3">
                <div className="flex justify-between">
                  <dt className="text-sm font-medium text-gray-500">Número de Factura</dt>
                  <dd className="text-sm text-gray-900 font-mono">{invoice.processedData.invoiceNumber || 'No detectado'}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-sm font-medium text-gray-500">Fecha de Factura</dt>
                  <dd className="text-sm text-gray-900">{formatDate(invoice.processedData.invoiceDate)}</dd>
                </div>
                {invoice.processedData.dueDate && (
                  <div className="flex justify-between">
                    <dt className="text-sm font-medium text-gray-500">Fecha de Vencimiento</dt>
                    <dd className="text-sm text-gray-900">{formatDate(invoice.processedData.dueDate)}</dd>
                  </div>
                )}
                <div className="flex justify-between">
                  <dt className="text-sm font-medium text-gray-500">Moneda</dt>
                  <dd className="text-sm text-gray-900">{invoice.processedData.currency || 'No detectada'}</dd>
                </div>
              </dl>
            </div>

            {/* Vendor Information */}
            <div className="card">
              <h3 className="text-lg font-medium text-gray-900 mb-4">Información del Proveedor</h3>
              <dl className="space-y-3">
                <div>
                  <dt className="text-sm font-medium text-gray-500">Nombre</dt>
                  <dd className="text-sm text-gray-900 font-semibold">{invoice.processedData.vendor?.name || 'No detectado'}</dd>
                </div>
                <div>
                  <dt className="text-sm font-medium text-gray-500">Dirección</dt>
                  <dd className="text-sm text-gray-900 whitespace-pre-line">{invoice.processedData.vendor?.address || 'No detectada'}</dd>
                </div>
                {invoice.processedData.vendor?.taxId && (
                  <div>
                    <dt className="text-sm font-medium text-gray-500">NIF/CIF</dt>
                    <dd className="text-sm text-gray-900 font-mono">{invoice.processedData.vendor.taxId}</dd>
                  </div>
                )}
                {invoice.processedData.vendor?.phone && (
                  <div>
                    <dt className="text-sm font-medium text-gray-500">Teléfono</dt>
                    <dd className="text-sm text-gray-900">{invoice.processedData.vendor.phone}</dd>
                  </div>
                )}
                {invoice.processedData.vendor?.email && (
                  <div>
                    <dt className="text-sm font-medium text-gray-500">Email</dt>
                    <dd className="text-sm text-gray-900">{invoice.processedData.vendor.email}</dd>
                  </div>
                )}
              </dl>
            </div>

            {/* Customer Information */}
            <div className="card">
              <h3 className="text-lg font-medium text-gray-900 mb-4">Información del Cliente</h3>
              <dl className="space-y-3">
                <div>
                  <dt className="text-sm font-medium text-gray-500">Nombre</dt>
                  <dd className="text-sm text-gray-900 font-semibold">{invoice.processedData.customer?.name || 'No detectado'}</dd>
                </div>
                <div>
                  <dt className="text-sm font-medium text-gray-500">Dirección</dt>
                  <dd className="text-sm text-gray-900 whitespace-pre-line">{invoice.processedData.customer?.address || 'No detectada'}</dd>
                </div>
                {invoice.processedData.customer?.taxId && (
                  <div>
                    <dt className="text-sm font-medium text-gray-500">NIF/CIF</dt>
                    <dd className="text-sm text-gray-900 font-mono">{invoice.processedData.customer.taxId}</dd>
                  </div>
                )}
              </dl>
            </div>

            {/* Financial Summary */}
            <div className="card">
              <h3 className="text-lg font-medium text-gray-900 mb-4">Resumen Financiero</h3>
              <dl className="space-y-3">
                <div className="flex justify-between">
                  <dt className="text-sm font-medium text-gray-500">Subtotal</dt>
                  <dd className="text-sm text-gray-900">{formatCurrency(invoice.processedData.subtotal, invoice.processedData.currency)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-sm font-medium text-gray-500">Impuestos</dt>
                  <dd className="text-sm text-gray-900">{formatCurrency(invoice.processedData.taxAmount, invoice.processedData.currency)}</dd>
                </div>
                {invoice.processedData.discountAmount && invoice.processedData.discountAmount > 0 && (
                  <div className="flex justify-between">
                    <dt className="text-sm font-medium text-gray-500">Descuento</dt>
                    <dd className="text-sm text-red-600">-{formatCurrency(invoice.processedData.discountAmount, invoice.processedData.currency)}</dd>
                  </div>
                )}
                <div className="border-t pt-3 flex justify-between">
                  <dt className="text-base font-bold text-gray-900">Total</dt>
                  <dd className="text-xl font-bold text-green-600">{formatCurrency(invoice.processedData.totalAmount, invoice.processedData.currency)}</dd>
                </div>
              </dl>
            </div>
          </div>

          {/* Line Items */}
          {invoice.processedData.lineItems && invoice.processedData.lineItems.length > 0 && (
            <div className="card">
              <h3 className="text-lg font-medium text-gray-900 mb-4">
                Líneas de Detalle ({invoice.processedData.lineItems.length} items)
              </h3>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        #
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Descripción
                      </th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Cantidad
                      </th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Precio Unitario
                      </th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Total
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {invoice.processedData.lineItems.map((item, index) => (
                      <tr key={index} className={index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {index + 1}
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-900">
                          {item.description || 'Sin descripción'}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 text-right">
                          {item.quantity || '-'}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 text-right">
                          {item.unitPrice ? formatCurrency(item.unitPrice, invoice.processedData?.currency) : '-'}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 text-right">
                          {item.totalPrice ? formatCurrency(item.totalPrice, invoice.processedData?.currency) : '-'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot className="bg-gray-50">
                    <tr className="border-t-2 border-gray-300">
                      <td colSpan={4} className="px-6 py-3 text-right text-sm font-semibold text-gray-700">
                        Subtotal (Items):
                      </td>
                      <td className="px-6 py-3 text-right text-sm font-semibold text-gray-900">
                        {formatCurrency(
                          invoice.processedData.lineItems.reduce((sum, item) => sum + (item.totalPrice || 0), 0),
                          invoice.processedData.currency
                        )}
                      </td>
                    </tr>
                    {invoice.processedData.taxAmount > 0 && (
                      <tr>
                        <td colSpan={4} className="px-6 py-2 text-right text-sm text-gray-600">
                          Impuestos:
                        </td>
                        <td className="px-6 py-2 text-right text-sm text-gray-900">
                          {formatCurrency(invoice.processedData.taxAmount, invoice.processedData.currency)}
                        </td>
                      </tr>
                    )}
                    {invoice.processedData.discountAmount > 0 && (
                      <tr>
                        <td colSpan={4} className="px-6 py-2 text-right text-sm text-gray-600">
                          Descuento:
                        </td>
                        <td className="px-6 py-2 text-right text-sm text-red-600">
                          -{formatCurrency(invoice.processedData.discountAmount, invoice.processedData.currency)}
                        </td>
                      </tr>
                    )}
                    <tr className="border-t-2 border-gray-300">
                      <td colSpan={4} className="px-6 py-3 text-right text-base font-bold text-gray-900">
                        Total General:
                      </td>
                      <td className="px-6 py-3 text-right text-lg font-bold text-green-600">
                        {formatCurrency(invoice.processedData.totalAmount, invoice.processedData.currency)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          )}

          {/* Raw Data Debug (collapsible) */}
          <details className="card">
            <summary className="text-lg font-medium text-gray-900 cursor-pointer">
              Datos Técnicos (Debug)
            </summary>
            <pre className="mt-4 p-4 bg-gray-100 rounded-lg overflow-x-auto text-xs">
              {JSON.stringify(invoice.processedData, null, 2)}
            </pre>
          </details>
        </>
      )}
    </div>
  )
}

export default InvoiceDetail
