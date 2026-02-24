import textractService from './textractService.js';
import bedrockService from './bedrockService.js';
import serviceSelector from './serviceSelector.js';
import databaseService from './databaseService.js';
import { statSync } from 'fs';

/**
 * Data extraction service that coordinates between Textract and database
 * Handles the complete extraction workflow and data transformation
 */
class DataExtractionService {
    constructor() {
        this.lowConfidenceThreshold = parseFloat(process.env.TEXTRACT_CONFIDENCE_THRESHOLD) || 0.8;
    }

    /**
     * Extract data from an invoice document and store in database
     * Uses intelligent service selection with fallback strategies
     * @param {string} invoiceId - Database invoice ID
     * @param {string} filePath - Path to the invoice file
     * @param {Object} options - Processing options
     * @returns {Promise<Object>} Extraction result with processed data
     */
    async extractInvoiceData(invoiceId, filePath, options = {}) {
        try {
            console.log(`🔍 Starting intelligent data extraction for invoice: ${invoiceId}`);
            
            // Update invoice status to processing
            await databaseService.updateInvoiceStatus(invoiceId, 'processing');
            
            // Step 1: Select appropriate service
            console.log(`🎯 Step 1: Selecting optimal service...`);
            const serviceSelection = await serviceSelector.selectService(filePath, options);
            
            // Step 2: Execute processing with fallback
            console.log(`⚙️ Step 2: Executing processing with ${serviceSelection.primary} (fallback: ${serviceSelection.fallback})...`);
            const processingResult = await serviceSelector.executeWithFallback(filePath, serviceSelection);
            
            // Step 3: Handle complete failure
            if (!processingResult.success) {
                await databaseService.updateInvoiceStatus(invoiceId, 'error', processingResult.error);
                throw new Error(`All extraction methods failed: ${processingResult.error}`);
            }

            // Step 4: Transform and validate data
            const processedData = this.transformToProcessedData(invoiceId, processingResult.data);
            processedData.extractionMethod = processingResult.serviceUsed;
            processedData.fallbackUsed = processingResult.fallbackUsed;
            
            // Step 4.5: Validate this is actually an invoice (has minimum required data)
            const isValidInvoice = this.validateIsInvoice(processedData);
            if (!isValidInvoice.valid) {
                await databaseService.updateInvoiceStatus(invoiceId, 'error', isValidInvoice.reason);
                throw new Error(isValidInvoice.reason);
            }
            
            // Step 5: Analyze confidence and flag issues
            const confidenceFlags = this.analyzeConfidence(processingResult.data);
            
            // Step 6: Log processing patterns for future improvement
            await this.logProcessingPattern(invoiceId, filePath, {
                serviceSelection,
                processingResult,
                confidence: processingResult.confidence,
                fallbackUsed: processingResult.fallbackUsed
            });
            
            // Step 7: Store processed data in database
            const savedData = await databaseService.createProcessedData(processedData);
            
            // Step 8: Update invoice status to completed
            await databaseService.updateInvoiceStatus(invoiceId, 'completed');
            
            console.log(`✅ Intelligent data extraction completed for invoice: ${invoiceId} (service: ${processingResult.serviceUsed})`);
            
            return {
                success: true,
                invoiceId,
                processedDataId: savedData.id,
                confidence: processingResult.confidence,
                confidenceFlags,
                extractionMethod: processingResult.serviceUsed,
                fallbackUsed: processingResult.fallbackUsed,
                serviceSelection,
                extractedFields: this.getExtractedFieldsSummary(processedData)
            };
            
        } catch (error) {
            console.error(`❌ Intelligent data extraction failed for invoice ${invoiceId}:`, error.message);
            
            // Update invoice status to error
            await databaseService.updateInvoiceStatus(invoiceId, 'error', error.message);
            
            return {
                success: false,
                invoiceId,
                error: error.message,
                confidence: 0,
                extractionMethod: 'failed'
            };
        }
    }

