import { BedrockRuntimeClient, InvokeModelCommand } from '@aws-sdk/client-bedrock-runtime';
import { readFileSync } from 'fs';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

/**
 * AWS Bedrock service wrapper for advanced invoice processing
 * Handles intelligent document analysis using Amazon Bedrock LLMs
 */
class BedrockService {
    constructor() {
        this.client = new BedrockRuntimeClient({
            region: process.env.AWS_REGION || 'us-east-1',
            credentials: {
                accessKeyId: process.env.AWS_ACCESS_KEY_ID,
                secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY
            }
        });
        
        // Default model configuration
        this.defaultModel = process.env.BEDROCK_MODEL_ID || 'anthropic.claude-3-haiku-20240307-v1:0';
        this.maxTokens = parseInt(process.env.BEDROCK_MAX_TOKENS) || 4000;
        this.temperature = parseFloat(process.env.BEDROCK_TEMPERATURE) || 0.1;
    }

    /**
     * Analyze an invoice document using Bedrock for enhanced extraction
     * @param {string} filePath - Path to the document file
     * @param {Object} textractData - Optional existing Textract data for enhancement
     * @returns {Promise<Object>} Parsed Bedrock response with extracted data
     */
    async analyzeInvoice(filePath, textractData = null) {
        try {
            console.log(`🧠 Analyzing invoice with Bedrock: ${filePath}`);
            
            // Determine file type
            const fileExtension = filePath.split('.').pop().toLowerCase();
            
            // Check if file type is supported for image analysis
            if (!this.isImageTypeSupported(fileExtension)) {
                console.log(`⚠️ File type '${fileExtension}' not supported for Bedrock image analysis. Supported: png, jpg, jpeg, gif, webp`);
                return {
                    success: false,
                    error: `Bedrock no soporta archivos ${fileExtension.toUpperCase()} para análisis de imagen. Use Textract para PDFs o convierta a PNG/JPG.`,
                    data: null,
                    confidence: 0,
                    extractionMethod: 'bedrock'
                };
            }
            
            // Read file as base64 for image analysis
            const documentBytes = readFileSync(filePath);
            const base64Document = documentBytes.toString('base64');
            
            const mimeType = this.getMimeType(fileExtension);
            
            // Create prompt based on whether we have existing Textract data
            const prompt = textractData 
                ? this.createEnhancementPrompt(textractData)
                : this.createExtractionPrompt();
            
            // Prepare the request payload
            const payload = this.createModelPayload(prompt, base64Document, mimeType);
            
            // Create InvokeModel command
            const command = new InvokeModelCommand({
                modelId: this.defaultModel,
                contentType: 'application/json',
                accept: 'application/json',
                body: JSON.stringify(payload)
            });

            // Execute Bedrock analysis
            const response = await this.client.send(command);
            
            // Parse response
            const responseBody = JSON.parse(new TextDecoder().decode(response.body));
            
            console.log(`✅ Bedrock analysis completed for: ${filePath}`);
            
            // Parse and structure the response (may throw NOT_INVOICE error)
            const parsedData = this.parseBedrockResponse(responseBody, textractData);
            
            return {
                success: true,
                data: parsedData,
                rawResponse: responseBody,
                confidence: parsedData.overallConfidence,
                extractionMethod: textractData ? 'bedrock-enhanced' : 'bedrock'
            };
            
        } catch (error) {
            console.error(`❌ Bedrock analysis failed for ${filePath}:`, error.message);
            
            // Handle NOT_INVOICE errors specifically
            const isNotInvoice = error.message.startsWith('NOT_INVOICE:');
            const errorMessage = isNotInvoice 
                ? error.message.replace('NOT_INVOICE: ', '')
                : error.message;
            
            return {
                success: false,
                error: errorMessage,
                isNotInvoice: isNotInvoice,
                data: null,
                confidence: 0,
                extractionMethod: textractData ? 'bedrock-enhanced' : 'bedrock'
            };
        }
    }

    /**
     * Get MIME type for file extension
     * @param {string} extension - File extension
     * @returns {string} MIME type
     */
    getMimeType(extension) {
        // Bedrock Claude 3 only supports these image types
        const supportedMimeTypes = {
            'png': 'image/png',
            'jpg': 'image/jpeg',
            'jpeg': 'image/jpeg',
            'gif': 'image/gif',
            'webp': 'image/webp'
        };
        
        return supportedMimeTypes[extension] || null;
    }

    /**
     * Check if file type is supported for Bedrock image analysis
     * @param {string} extension - File extension
     * @returns {boolean} True if supported
     */
    isImageTypeSupported(extension) {
        const supportedTypes = ['png', 'jpg', 'jpeg', 'gif', 'webp'];
        return supportedTypes.includes(extension.toLowerCase());
    }

