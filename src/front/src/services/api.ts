import axios from 'axios'
import { InvoiceDocument, InvoiceStatistics } from '../types'
import { MOCK_INVOICES, MOCK_STATISTICS } from './mockData'

// If VITE_API_URL is set, use it directly (no /api prefix, the calls add it).
// If not set, we're in local mode and will use mock data.
const API_BASE_URL = import.meta.env.VITE_API_URL || ''
const USE_MOCK = !import.meta.env.VITE_API_URL

// Create axios instance with default config
const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Request interceptor for logging (disabled in production)
apiClient.interceptors.request.use(
  (config) => {
    // console.log(`API Request: ${config.method?.toUpperCase()} ${config.url}`)
    return config
  },
  (error) => {
    // Silently handle request errors
    return Promise.reject(error)
  }
)

// Response interceptor for error handling
apiClient.interceptors.response.use(
  (response) => {
    // console.log(`API Response: ${response.status} ${response.config.url}`)
    return response
  },
  (error) => {
    // Only log non-404 errors to avoid cluttering console with preview errors
    if (error.response?.status !== 404) {
      console.error('API Response Error:', error.response?.data || error.message)
    }
    
    // Handle common error scenarios
    if (error.response?.status === 404) {
      throw new Error('Resource not found')
    } else if (error.response?.status === 500) {
      const errorData = error.response?.data;
      if (errorData?.details?.includes('Bedrock')) {
        throw new Error('Acceso a Bedrock no habilitado. Por favor habilita Claude 3 Haiku en la consola de AWS Bedrock.');
      }
      throw new Error('Error del servidor. Por favor intenta de nuevo.');
    } else if (error.code === 'ECONNABORTED') {
      throw new Error('Tiempo de espera agotado. Por favor intenta de nuevo.')
    } else if (!error.response) {
      throw new Error('Error de red. Por favor verifica tu conexión.')
    }
    
    throw error
  }
)

export class ApiService {
  // Invoice operations
  static async getInvoices(): Promise<InvoiceDocument[]> {
    if (USE_MOCK) return Promise.resolve([...MOCK_INVOICES])
    try {
      const response = await apiClient.get('/api/invoices')
      
      // Handle the API response format: {success: true, data: [...]}
      if (response.data.success && response.data.data) {
        // Transform backend data to frontend format
        return response.data.data.map((invoice: any) => this.transformInvoice(invoice))
      }
      
      // Fallback to direct data if format is different
      return response.data
    } catch (error) {
      console.error('Failed to fetch invoices:', error)
      throw error
    }
  }

  static async getInvoice(id: string): Promise<InvoiceDocument> {
    if (USE_MOCK) {
      const invoice = MOCK_INVOICES.find(inv => inv.id === id)
      if (!invoice) throw new Error('Resource not found')
      return Promise.resolve({ ...invoice })
    }
    try {
      const response = await apiClient.get(`/api/invoices/${id}`)
      
      // Handle the API response format: {success: true, data: {...}}
      if (response.data.success && response.data.data) {
        return this.transformInvoice(response.data.data)
      }
      
      // Fallback to direct data if format is different
      return response.data
    } catch (error) {
      console.error(`Failed to fetch invoice ${id}:`, error)
      throw error
    }
  }

  // Transform backend invoice data to frontend format
  private static transformInvoice(invoice: any): InvoiceDocument {
    const transformed: InvoiceDocument = {
      id: invoice.id,
      filename: invoice.filename,
      uploadDate: invoice.upload_date,
      status: invoice.status,
      errorMessage: invoice.error_message
    }

    // Transform processed data if available
    if (invoice.processedData) {
      transformed.processedData = this.transformProcessedData(invoice.processedData)
    }

    return transformed
  }

