export interface InvoiceDocument {
  id: string;
  filename: string;
  uploadDate: string;
  status: 'pending' | 'processing' | 'completed' | 'error';
  processedData?: ProcessedInvoiceData;
  errorMessage?: string;
}

export interface ProcessedInvoiceData {
  id: string;
  documentId: string;
  
  // Vendor Information
  vendor: {
    name: string;
    address: string;
    taxId?: string;
    phone?: string;
    email?: string;
  };
  
  // Customer Information
  customer: {
    name: string;
    address: string;
    taxId?: string;
  };
  
  // Invoice Details
  invoiceNumber: string;
  invoiceDate: string;
  dueDate?: string;
  currency: string;
  
  // Line Items
  lineItems: LineItem[];
  
  // Financial Totals
  subtotal: number;
  taxAmount: number;
  discountAmount?: number;
  totalAmount: number;
  
  // Processing Metadata
  confidence: number;
  processingDate: string;
  extractionMethod: 'textract' | 'bedrock' | 'hybrid';
}

export interface LineItem {
  description: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  taxRate?: number;
}

export interface InvoiceStatistics {
  totalInvoices: number;
  totalAmount: number;
  averageAmount: number;
  topVendors: VendorSummary[];
  monthlyTrends: MonthlyTrend[];
  currencyBreakdown: CurrencyBreakdown[];
  processingStats: ProcessingStats;
}

export interface VendorSummary {
  name: string;
  invoiceCount: number;
  totalAmount: number;
}

export interface MonthlyTrend {
  month: string;
  totalAmount: number;
  invoiceCount: number;
}

export interface CurrencyBreakdown {
  currency: string;
  totalAmount: number;
  invoiceCount: number;
}

export interface ProcessingStats {
  averageProcessingTime: number;
  successRate: number;
  totalProcessed: number;
}