    /**
     * Create model payload for Bedrock request
     * @param {string} prompt - Text prompt for the model
     * @param {string} base64Document - Base64 encoded document
     * @param {string} mimeType - Document MIME type
     * @returns {Object} Model payload
     */
    createModelPayload(prompt, base64Document, mimeType) {
        // Claude 3 format
        if (this.defaultModel.includes('claude-3')) {
            return {
                anthropic_version: "bedrock-2023-05-31",
                max_tokens: this.maxTokens,
                temperature: this.temperature,
                messages: [
                    {
                        role: "user",
                        content: [
                            {
                                type: "text",
                                text: prompt
                            },
                            {
                                type: "image",
                                source: {
                                    type: "base64",
                                    media_type: mimeType,
                                    data: base64Document
                                }
                            }
                        ]
                    }
                ]
            };
        }
        
        // Fallback for other models (text-only)
        return {
            prompt: prompt,
            max_tokens: this.maxTokens,
            temperature: this.temperature
        };
    }

    /**
     * Create extraction prompt for new document analysis
     * @returns {string} Extraction prompt
     */
    createExtractionPrompt() {
        return `Eres un experto en procesamiento de facturas. Analiza este documento con MUCHO CUIDADO.

## PRIMERO: VALIDAR SI ES UNA FACTURA

Antes de extraer datos, determina si este documento ES REALMENTE UNA FACTURA.
Una factura DEBE tener al menos:
- Un emisor/vendor (empresa que cobra)
- Algún monto o precio
- Alguna referencia a productos/servicios

Si el documento NO es una factura (es un diagrama, imagen, foto, documento técnico, etc.), responde con:
{
  "isInvoice": false,
  "documentType": "tipo de documento detectado (ej: diagrama, foto, manual, etc.)",
  "reason": "explicación breve de por qué no es una factura"
}

Si ES una factura, continúa con la extracción normal.

## REGLA DE ORO PARA IDENTIFICAR VENDOR vs CUSTOMER:

### VENDOR (PROVEEDOR/EMISOR) - QUIEN EMITE LA FACTURA:
- Aparece en la parte SUPERIOR del documento
- Tiene LOGO o nombre grande/destacado
- Es quien VA A RECIBIR el dinero
- Etiquetas comunes: "Emisor", "Vendedor", "Proveedor", "From", "Seller"
- Si no hay etiqueta, es el nombre/empresa más prominente arriba

### CUSTOMER (CLIENTE/RECEPTOR) - QUIEN PAGA:
- Aparece DEBAJO o AL LADO del vendor
- SIEMPRE tiene una etiqueta que lo identifica:
  * ESPAÑOL: "Facturar a", "Cliente", "Receptor", "Destinatario", "Comprador", "Datos del cliente", "Cobrar a"
  * INGLÉS: "Bill To", "Invoice To", "Customer", "Sold To", "Ship To", "Buyer"
- Es quien DEBE PAGAR la factura

### EJEMPLO VISUAL DE LAYOUT TÍPICO:
┌─────────────────────────────────┐
│  [LOGO] EMPRESA ABC S.A.        │  ← ESTO ES EL VENDOR
│  Dirección del vendor...        │
│  NIF: B12345678                 │
├─────────────────────────────────┤
│  Factura Nº: 001-2024           │
│  Fecha: 15/01/2024              │
├─────────────────────────────────┤
│  FACTURAR A:                    │  ← ESTO ES EL CUSTOMER
│  Cliente XYZ S.L.               │
│  Dirección del cliente...       │
└─────────────────────────────────┘

## FECHAS - MUY IMPORTANTE:

### FECHA DE EMISIÓN (invoiceDate):
- Etiquetas: "Fecha", "Date", "Fecha de emisión", "Fecha factura", "Invoice Date", "Emitida el", "Expedida"
- Suele estar cerca del número de factura
- Es la fecha en que se creó el documento

### FECHA DE VENCIMIENTO (dueDate):
- Etiquetas: "Vencimiento", "Vence", "Due Date", "Payment Due", "Fecha límite", "Pagar antes de", "Válido hasta"
- Es cuando se debe pagar

### NÚMERO DE FACTURA:
- Etiquetas: "Factura", "Invoice", "Nº", "No.", "Folio", "Ref", "Número", "Serie"

## EXTRAE ESTE JSON:

{
  "vendor": {
    "name": "Empresa que EMITE la factura (arriba, con logo)",
    "address": "Dirección completa del vendor",
    "taxId": "NIF/CIF/RFC/RUT/VAT del vendor",
    "phone": "Teléfono del vendor",
    "email": "Email del vendor"
  },
  "customer": {
    "name": "Empresa/persona que PAGA (busca 'Facturar a'/'Bill To')",
    "address": "Dirección del customer",
    "taxId": "NIF/CIF del customer si aparece"
  },
  "invoiceDetails": {
    "invoiceNumber": "Número de factura",
    "invoiceDate": "YYYY-MM-DD (fecha de emisión)",
    "dueDate": "YYYY-MM-DD (fecha de vencimiento, si existe)",
    "currency": "USD/EUR/COP/MXN según el documento"
  },
  "lineItems": [
    {
      "description": "Descripción del producto/servicio",
      "quantity": 1,
      "unitPrice": 0.00,
      "totalPrice": 0.00
    }
  ],
  "financials": {
    "subtotal": 0.00,
    "taxAmount": 0.00,
    "discountAmount": 0.00,
    "totalAmount": 0.00
  }
}

REGLAS FINALES:
- Devuelve SOLO JSON válido, sin explicaciones
- Usa null para campos de texto no encontrados, 0 para números
- Si dudas entre vendor y customer, el que tiene etiqueta "Bill To/Facturar a/Cliente" es SIEMPRE el customer
- La fecha de emisión casi siempre existe, búscala bien
- Si ES una factura válida, incluye "isInvoice": true en el JSON`; 
    }

