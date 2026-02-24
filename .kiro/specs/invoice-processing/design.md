# Design Document - Invoice Processing System

## Overview

El sistema de procesamiento inteligente de facturas es un MVP que combina un frontend moderno con un backend serverless en AWS para automatizar la extracción y análisis de información de facturas. El sistema utiliza Amazon Textract como servicio principal para el análisis de documentos, complementado con Amazon Bedrock para análisis inteligente adicional cuando sea necesario.

La arquitectura está diseñada para ser escalable, cost-effective y fácil de mantener, utilizando servicios serverless de AWS y un frontend React moderno y minimal.

## Architecture

### High-Level Architecture

```
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────────┐
│   Frontend      │    │   Express API    │    │   File Watcher      │
│   (React)       │◄──►│   (Node.js)      │◄──►│   (chokidar)        │
│   src/front     │    │   src/back       │    │                     │
└─────────────────┘    └──────────────────┘    └─────────────────────┘
                                │                          │
                                ▼                          ▼
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────────┐
│   SQLite DB     │    │   /docs          │    │   Amazon Textract   │
│   db/database.db│◄──►│   (Local Files)  │───►│   (AnalyzeExpense)  │
│                 │    │                  │    │                     │
└─────────────────┘    └──────────────────┘    └─────────────────────┘
                                                          │
                                                          ▼
                                                ┌─────────────────────┐
                                                │   Amazon Bedrock    │
                                                │   (Advanced         │
                                                │    Analysis)        │
                                                └─────────────────────┘
```

### Component Flow

1. **File Detection**: Chokidar monitorea el directorio /docs en tiempo real
2. **Local Processing**: Express server procesa archivos localmente
3. **Document Analysis**: Amazon Textract analiza documentos directamente desde archivos locales
4. **Data Enhancement**: Amazon Bedrock enriquece los datos extraídos
5. **Local Storage**: SQLite almacena todos los datos procesados
6. **Frontend Display**: React dashboard consume API local

## Components and Interfaces

### Frontend Components (src/front)

#### Core Components
- **App.tsx**: Componente principal de la aplicación
- **Dashboard.tsx**: Dashboard principal con estadísticas
- **InvoiceList.tsx**: Lista de facturas procesadas
- **InvoiceDetail.tsx**: Vista detallada de una factura
- **Statistics.tsx**: Componente de estadísticas y gráficos
- **FileUpload.tsx**: Componente para carga manual de archivos

#### Services
- **api.ts**: Cliente HTTP para comunicación con backend
- **types.ts**: Definiciones de tipos TypeScript

### Backend Components (src/back)

### Backend Components (src/back)