    /**
     * Transform extracted data to database-compatible format
     * Handles both Textract and Bedrock data formats
     * @param {string} documentId - Invoice document ID
     * @param {Object} extractedData - Parsed data from Textract or Bedrock
     * @returns {Object} Database-compatible processed data
     */
    transformToProcessedData(documentId, extractedData) {
        // Handle Bedrock format (has processingMode or specific Bedrock markers)
        if (extractedData.processingMode || extractedData.parseError !== undefined) {
            return this.transformBedrockData(documentId, extractedData);
        }
        
        // Handle Textract format (legacy) - has overallConfidence and specific structure
        return this.transformTextractData(documentId, extractedData);
    }

    /**
     * Transform Bedrock data to database format
     * @param {string} documentId - Invoice document ID
     * @param {Object} bedrockData - Structured Bedrock data
     * @returns {Object} Database-compatible processed data
     */
    transformBedrockData(documentId, bedrockData) {
        const processedData = {
            documentId,
            
            // Vendor information
            vendorName: bedrockData.vendor?.name || null,
            vendorAddress: bedrockData.vendor?.address || null,
            vendorTaxId: bedrockData.vendor?.taxId || null,
            vendorPhone: bedrockData.vendor?.phone || null,
            vendorEmail: bedrockData.vendor?.email || null,
            
            // Customer information
            customerName: bedrockData.customer?.name || null,
            customerAddress: bedrockData.customer?.address || null,
            customerTaxId: bedrockData.customer?.taxId || null,
            
            // Invoice details
            invoiceNumber: bedrockData.invoiceDetails?.invoiceNumber || null,
            invoiceDate: bedrockData.invoiceDetails?.invoiceDate || null,
            dueDate: bedrockData.invoiceDetails?.dueDate || null,
            currency: bedrockData.invoiceDetails?.currency || 'USD',
            
            // Financial totals
            subtotal: bedrockData.financials?.subtotal || 0,
            taxAmount: bedrockData.financials?.taxAmount || 0,
            discountAmount: bedrockData.financials?.discountAmount || 0,
            totalAmount: bedrockData.financials?.totalAmount || 0,
            
            // Processing metadata
            confidence: bedrockData.overallConfidence || 0,
            extractionMethod: bedrockData.processingMode === 'enhancement' ? 'bedrock-enhanced' : 'bedrock',
            
            // Line items
            lineItems: (bedrockData.lineItems || []).map(item => ({
                description: item.description || '',
                quantity: item.quantity || 1,
                unitPrice: item.unitPrice || 0,
                totalPrice: item.totalPrice || 0,
                taxRate: item.taxRate || null
            }))
        };

        // Validate and clean up financial data
        this.validateFinancialData(processedData);
        
        return processedData;
    }

    /**
     * Transform Textract data to database format (legacy method)
     * @param {string} documentId - Invoice document ID
     * @param {Object} textractData - Parsed Textract data
     * @returns {Object} Database-compatible processed data
     */
    transformTextractData(documentId, textractData) {
        const processedData = {
            documentId,
            
            // Vendor information
            vendorName: textractData.vendor?.name || null,
            vendorAddress: textractData.vendor?.address || null,
            vendorTaxId: null, // Not commonly extracted by Textract
            vendorPhone: textractData.vendor?.phone || null,
            vendorEmail: textractData.vendor?.email || null,
            
            // Customer information
            customerName: textractData.customer?.name || null,
            customerAddress: textractData.customer?.address || null,
            customerTaxId: null, // Not commonly extracted by Textract
            
            // Invoice details
            invoiceNumber: textractData.invoiceNumber || textractData.invoiceDetails?.invoiceNumber || null,
            invoiceDate: textractData.invoiceDate || textractData.invoiceDetails?.invoiceDate || null,
            dueDate: textractData.dueDate || textractData.invoiceDetails?.dueDate || null,
            currency: textractData.currency || this.detectCurrency(textractData) || 'USD',
            
            // Financial totals
            subtotal: textractData.subtotal || textractData.financials?.subtotal || 0,
            taxAmount: textractData.taxAmount || textractData.financials?.taxAmount || 0,
            discountAmount: textractData.discountAmount || 0, // Not commonly extracted by Textract
            totalAmount: textractData.totalAmount || textractData.financials?.totalAmount || 0,
            
            // Processing metadata
            confidence: textractData.overallConfidence || 0,
            extractionMethod: 'textract',
            
            // Line items
            lineItems: (textractData.lineItems || []).map(item => ({
                description: item.description || '',
                quantity: item.quantity || 1,
                unitPrice: item.unitPrice || 0,
                totalPrice: item.totalPrice || 0,
                taxRate: null // Not commonly extracted by Textract
            }))
        };

        // Validate and clean up financial data
        this.validateFinancialData(processedData);
        
        return processedData;
    }