    /**
     * Create enhancement prompt for improving existing Textract data
     * @param {Object} textractData - Existing Textract extraction data
     * @returns {string} Enhancement prompt
     */
    createEnhancementPrompt(textractData) {
        return `You are an expert invoice processing assistant. I have some data extracted from an invoice using OCR, but it may be incomplete or inaccurate. Please analyze the invoice image and enhance/correct the extracted data.

Current extracted data:
${JSON.stringify(textractData, null, 2)}

Please:
1. Verify and correct any inaccurate information
2. Fill in missing fields that you can identify from the image
3. Improve the structure and completeness of line items
4. Ensure financial calculations are correct
5. Add any additional relevant information you can extract

Return the enhanced data in the same JSON structure as the input, but with improvements and corrections. Focus on:
- Completing missing vendor/customer information
- Improving line item descriptions and pricing
- Ensuring financial totals are accurate
- Adding any missing dates or reference numbers
- Correcting any obvious OCR errors

Return ONLY a valid JSON object with the enhanced data.`;
    }

    /**
     * Parse Bedrock response into structured data
     * @param {Object} response - Raw Bedrock response
     * @param {Object} textractData - Original Textract data (if enhancement mode)
     * @returns {Object} Structured invoice data
     */
    parseBedrockResponse(response, textractData = null) {
        try {
            // Extract content from Claude 3 response
            let content = '';
            if (response.content && Array.isArray(response.content)) {
                content = response.content.find(item => item.type === 'text')?.text || '';
            } else if (response.completion) {
                content = response.completion;
            } else if (typeof response === 'string') {
                content = response;
            }

            // Clean up the content to extract JSON
            const jsonMatch = content.match(/\{[\s\S]*\}/);
            if (!jsonMatch) {
                throw new Error('No JSON found in Bedrock response');
            }

            const extractedData = JSON.parse(jsonMatch[0]);
            
            // Check if document is NOT an invoice
            if (extractedData.isInvoice === false) {
                const docType = extractedData.documentType || 'documento desconocido';
                const reason = extractedData.reason || 'No se detectaron elementos de factura';
                throw new Error(`NOT_INVOICE: Este documento es un "${docType}". ${reason}`);
            }
            
            // Calculate confidence based on completeness
            const confidence = this.calculateBedrockConfidence(extractedData, textractData);
            
            // If confidence is too low (no critical invoice data), treat as not an invoice
            if (confidence < 20) {
                throw new Error('NOT_INVOICE: No se encontraron datos suficientes de factura en este documento. Puede ser una imagen, diagrama u otro tipo de archivo.');
            }
            
            // Add metadata
            extractedData.overallConfidence = confidence;
            extractedData.processingMode = textractData ? 'enhancement' : 'extraction';
            extractedData.isInvoice = true;
            
            return extractedData;
            
        } catch (error) {
            console.error('❌ Failed to parse Bedrock response:', error.message);
            
            // Re-throw NOT_INVOICE errors to be handled upstream
            if (error.message.startsWith('NOT_INVOICE:')) {
                throw error;
            }
            
            // Return fallback structure for other errors
            return {
                vendor: {},
                customer: {},
                invoiceDetails: {},
                lineItems: [],
                financials: {},
                overallConfidence: 0,
                processingMode: textractData ? 'enhancement' : 'extraction',
                parseError: error.message
            };
        }
    }