#### Core Server
- **server.js**: Express server principal
- **fileWatcher.js**: Monitoreo del directorio /docs con chokidar
- **routes/**: Rutas de la API REST

#### Services
- **textractService.js**: Cliente para Amazon Textract
- **bedrockService.js**: Cliente para Amazon Bedrock  
- **databaseService.js**: Operaciones SQLite
- **processingService.js**: Lógica de procesamiento de facturas

#### Database
- **db/database.db**: Base de datos SQLite local
- **migrations/**: Scripts de migración de base de datos

## Data Models

### Invoice Document Model
```typescript
interface InvoiceDocument {
  id: string;
  filename: string;
  uploadDate: Date;
  status: 'pending' | 'processing' | 'completed' | 'error';
  s3Key: string;
  processedData?: ProcessedInvoiceData;
  errorMessage?: string;
}
```

### Processed Invoice Data Model
```typescript
interface ProcessedInvoiceData {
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
  invoiceDate: Date;
  dueDate?: Date;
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
  processingDate: Date;
  extractionMethod: 'textract' | 'bedrock' | 'hybrid';
}
```

### Line Item Model
```typescript
interface LineItem {
  description: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  taxRate?: number;
}
```

### Statistics Model
```typescript
interface InvoiceStatistics {
  totalInvoices: number;
  totalAmount: number;
  averageAmount: number;
  topVendors: VendorSummary[];
  monthlyTrends: MonthlyTrend[];
  currencyBreakdown: CurrencyBreakdown[];
  processingStats: ProcessingStats;
}
```

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system-essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property Reflection

After analyzing all acceptance criteria, several properties can be consolidated to eliminate redundancy:

- Properties 2.1-2.5 (data extraction completeness) can be combined into a comprehensive extraction completeness property
- Properties 3.1-3.5 (statistics calculations) can be consolidated into statistical accuracy properties
- Properties 4.2-4.3 (UI data display) can be combined into UI completeness property
- Properties 5.1-5.4 (backend functionality) represent distinct aspects and should remain separate

### Core Properties

**Property 1: File Detection and Validation**
*For any* file placed in the document storage directory, the system should detect it automatically and correctly validate its format according to supported types (PDF, PNG, JPG, JPEG)
**Validates: Requirements 1.1, 1.2, 1.3**

**Property 2: Status Management**
*For any* document being processed, the system should correctly update and maintain document status throughout the processing lifecycle
**Validates: Requirements 1.5**

**Property 3: Complete Data Extraction**
*For any* processed invoice document, the extraction service should attempt to extract all required data fields including vendor information, customer information, line items, financial totals, and dates
**Validates: Requirements 2.1, 2.2, 2.3, 2.4, 2.5**

**Property 4: Statistical Accuracy**
*For any* set of processed invoice data, the statistics dashboard should correctly calculate totals, averages, rankings, and trends based on the underlying data
**Validates: Requirements 3.1, 3.2, 3.3, 3.4, 3.5**

**Property 5: UI Data Completeness**
*For any* invoice with extracted data, the frontend should display all available extracted fields with proper formatting and organization
**Validates: Requirements 4.2, 4.3, 4.5**

**Property 6: Configuration Management**
*For any* backend deployment, the system should correctly load and use AWS credentials from environment variables
**Validates: Requirements 5.1**

**Property 7: Service Integration**
*For any* document processing request, the backend should select and integrate with the appropriate AWS service based on document characteristics
**Validates: Requirements 5.2**

**Property 8: Data Persistence**
*For any* processed invoice data, the system should store it persistently and make it retrievable through the API
**Validates: Requirements 5.3**

**Property 9: Error Handling**
*For any* error condition during processing, the system should properly catch, log, and report the error with sufficient detail
**Validates: Requirements 5.4, 6.4**

**Property 10: Adaptive Processing**
*For any* invoice document format, the system should adapt its extraction logic to handle different layouts and structures
**Validates: Requirements 6.1, 6.2**

**Property 11: Confidence Flagging**
*For any* extraction result with low confidence scores, the system should flag the uncertain data for review
**Validates: Requirements 6.3**

**Property 12: Pattern Logging**
*For any* new or unknown document type encountered, the system should log relevant patterns for future analysis
**Validates: Requirements 6.5**

## Error Handling

### Error Categories

1. **File System Errors**
   - File access permissions
   - Corrupted files
   - Unsupported formats

2. **AWS Service Errors**
   - Textract API limits
   - Bedrock model unavailability
   - S3 upload failures
   - DynamoDB write failures

3. **Processing Errors**
   - Low confidence extractions
   - Malformed document structure
   - Missing required fields

4. **Network Errors**
   - API Gateway timeouts
   - Lambda cold starts
   - Service connectivity issues

### Error Handling Strategy

- **Graceful Degradation**: System continues operating with reduced functionality
- **Retry Logic**: Automatic retries with exponential backoff for transient errors
- **Error Logging**: Comprehensive logging with correlation IDs
- **User Feedback**: Clear error messages in the frontend
- **Monitoring**: CloudWatch alarms for critical errors

## Testing Strategy

### Dual Testing Approach

The system will implement both unit testing and property-based testing to ensure comprehensive coverage:

- **Unit tests** verify specific examples, edge cases, and error conditions
- **Property tests** verify universal properties that should hold across all inputs
- Together they provide comprehensive coverage: unit tests catch concrete bugs, property tests verify general correctness

### Unit Testing

Unit tests will cover:
- Specific examples that demonstrate correct behavior
- Integration points between components
- Error conditions and edge cases
- API endpoint functionality

### Property-Based Testing

**Framework**: We will use **fast-check** for JavaScript/Node.js property-based testing, configured to run a minimum of 100 iterations per property test.

Each property-based test will:
- Be tagged with a comment explicitly referencing the correctness property: `**Feature: invoice-processing, Property {number}: {property_text}**`
- Test universal properties across randomly generated inputs
- Validate system behavior under various conditions
- Each correctness property will be implemented by a SINGLE property-based test

**Property Test Examples**:
- File detection works for any valid file placed in the directory
- Data extraction completeness holds for any invoice document
- Statistical calculations are accurate for any dataset
- Error handling works correctly for any error condition

### Integration Testing

- End-to-end workflow testing
- AWS service integration testing
- Frontend-backend communication testing
- File processing pipeline testing

### Performance Testing

- Document processing time limits
- Concurrent processing capabilities
- Memory usage optimization
- API response times

## Technology Stack

### Technology Stack

### Frontend (src/front)
- **React 18** with TypeScript
- **Vite** for build tooling
- **Tailwind CSS** for styling
- **Chart.js** for statistics visualization
- **Axios** for API communication

### Backend (src/back)
- **Node.js 18** runtime
- **Express.js** for REST API server
- **chokidar** for file system monitoring
- **sqlite3** for local database
- **AWS SDK v3** for Textract and Bedrock integration

### AWS Services (Remote Only)
- **Amazon Textract** - Primary document analysis
- **Amazon Bedrock** - Advanced AI analysis

### Local Storage
- **SQLite** - Local database (db/database.db)
- **File System** - Document storage (/docs directory)

### Development Tools
- **nodemon** for development server
- **Jest** for unit testing
- **fast-check** for property-based testing
- **ESLint** and **Prettier** for code quality

## Deployment Architecture

### Local Development Setup
- Single Node.js process running Express server
- React development server (Vite)
- SQLite database file
- File system monitoring of /docs directory

### Environment Configuration
- **.env** file for AWS credentials and configuration
- Local environment variables for database path
- Development and production configurations

### Security Considerations
- AWS credentials stored in .env file (not committed to git)
- Local file system permissions
- API rate limiting and validation
- Input sanitization for file processing

## Monitoring and Observability

### Logging Strategy
- Console logging for development
- File-based logging for production
- Structured logging with timestamps
- Error tracking and correlation

### Local Monitoring
- File processing success/failure rates
- Document processing times
- API response times
- Local resource usage monitoring