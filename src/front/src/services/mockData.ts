import { InvoiceDocument, InvoiceStatistics } from '../types'

export const MOCK_INVOICES: InvoiceDocument[] = [
  {
    id: 'inv-001',
    filename: 'FACTURA_ALPINA_2024_001.pdf',
    uploadDate: '2024-05-15T10:30:00Z',
    status: 'completed',
    processedData: {
      id: 'pd-001',
      documentId: 'inv-001',
      vendor: { name: 'Alpina Productos Alimenticios', address: 'Cra 15 # 93-75, Bogotá', taxId: '860.007.386-1' },
      customer: { name: 'Éxito S.A.', address: 'Calle 80 # 46-09, Medellín', taxId: '890.903.939-7' },
      invoiceNumber: 'ALP-2024-001',
      invoiceDate: '2024-05-10',
      dueDate: '2024-06-10',
      currency: 'COP',
      lineItems: [
        { description: 'Leche entera x 1L (caja x 12)', quantity: 50, unitPrice: 48000, totalPrice: 2400000 },
        { description: 'Yogur trozos x 200g (caja x 24)', quantity: 30, unitPrice: 72000, totalPrice: 2160000 },
      ],
      subtotal: 4560000, taxAmount: 729600, discountAmount: 0, totalAmount: 5289600,
      confidence: 0.97, processingDate: '2024-05-15T10:35:00Z', extractionMethod: 'bedrock'
    }
  },
  {
    id: 'inv-002',
    filename: 'FACTURA_COLANTA_2024_088.pdf',
    uploadDate: '2024-05-18T14:20:00Z',
    status: 'completed',
    processedData: {
      id: 'pd-002',
      documentId: 'inv-002',
      vendor: { name: 'Colanta', address: 'Calle 30 # 65-20, Medellín', taxId: '890.905.301-7' },
      customer: { name: 'Éxito S.A.', address: 'Calle 80 # 46-09, Medellín', taxId: '890.903.939-7' },
      invoiceNumber: 'COL-2024-088',
      invoiceDate: '2024-05-17',
      dueDate: '2024-06-17',
      currency: 'COP',
      lineItems: [
        { description: 'Leche deslactosada x 900ml (caja x 12)', quantity: 40, unitPrice: 52000, totalPrice: 2080000 },
        { description: 'Queso doble crema x 500g', quantity: 25, unitPrice: 18500, totalPrice: 462500 },
      ],
      subtotal: 2542500, taxAmount: 406800, discountAmount: 127125, totalAmount: 2822175,
      confidence: 0.95, processingDate: '2024-05-18T14:25:00Z', extractionMethod: 'bedrock'
    }
  },
  {
    id: 'inv-003',
    filename: 'FACTURA_POSTOBON_2024_445.pdf',
    uploadDate: '2024-05-20T09:15:00Z',
    status: 'completed',
    processedData: {
      id: 'pd-003',
      documentId: 'inv-003',
      vendor: { name: 'Postobón S.A.', address: 'Carrera 52 # 4-96, Medellín', taxId: '890.900.608-1' },
      customer: { name: 'Éxito S.A.', address: 'Calle 80 # 46-09, Medellín', taxId: '890.903.939-7' },
      invoiceNumber: 'POS-2024-445',
      invoiceDate: '2024-05-19',
      dueDate: '2024-06-19',
      currency: 'COP',
      lineItems: [
        { description: 'Gaseosa 1.5L variada (caja x 8)', quantity: 60, unitPrice: 28000, totalPrice: 1680000 },
        { description: 'Agua cristal 600ml (caja x 24)', quantity: 45, unitPrice: 22000, totalPrice: 990000 },
        { description: 'Jugos Hit 300ml (caja x 24)', quantity: 20, unitPrice: 38000, totalPrice: 760000 },
      ],
      subtotal: 3430000, taxAmount: 548800, discountAmount: 171500, totalAmount: 3807300,
      confidence: 0.98, processingDate: '2024-05-20T09:20:00Z', extractionMethod: 'textract'
    }
  },
  {
    id: 'inv-004',
    filename: 'FACTURA_DIANA_2024_212.pdf',
    uploadDate: '2024-05-22T11:45:00Z',
    status: 'completed',
    processedData: {
      id: 'pd-004',
      documentId: 'inv-004',
      vendor: { name: 'Diana Corporación', address: 'Cra 46 # 22-35, Barranquilla', taxId: '890.100.984-6' },
      customer: { name: 'Éxito S.A.', address: 'Calle 80 # 46-09, Medellín', taxId: '890.903.939-7' },
      invoiceNumber: 'DIA-2024-212',
      invoiceDate: '2024-05-21',
      dueDate: '2024-06-21',
      currency: 'COP',
      lineItems: [
        { description: 'Aceite vegetal Diana 3L (caja x 6)', quantity: 35, unitPrice: 45000, totalPrice: 1575000 },
        { description: 'Margarina Diana 500g (caja x 24)', quantity: 20, unitPrice: 36000, totalPrice: 720000 },
      ],
      subtotal: 2295000, taxAmount: 367200, discountAmount: 0, totalAmount: 2662200,
      confidence: 0.93, processingDate: '2024-05-22T11:50:00Z', extractionMethod: 'bedrock'
    }
  },
  {
    id: 'inv-005',
    filename: 'FACTURA_COMAPAN_2024_067.pdf',
    uploadDate: '2024-05-25T16:00:00Z',
    status: 'completed',
    processedData: {
      id: 'pd-005',
      documentId: 'inv-005',
      vendor: { name: 'Comapan S.A.S.', address: 'Km 14 vía Siberia, Cundinamarca', taxId: '860.001.450-2' },
      customer: { name: 'Éxito S.A.', address: 'Calle 80 # 46-09, Medellín', taxId: '890.903.939-7' },
      invoiceNumber: 'CMP-2024-067',
      invoiceDate: '2024-05-24',
      dueDate: '2024-06-24',
      currency: 'COP',
      lineItems: [
        { description: 'Pan tajado grande (caja x 12)', quantity: 80, unitPrice: 8500, totalPrice: 680000 },
        { description: 'Pan integral tajado (caja x 12)', quantity: 40, unitPrice: 9200, totalPrice: 368000 },
        { description: 'Mogolla x 6 und (bolsa)', quantity: 100, unitPrice: 3800, totalPrice: 380000 },
      ],
      subtotal: 1428000, taxAmount: 0, discountAmount: 71400, totalAmount: 1356600,
      confidence: 0.96, processingDate: '2024-05-25T16:05:00Z', extractionMethod: 'textract'
    }
  },
  {
    id: 'inv-006',
    filename: 'FACTURA_COLGATE_2024_339.pdf',
    uploadDate: '2024-05-28T08:30:00Z',
    status: 'completed',
    processedData: {
      id: 'pd-006',
      documentId: 'inv-006',
      vendor: { name: 'Colgate-Palmolive Colombia', address: 'Cra 7 # 71-21, Bogotá', taxId: '860.004.866-3' },
      customer: { name: 'Éxito S.A.', address: 'Calle 80 # 46-09, Medellín', taxId: '890.903.939-7' },
      invoiceNumber: 'COG-2024-339',
      invoiceDate: '2024-05-27',
      dueDate: '2024-06-27',
      currency: 'COP',
      lineItems: [
        { description: 'Crema dental Colgate Triple Acción x 75ml (caja x 36)', quantity: 10, unitPrice: 185000, totalPrice: 1850000 },
        { description: 'Shampoo Palmolive x 400ml (caja x 12)', quantity: 15, unitPrice: 128000, totalPrice: 1920000 },
      ],
      subtotal: 3770000, taxAmount: 603200, discountAmount: 188500, totalAmount: 4184700,
      confidence: 0.99, processingDate: '2024-05-28T08:35:00Z', extractionMethod: 'hybrid'
    }
  },
  {
    id: 'inv-007',
    filename: 'FACTURA_FEDEARROZ_2024_021.pdf',
    uploadDate: '2024-06-01T13:10:00Z',
    status: 'processing',
  },
  {
    id: 'inv-008',
    filename: 'FACTURA_VICKY_2024_155.pdf',
    uploadDate: '2024-06-03T17:45:00Z',
    status: 'error',
    errorMessage: 'No se pudo extraer el texto del documento. El PDF puede estar protegido o dañado.'
  },
]