    /**
     * Calculate confidence score for Bedrock extraction
     * @param {Object} extractedData - Extracted data from Bedrock
     * @param {Object} textractData - Original Textract data (if available)
     * @returns {number} Confidence score (0-100)
     */
    calculateBedrockConfidence(extractedData, textractData = null) {
        let score = 0;
        let maxScore = 0;

        // Score based on data completeness
        const fields = [
            { path: 'vendor.name', weight: 15 },
            { path: 'vendor.address', weight: 10 },
            { path: 'customer.name', weight: 10 },
            { path: 'invoiceDetails.invoiceNumber', weight: 15 },
            { path: 'invoiceDetails.invoiceDate', weight: 10 },
            { path: 'financials.totalAmount', weight: 20 },
            { path: 'lineItems', weight: 20, isArray: true }
        ];

        for (const field of fields) {
            maxScore += field.weight;
            
            const value = this.getNestedValue(extractedData, field.path);
            
            if (field.isArray) {
                if (Array.isArray(value) && value.length > 0) {
                    score += field.weight;
                }
            } else {
                if (value && value !== null && value !== '') {
                    score += field.weight;
                }
            }
        }

        // Bonus points for enhancement mode (higher confidence in LLM corrections)
        if (textractData) {
            score += 10;
            maxScore += 10;
        }

        return Math.round((score / maxScore) * 100);
    }

    /**
     * Get nested object value by path
     * @param {Object} obj - Object to search
     * @param {string} path - Dot-separated path
     * @returns {*} Value at path or null
     */
    getNestedValue(obj, path) {
        return path.split('.').reduce((current, key) => {
            return current && current[key] !== undefined ? current[key] : null;
        }, obj);
    }

    /**
     * Determine if Bedrock should be used for a document
     * @param {Object} textractResult - Textract analysis result
     * @param {string} filePath - Document file path
     * @returns {boolean} True if Bedrock should be used
     */
    shouldUseBedrock(textractResult, filePath) {
        // Use Bedrock if Textract failed
        if (!textractResult || !textractResult.success) {
            console.log('🧠 Using Bedrock: Textract analysis failed');
            return true;
        }

        // Use Bedrock if confidence is low
        const confidenceThreshold = parseFloat(process.env.BEDROCK_CONFIDENCE_THRESHOLD) || 0.7;
        if (textractResult.confidence < confidenceThreshold) {
            console.log(`🧠 Using Bedrock: Low confidence (${textractResult.confidence} < ${confidenceThreshold})`);
            return true;
        }

        // Use Bedrock if critical fields are missing
        const data = textractResult.data;
        const criticalFieldsMissing = !data.vendor?.name || 
                                    !data.invoiceDetails?.invoiceNumber || 
                                    !data.financials?.totalAmount;
        
        if (criticalFieldsMissing) {
            console.log('🧠 Using Bedrock: Critical fields missing from Textract');
            return true;
        }

        // Use Bedrock for complex layouts (heuristic: few line items but high total)
        const hasComplexLayout = data.lineItems?.length < 3 && data.financials?.totalAmount > 1000;
        if (hasComplexLayout) {
            console.log('🧠 Using Bedrock: Complex document layout detected');
            return true;
        }

        console.log('✅ Textract data sufficient, skipping Bedrock');
        return false;
    }

    /**
     * Get available Bedrock models
     * @returns {Array} List of available models
     */
    getAvailableModels() {
        return [
            {
                id: 'anthropic.claude-3-haiku-20240307-v1:0',
                name: 'Claude 3 Haiku',
                description: 'Fast and cost-effective for simple extractions',
                supportsImages: true
            },
            {
                id: 'anthropic.claude-3-sonnet-20240229-v1:0',
                name: 'Claude 3 Sonnet',
                description: 'Balanced performance for complex documents',
                supportsImages: true
            },
            {
                id: 'anthropic.claude-3-opus-20240229-v1:0',
                name: 'Claude 3 Opus',
                description: 'Highest accuracy for challenging documents',
                supportsImages: true
            }
        ];
    }

    /**
     * Get service health status
     * @returns {Promise<Object>} Service health information
     */
    async getHealthStatus() {
        try {
            // Simple health check - verify AWS credentials are configured
            const hasCredentials = !!(process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY);
            
            return {
                service: 'bedrock',
                status: hasCredentials ? 'healthy' : 'unhealthy',
                region: process.env.AWS_REGION || 'us-east-1',
                model: this.defaultModel,
                maxTokens: this.maxTokens,
                temperature: this.temperature,
                availableModels: this.getAvailableModels().length,
                timestamp: new Date().toISOString()
            };
        } catch (error) {
            return {
                service: 'bedrock',
                status: 'unhealthy',
                error: error.message,
                timestamp: new Date().toISOString()
            };
        }
    }
}

// Create singleton instance
const bedrockService = new BedrockService();

export default bedrockService;