    /**
     * Analyze confidence scores and flag uncertain data
     * @param {Object} textractData - Parsed Textract data
     * @returns {Object} Confidence analysis with flags
     */
    analyzeConfidence(textractData) {
        const flags = {
            lowConfidenceFields: [],
            missingCriticalFields: [],
            overallConfidence: textractData.overallConfidence,
            needsReview: false
        };

        // Check overall confidence
        if (textractData.overallConfidence < this.lowConfidenceThreshold) {
            flags.needsReview = true;
            flags.lowConfidenceFields.push({
                field: 'overall',
                confidence: textractData.overallConfidence,
                reason: 'Overall extraction confidence below threshold'
            });
        }

        // Check critical fields
        const criticalFields = [
            { 
                key: 'vendor.name', 
                label: 'Vendor Name', 
                value: textractData.vendor?.name 
            },
            { 
                key: 'invoiceNumber', 
                label: 'Invoice Number', 
                value: textractData.invoiceNumber || textractData.invoiceDetails?.invoiceNumber 
            },
            { 
                key: 'totalAmount', 
                label: 'Total Amount', 
                value: textractData.totalAmount || textractData.financials?.totalAmount 
            }
        ];

        for (const field of criticalFields) {
            if (!field.value || field.value === 0) {
                flags.missingCriticalFields.push({
                    field: field.key,
                    label: field.label,
                    reason: 'Critical field not extracted or has zero value'
                });
                flags.needsReview = true;
            }
        }

        // Check line items confidence
        const lineItems = textractData.lineItems || [];
        const lowConfidenceItems = lineItems.filter(item => 
            item.confidence && item.confidence < this.lowConfidenceThreshold
        );

        if (lowConfidenceItems.length > 0) {
            flags.lowConfidenceFields.push({
                field: 'lineItems',
                confidence: Math.min(...lowConfidenceItems.map(item => item.confidence)),
                reason: `${lowConfidenceItems.length} line items have low confidence`,
                count: lowConfidenceItems.length
            });
        }

        return flags;
    }

    /**
     * Detect currency from extracted data
     * @param {Object} textractData - Parsed Textract data
     * @returns {string} Currency code (default: USD)
     */
    detectCurrency(textractData) {
        // Simple currency detection based on common patterns
        // In a real implementation, this could be more sophisticated
        
        const currencyPatterns = {
            'USD': /\$|USD|dollar/i,
            'EUR': /€|EUR|euro/i,
            'GBP': /£|GBP|pound/i,
            'CAD': /CAD|C\$/i
        };

        // Check vendor address for country indicators
        const vendorAddress = textractData.vendor.address || '';
        
        for (const [currency, pattern] of Object.entries(currencyPatterns)) {
            if (pattern.test(vendorAddress)) {
                return currency;
            }
        }

        // Default to USD
        return 'USD';
    }