export const MOCK_STATISTICS: InvoiceStatistics = {
  totalInvoices: 8,
  totalAmount: 20122575,
  averageAmount: 2515321,
  topVendors: [
    { name: 'Postobón S.A.', invoiceCount: 1, totalAmount: 3807300 },
    { name: 'Alpina Productos Alimenticios', invoiceCount: 1, totalAmount: 5289600 },
    { name: 'Colgate-Palmolive Colombia', invoiceCount: 1, totalAmount: 4184700 },
    { name: 'Colanta', invoiceCount: 1, totalAmount: 2822175 },
    { name: 'Diana Corporación', invoiceCount: 1, totalAmount: 2662200 },
  ],
  monthlyTrends: [
    { month: '2024-01', totalAmount: 3200000, invoiceCount: 2 },
    { month: '2024-02', totalAmount: 4500000, invoiceCount: 3 },
    { month: '2024-03', totalAmount: 3800000, invoiceCount: 2 },
    { month: '2024-04', totalAmount: 5100000, invoiceCount: 4 },
    { month: '2024-05', totalAmount: 20122575, invoiceCount: 6 },
    { month: '2024-06', totalAmount: 1356600, invoiceCount: 1 },
  ],
  currencyBreakdown: [
    { currency: 'COP', totalAmount: 20122575, invoiceCount: 6 },
  ],
  processingStats: {
    averageProcessingTime: 4.8,
    successRate: 0.875,
    totalProcessed: 8,
  }
}
