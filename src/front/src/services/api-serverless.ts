import axios from 'axios';

// Lambda Function URL - actualizar después del deployment
const LAMBDA_URL = import.meta.env.VITE_LAMBDA_URL || 'https://YOUR_LAMBDA_URL.lambda-url.us-east-1.on.aws';

const apiClient = axios.create({
  baseURL: LAMBDA_URL,
  timeout: 60000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Interceptor para logs
apiClient.interceptors.request.use(
  (config) => {
    console.log(`API Request: ${config.method?.toUpperCase()} ${config.url}`);
    return config;
  },
  (error) => {
    console.error('API Request Error:', error);
    return Promise.reject(error);
  }
);

apiClient.interceptors.response.use(
  (response) => {
    console.log(`API Response: ${response.status} ${response.config.url}`);
    return response;
  },
  (error) => {
    console.error('API Response Error:', error.response?.data || error.message);
    
    if (error.response?.status === 404) {
      throw new Error('Resource not found');
    } else if (error.response?.status === 500) {
      throw new Error('Server error. Please try again later.');
    } else if (error.code === 'ECONNABORTED') {
      throw new Error('Request timeout. Please try again.');
    } else if (!error.response) {
      throw new Error('Network error. Please check your connection.');
    }
    
    throw error;
  }
);

export interface ProcessedInvoice {
  success: boolean;
  filename: string;
  data: {
    vendor: {
      name: string;
      address: string;
      taxId?: string;
      phone?: string;
      email?: string;
    };
    customer: {
      name: string;
      address: string;
      taxId?: string;
    };
    invoiceDetails: {
      invoiceNumber: string;
      invoiceDate: string;
      dueDate?: string;
      currency: string;
    };
    lineItems: Array<{
      description: string;
      quantity: number;
      unitPrice: number;
      totalPrice: number;
    }>;
    financials: {
      subtotal: number;
      taxAmount: number;
      discountAmount: number;
      totalAmount: number;
    };
  };
  confidence: number;
  extractionMethod: string;
  timestamp: string;
}

export class ApiServiceServerless {
  // Health check
  static async healthCheck(): Promise<{ status: string; timestamp: string }> {
    try {
      const response = await apiClient.get('/health');
      return response.data;
    } catch (error) {
      console.error('Health check failed:', error);
      throw error;
    }
  }

  // Procesar factura (drag & drop)
  static async processInvoice(file: File): Promise<ProcessedInvoice> {
    try {
      const formData = new FormData();
      formData.append('file', file);

      const response = await apiClient.post<ProcessedInvoice>('/api/process', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
        timeout: 90000, // 90 segundos para procesamiento
      });

      return response.data;
    } catch (error: any) {
      console.error('Failed to process invoice:', error);
      
      // Extraer mensaje de error más específico
      const errorMessage = error.response?.data?.error || error.message || 'Error desconocido';
      throw new Error(errorMessage);
    }
  }

  // Procesar múltiples facturas
  static async processMultipleInvoices(
    files: File[],
    onProgress?: (completed: number, total: number) => void
  ): Promise<{ success: ProcessedInvoice[]; failed: { file: string; error: string }[] }> {
    const results: ProcessedInvoice[] = [];
    const errors: { file: string; error: string }[] = [];

    for (let i = 0; i < files.length; i++) {
      try {
        const result = await this.processInvoice(files[i]);
        results.push(result);
      } catch (error: any) {
        errors.push({
          file: files[i].name,
          error: error.message,
        });
      }

      if (onProgress) {
        onProgress(i + 1, files.length);
      }
    }

    return {
      success: results,
      failed: errors,
    };
  }
}

export default ApiServiceServerless;