    /**
     * Validate that the processed data represents an actual invoice
     * @param {Object} processedData - Processed invoice data
     * @returns {Object} Validation result with valid flag and reason
     */
    validateIsInvoice(processedData) {
        // Check for minimum invoice indicators
        const hasVendor = !!processedData.vendorName;
        const hasAmount = processedData.totalAmount > 0 || processedData.subtotal > 0;
        const hasInvoiceNumber = !!processedData.invoiceNumber;
        const hasDate = !!processedData.invoiceDate;
        const hasLineItems = processedData.lineItems && processedData.lineItems.length > 0;
        const hasConfidence = processedData.confidence > 0;
        
        // Count how many invoice indicators we have
        const indicators = [hasVendor, hasAmount, hasInvoiceNumber, hasDate, hasLineItems].filter(Boolean).length;
        
        // If we have no confidence at all, it's likely not an invoice
        if (!hasConfidence || processedData.confidence < 15) {
            return {
                valid: false,
                reason: 'No se detectó información de factura en este documento. Puede ser una imagen, diagrama u otro tipo de archivo que no es una factura.'
            };
        }
        
        // Need at least 2 invoice indicators to consider it valid
        if (indicators < 2) {
            const missing = [];
            if (!hasVendor) missing.push('proveedor');
            if (!hasAmount) missing.push('monto');
            if (!hasInvoiceNumber) missing.push('número de factura');
            if (!hasDate) missing.push('fecha');
            if (!hasLineItems) missing.push('conceptos/líneas');
            
            return {
                valid: false,
                reason: `Este documento no parece ser una factura válida. No se encontraron: ${missing.join(', ')}. Solo se detectaron ${indicators} de 5 elementos típicos de una factura.`
            };
        }
        
        return { valid: true };
    }

    /**
     * Validate and clean up financial data
     * @param {Object} processedData - Processed data to validate
     */
    validateFinancialData(processedData) {
        // Ensure all financial values are numbers
        const financialFields = ['subtotal', 'taxAmount', 'discountAmount', 'totalAmount'];
        
        for (const field of financialFields) {
            if (typeof processedData[field] !== 'number' || isNaN(processedData[field])) {
                processedData[field] = 0;
            }
        }

        // Calculate missing values if possible
        if (processedData.totalAmount === 0 && processedData.subtotal > 0) {
            processedData.totalAmount = processedData.subtotal + processedData.taxAmount - processedData.discountAmount;
        }

        if (processedData.subtotal === 0 && processedData.totalAmount > 0) {
            processedData.subtotal = processedData.totalAmount - processedData.taxAmount + processedData.discountAmount;
        }

        // Validate line items
        for (const item of processedData.lineItems) {
            if (typeof item.quantity !== 'number' || item.quantity <= 0) {
                item.quantity = 1;
            }
            
            if (typeof item.unitPrice !== 'number' || isNaN(item.unitPrice)) {
                item.unitPrice = 0;
            }
            
            if (typeof item.totalPrice !== 'number' || isNaN(item.totalPrice)) {
                item.totalPrice = 0;
            }

            // Calculate missing price if possible
            if (item.totalPrice === 0 && item.unitPrice > 0) {
                item.totalPrice = item.unitPrice * item.quantity;
            }
            
            if (item.unitPrice === 0 && item.totalPrice > 0 && item.quantity > 0) {
                item.unitPrice = item.totalPrice / item.quantity;
            }
        }
    }

    /**
     * Get summary of extracted fields for reporting
     * @param {Object} processedData - Processed data
     * @returns {Object} Summary of extracted fields
     */
    getExtractedFieldsSummary(processedData) {
        const summary = {
            vendor: {
                name: !!processedData.vendorName,
                address: !!processedData.vendorAddress,
                phone: !!processedData.vendorPhone,
                email: !!processedData.vendorEmail
            },
            customer: {
                name: !!processedData.customerName,
                address: !!processedData.customerAddress
            },
            invoice: {
                number: !!processedData.invoiceNumber,
                date: !!processedData.invoiceDate,
                dueDate: !!processedData.dueDate
            },
            financials: {
                subtotal: processedData.subtotal > 0,
                taxAmount: processedData.taxAmount > 0,
                totalAmount: processedData.totalAmount > 0
            },
            lineItems: {
                count: processedData.lineItems.length,
                hasDescriptions: processedData.lineItems.filter(item => !!item.description).length,
                hasPrices: processedData.lineItems.filter(item => item.totalPrice > 0).length
            }
        };

        // Calculate extraction completeness score
        const totalFields = 12; // Total number of key fields we track
        let extractedFields = 0;
        
        extractedFields += Object.values(summary.vendor).filter(Boolean).length;
        extractedFields += Object.values(summary.customer).filter(Boolean).length;
        extractedFields += Object.values(summary.invoice).filter(Boolean).length;
        extractedFields += Object.values(summary.financials).filter(Boolean).length;
        
        summary.completenessScore = Math.round((extractedFields / totalFields) * 100);
        
        return summary;
    }