  // Transform backend processed data to frontend format
  private static transformProcessedData(data: any) {
    return {
      id: data.id,
      documentId: data.document_id,
      vendor: {
        name: data.vendor_name || '',
        address: data.vendor_address || '',
        taxId: data.vendor_tax_id,
        phone: data.vendor_phone,
        email: data.vendor_email
      },
      customer: {
        name: data.customer_name || '',
        address: data.customer_address || '',
        taxId: data.customer_tax_id
      },
      invoiceNumber: data.invoice_number || '',
      invoiceDate: data.invoice_date || '',
      dueDate: data.due_date,
      currency: data.currency || 'USD',
      lineItems: (data.lineItems || []).map((item: any) => ({
        description: item.description || '',
        quantity: item.quantity || 1,
        unitPrice: item.unit_price || 0,
        totalPrice: item.total_price || 0,
        taxRate: item.tax_rate
      })),
      subtotal: data.subtotal || 0,
      taxAmount: data.tax_amount || 0,
      discountAmount: data.discount_amount || 0,
      totalAmount: data.total_amount || 0,
      confidence: data.confidence || 0,
      processingDate: data.processing_date || '',
      extractionMethod: data.extraction_method || 'textract'
    }
  }

  static async uploadInvoice(file: File): Promise<InvoiceDocument> {
    if (USE_MOCK) {
      const newInvoice: InvoiceDocument = {
        id: `inv-mock-${Date.now()}`,
        filename: file.name,
        uploadDate: new Date().toISOString(),
        status: 'processing',
      }
      MOCK_INVOICES.unshift(newInvoice)
      return Promise.resolve({ ...newInvoice })
    }
    try {
      // Convert file to base64
      const fileData = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(reader.result as string)
        reader.onerror = reject
        reader.readAsDataURL(file)
      })

      const response = await apiClient.post('/api/invoices/upload', {
        fileData,
        fileName: file.name
      }, {
        timeout: 60000,
      })

      if (response.data.success && response.data.data) {
        return this.transformInvoice(response.data.data)
      }