    /**
     * Log processing patterns for future improvement
     * @param {string} invoiceId - Invoice ID
     * @param {string} filePath - File path
     * @param {Object} processingInfo - Processing information
     */
    async logProcessingPattern(invoiceId, filePath, processingInfo) {
        try {
            const pattern = {
                invoiceId,
                filename: filePath.split('/').pop(),
                fileExtension: filePath.split('.').pop().toLowerCase(),
                fileSize: this.getFileSize(filePath),
                serviceSelection: processingInfo.serviceSelection,
                serviceUsed: processingInfo.processingResult?.serviceUsed,
                fallbackUsed: processingInfo.fallbackUsed || false,
                confidence: processingInfo.confidence || 0,
                success: processingInfo.processingResult?.success || false,
                timestamp: new Date().toISOString()
            };

            // Log to console for now (could be extended to store in database)
            console.log(`📊 Processing pattern logged:`, JSON.stringify(pattern, null, 2));
            
            // Store pattern in database for future analysis
            // This could be used to improve the service selection logic
            await this.storeProcessingPattern(pattern);
            
        } catch (error) {
            console.warn(`⚠️ Failed to log processing pattern: ${error.message}`);
        }
    }

    /**
     * Store processing pattern in database
     * @param {Object} pattern - Processing pattern data
     */
    async storeProcessingPattern(pattern) {
        try {
            // For now, just log. In a full implementation, this would store in a patterns table
            console.log(`💾 Pattern stored for analysis: ${pattern.filename} -> ${pattern.finalMethod}`);
            
            // Future enhancement: Store in database table for ML analysis
            // await databaseService.storeProcessingPattern(pattern);
            
        } catch (error) {
            console.warn(`⚠️ Failed to store processing pattern: ${error.message}`);
        }
    }

    /**
     * Get file size in bytes
     * @param {string} filePath - Path to file
     * @returns {number} File size in bytes
     */
    getFileSize(filePath) {
        try {
            const stats = statSync(filePath);
            return stats.size;
        } catch (error) {
            return 0;
        }
    }

    /**
     * Get extraction service health status
     * @returns {Promise<Object>} Service health information
     */
    async getHealthStatus() {
        try {
            const textractHealth = await textractService.getHealthStatus();
            const bedrockHealth = await bedrockService.getHealthStatus();
            const selectorStats = serviceSelector.getStats();
            
            const overallStatus = textractHealth.status === 'healthy' && bedrockHealth.status === 'healthy' 
                ? 'healthy' 
                : textractHealth.status === 'healthy' || bedrockHealth.status === 'healthy'
                ? 'degraded'
                : 'unhealthy';
            
            return {
                service: 'dataExtraction',
                status: overallStatus,
                dependencies: {
                    textract: textractHealth.status,
                    bedrock: bedrockHealth.status,
                    database: 'healthy' // Assume healthy if we can call this method
                },
                serviceSelector: selectorStats,
                capabilities: {
                    intelligentServiceSelection: true,
                    fallbackStrategies: true,
                    patternLogging: true,
                    adaptiveProcessing: true
                },
                confidenceThreshold: this.lowConfidenceThreshold,
                timestamp: new Date().toISOString()
            };
        } catch (error) {
            return {
                service: 'dataExtraction',
                status: 'unhealthy',
                error: error.message,
                timestamp: new Date().toISOString()
            };
        }
    }
}

// Create singleton instance
const dataExtractionService = new DataExtractionService();

export default dataExtractionService;