      return response.data
    } catch (error) {
      console.error('Failed to upload invoice:', error)
      throw error
    }
  }

  static async uploadMultipleInvoices(
    files: File[],
    onProgress?: (completed: number, total: number) => void
  ): Promise<{ success: InvoiceDocument[]; failed: { file: string; error: string }[] }> {
    // Upload files individually with limited concurrency to stay under the
    // Lambda Function URL 6MB per-request limit. Sending all files in a single
    // POST caused 413 (Request Entity Too Large) + CORS errors.
    const CONCURRENCY = 3
    const success: InvoiceDocument[] = []
    const failed: { file: string; error: string }[] = []
    let completed = 0

    const queue = [...files]

    const worker = async () => {
      while (queue.length > 0) {
        const file = queue.shift()
        if (!file) break

        try {
          const invoice = await this.uploadInvoice(file)
          success.push(invoice)
        } catch (error) {
          failed.push({
            file: file.name,
            error: error instanceof Error ? error.message : 'Error desconocido'
          })
        } finally {
          completed++
          if (onProgress) onProgress(completed, files.length)
        }
      }
    }

    // Run up to CONCURRENCY workers in parallel
    const workers = Array.from({ length: Math.min(CONCURRENCY, files.length) }, () => worker())
    await Promise.all(workers)

    return { success, failed }
  }

  static async getInvoicePreview(id: string): Promise<string> {
    try {
      const response = await apiClient.get(`/api/invoices/${id}/preview`)
      
      if (response.data.success && response.data.data) {
        return response.data.data
      }
      
      throw new Error('Preview not available')
    } catch (error: any) {
      // Silently handle preview errors - they're not critical
      throw error
    }
  }

  static async deleteInvoice(id: string): Promise<void> {
    if (USE_MOCK) {
      const idx = MOCK_INVOICES.findIndex(inv => inv.id === id)
      if (idx !== -1) MOCK_INVOICES.splice(idx, 1)
      return Promise.resolve()
    }
    try {
      await apiClient.delete(`/api/invoices/${id}`)
    } catch (error) {
      console.error(`Failed to delete invoice ${id}:`, error)
      throw error
    }
  }

  static async deleteMultipleInvoices(
    ids: string[],
    onProgress?: (completed: number, total: number) => void
  ): Promise<{ deleted: string[]; failed: { id: string; error: string }[] }> {
    // Delete with limited concurrency to avoid overwhelming the Lambda
    const CONCURRENCY = 3
    const deleted: string[] = []
    const failed: { id: string; error: string }[] = []
    let completed = 0

    const queue = [...ids]

    const worker = async () => {
      while (queue.length > 0) {
        const id = queue.shift()
        if (!id) break

        try {
          await this.deleteInvoice(id)
          deleted.push(id)
        } catch (error) {
          failed.push({
            id,
            error: error instanceof Error ? error.message : 'Error desconocido'
          })
        } finally {
          completed++
          if (onProgress) onProgress(completed, ids.length)
        }
      }
    }

    const workers = Array.from({ length: Math.min(CONCURRENCY, ids.length) }, () => worker())
    await Promise.all(workers)

    return { deleted, failed }
  }

  // Statistics operations
  static async getStatistics(): Promise<InvoiceStatistics> {
    if (USE_MOCK) return Promise.resolve({ ...MOCK_STATISTICS })
    try {
      const response = await apiClient.get('/api/statistics')
      
      // Handle the API response format: {success: true, data: {...}}
      if (response.data.success && response.data.data) {
        const backendData = response.data.data
        
        // Transform backend data to frontend format
        const transformedData: InvoiceStatistics = {
          totalInvoices: backendData.basic.totalInvoices,
          totalAmount: backendData.basic.totalAmount,
          averageAmount: backendData.basic.averageAmount,
          topVendors: backendData.vendors.topByAmount.map((vendor: any) => ({
            name: vendor.vendor_name,
            invoiceCount: vendor.invoice_count,
            totalAmount: vendor.total_amount
          })),
          monthlyTrends: backendData.timeBased.monthly.map((month: any) => ({
            month: month.month,
            totalAmount: month.total_amount,
            invoiceCount: month.invoice_count
          })),
          currencyBreakdown: backendData.currencies.breakdown.map((currency: any) => ({
            currency: currency.currency,
            totalAmount: currency.total_amount,
            invoiceCount: currency.invoice_count
          })),
          processingStats: {
            averageProcessingTime: backendData.basic.averageProcessingTime,
            successRate: backendData.processing.status.find((s: any) => s.status === 'completed')?.percentage / 100 || 0,
            totalProcessed: backendData.basic.totalInvoices
          }
        }
        
        return transformedData
      }
      
      // Fallback to direct data if format is different
      return response.data
    } catch (error) {
      console.error('Failed to fetch statistics:', error)
      throw error
    }
  }

  // Health check
  static async healthCheck(): Promise<{ status: string; timestamp: string }> {
    try {
      const response = await apiClient.get('/health')
      return response.data
    } catch (error) {
      console.error('Health check failed:', error)
      throw error
    }
  }

  // Real-time status polling
  static async pollInvoiceStatus(id: string, onStatusUpdate: (invoice: InvoiceDocument) => void): Promise<() => void> {
    let polling = true
    
    const poll = async () => {
      while (polling) {
        try {
          const invoice = await this.getInvoice(id)
          onStatusUpdate(invoice)
          
          // Stop polling if processing is complete
          if (invoice.status === 'completed' || invoice.status === 'error') {
            polling = false
            break
          }
          
          // Wait 2 seconds before next poll
          await new Promise(resolve => setTimeout(resolve, 2000))
        } catch (error) {
          console.error('Error polling invoice status:', error)
          // Continue polling on error, but wait longer
          await new Promise(resolve => setTimeout(resolve, 5000))
        }
      }
    }

    // Start polling
    poll()

    // Return cleanup function
    return () => {
      polling = false
    }
  }

  // Batch operations
  static async getInvoicesByStatus(status: InvoiceDocument['status']): Promise<InvoiceDocument[]> {
    try {
      const response = await apiClient.get<InvoiceDocument[]>(`/api/invoices?status=${status}`)
      return response.data
    } catch (error) {
      console.error(`Failed to fetch invoices with status ${status}:`, error)
      throw error
    }
  }

  static async reprocessInvoice(id: string): Promise<InvoiceDocument> {
    try {
      const response = await apiClient.post(`/api/invoices/${id}/reprocess`)
      
      // Handle the API response format: {success: true, data: {...}}
      if (response.data.success && response.data.data) {
        return this.transformInvoice(response.data.data)
      }
      
      return response.data
    } catch (error) {
      console.error(`Failed to reprocess invoice ${id}:`, error)
      throw error
    }
  }
}

export default ApiService