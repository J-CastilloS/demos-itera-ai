import { TextractClient, AnalyzeExpenseCommand } from '@aws-sdk/client-textract';
import { readFileSync } from 'fs';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

/**
 * AWS Textract service wrapper for invoice processing
 * Handles document analysis and data extraction using Amazon Textract
 */
class TextractService {
    constructor() {
        this.client = new TextractClient({
            region: process.env.AWS_REGION || 'us-east-1',
            credentials: {
                accessKeyId: process.env.AWS_ACCESS_KEY_ID,
                secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY
            }
        });
        
        this.confidenceThreshold = parseFloat(process.env.TEXTRACT_CONFIDENCE_THRESHOLD) || 0.8;
    }

    /**
     * Analyze an invoice document using Textract AnalyzeExpense
     * @param {string} filePath - Path to the document file
     * @returns {Promise<Object>} Parsed Textract response with extracted data
     */
    async analyzeInvoice(filePath) {
        try {
            console.log(`📄 Analyzing invoice with Textract: ${filePath}`);
            
            // Read file as bytes
            const documentBytes = readFileSync(filePath);
            
            // Create AnalyzeExpense command
            const command = new AnalyzeExpenseCommand({
                Document: {
                    Bytes: documentBytes
                }
            });

            // Execute Textract analysis
            const response = await this.client.send(command);
            
            console.log(`✅ Textract analysis completed for: ${filePath}`);
            
            // Parse and structure the response
            const parsedData = this.parseTextractResponse(response);
            
            return {
                success: true,
                data: parsedData,
                rawResponse: response,
                confidence: parsedData.overallConfidence,
                extractionMethod: 'textract'
            };
            
        } catch (error) {
            console.error(`❌ Textract analysis failed for ${filePath}:`, error.message);
            
            // Don't use mock data here - let the error propagate to serviceSelector
            return {
                success: false,
                error: error.message,
                data: null,
                confidence: 0,
                extractionMethod: 'textract'
            };
        }
    }

    /**
     * Parse Textract AnalyzeExpense response into structured data
     * @param {Object} response - Raw Textract response
     * @returns {Object} Structured invoice data
     */
    parseTextractResponse(response) {
        const parsedData = {
            vendor: {},
            customer: {},
            invoiceDetails: {},
            lineItems: [],
            financials: {},
            overallConfidence: 0
        };

        if (!response.ExpenseDocuments || response.ExpenseDocuments.length === 0) {
            console.warn('⚠️ No expense documents found in Textract response');
            return parsedData;
        }

        const expenseDocument = response.ExpenseDocuments[0];
        const confidenceScores = [];

        // Extract summary fields (vendor, invoice details, totals)
        if (expenseDocument.SummaryFields) {
            for (const field of expenseDocument.SummaryFields) {
                const fieldType = field.Type?.Text;
                const fieldValue = field.ValueDetection?.Text;
                const confidence = field.ValueDetection?.Confidence || 0;
                
                if (fieldValue && confidence >= this.confidenceThreshold) {
                    confidenceScores.push(confidence);
                    this.mapSummaryField(parsedData, fieldType, fieldValue, confidence);
                }
            }
        }

        // Extract line items
        if (expenseDocument.LineItemGroups) {
            for (const lineItemGroup of expenseDocument.LineItemGroups) {
                if (lineItemGroup.LineItems) {
                    for (const lineItem of lineItemGroup.LineItems) {
                        const parsedLineItem = this.parseLineItem(lineItem);
                        if (parsedLineItem) {
                            parsedData.lineItems.push(parsedLineItem);
                            confidenceScores.push(parsedLineItem.confidence);
                        }
                    }
                }
            }
        }

        // Calculate overall confidence
        parsedData.overallConfidence = confidenceScores.length > 0 
            ? confidenceScores.reduce((sum, conf) => sum + conf, 0) / confidenceScores.length 
            : 0;

        return parsedData;
    }

    /**
     * Map Textract summary fields to structured data
     * @param {Object} parsedData - Target data structure
     * @param {string} fieldType - Textract field type
     * @param {string} fieldValue - Extracted field value
     * @param {number} confidence - Confidence score
     */
    mapSummaryField(parsedData, fieldType, fieldValue, confidence) {
        switch (fieldType) {
            // Vendor information
            case 'VENDOR_NAME':
                parsedData.vendor.name = fieldValue;
                break;
            case 'VENDOR_ADDRESS':
                parsedData.vendor.address = fieldValue;
                break;
            case 'VENDOR_PHONE':
                parsedData.vendor.phone = fieldValue;
                break;
            case 'VENDOR_URL':
                parsedData.vendor.email = fieldValue; // Sometimes URL contains email
                break;

            // Invoice details
            case 'INVOICE_RECEIPT_ID':
                parsedData.invoiceDetails.invoiceNumber = fieldValue;
                break;
            case 'INVOICE_RECEIPT_DATE':
                parsedData.invoiceDetails.invoiceDate = this.parseDate(fieldValue);
                break;
            case 'DUE_DATE':
                parsedData.invoiceDetails.dueDate = this.parseDate(fieldValue);
                break;

            // Financial totals
            case 'SUBTOTAL':
                parsedData.financials.subtotal = this.parseAmount(fieldValue);
                break;
            case 'TAX':
                parsedData.financials.taxAmount = this.parseAmount(fieldValue);
                break;
            case 'TOTAL':
                parsedData.financials.totalAmount = this.parseAmount(fieldValue);
                break;

            // Customer information (less common in Textract)
            case 'RECEIVER_NAME':
                parsedData.customer.name = fieldValue;
                break;
            case 'RECEIVER_ADDRESS':
                parsedData.customer.address = fieldValue;
                break;

            default:
                // Log unknown field types for debugging
                console.log(`🔍 Unknown Textract field type: ${fieldType} = ${fieldValue}`);
                break;
        }
    }

    /**
     * Parse a line item from Textract response
     * @param {Object} lineItem - Textract line item object
     * @returns {Object|null} Parsed line item or null if invalid
     */
    parseLineItem(lineItem) {
        const parsedItem = {
            description: '',
            quantity: 1,
            unitPrice: 0,
            totalPrice: 0,
            confidence: 0
        };

        const confidenceScores = [];

        if (lineItem.LineItemExpenseFields) {
            for (const field of lineItem.LineItemExpenseFields) {
                const fieldType = field.Type?.Text;
                const fieldValue = field.ValueDetection?.Text;
                const confidence = field.ValueDetection?.Confidence || 0;

                if (fieldValue && confidence >= this.confidenceThreshold) {
                    confidenceScores.push(confidence);

                    switch (fieldType) {
                        case 'ITEM':
                            parsedItem.description = fieldValue;
                            break;
                        case 'QUANTITY':
                            parsedItem.quantity = this.parseNumber(fieldValue) || 1;
                            break;
                        case 'UNIT_PRICE':
                            parsedItem.unitPrice = this.parseAmount(fieldValue);
                            break;
                        case 'PRICE':
                            parsedItem.totalPrice = this.parseAmount(fieldValue);
                            break;
                    }
                }
            }
        }

        // Calculate confidence for this line item
        parsedItem.confidence = confidenceScores.length > 0 
            ? confidenceScores.reduce((sum, conf) => sum + conf, 0) / confidenceScores.length 
            : 0;

        // Return null if no meaningful data was extracted
        if (!parsedItem.description && parsedItem.totalPrice === 0) {
            return null;
        }

        return parsedItem;
    }

    /**
     * Parse date string into ISO format
     * @param {string} dateString - Date string from Textract
     * @returns {string|null} ISO date string or null if invalid
     */
    parseDate(dateString) {
        try {
            const date = new Date(dateString);
            return date.toISOString().split('T')[0]; // Return YYYY-MM-DD format
        } catch (error) {
            console.warn(`⚠️ Failed to parse date: ${dateString}`);
            return null;
        }
    }

    /**
     * Parse amount string into number
     * @param {string} amountString - Amount string from Textract
     * @returns {number} Parsed amount or 0 if invalid
     */
    parseAmount(amountString) {
        try {
            // Remove currency symbols and spaces, keep numbers and decimal points
            const cleanAmount = amountString.replace(/[^\d.-]/g, '');
            const amount = parseFloat(cleanAmount);
            return isNaN(amount) ? 0 : amount;
        } catch (error) {
            console.warn(`⚠️ Failed to parse amount: ${amountString}`);
            return 0;
        }
    }

    /**
     * Parse number string into integer
     * @param {string} numberString - Number string from Textract
     * @returns {number} Parsed number or 0 if invalid
     */
    parseNumber(numberString) {
        try {
            const number = parseInt(numberString.replace(/[^\d]/g, ''));
            return isNaN(number) ? 0 : number;
        } catch (error) {
            console.warn(`⚠️ Failed to parse number: ${numberString}`);
            return 0;
        }
    }

    /**
     * Check if extraction confidence is above threshold
     * @param {number} confidence - Confidence score (0-100)
     * @returns {boolean} True if confidence is acceptable
     */
    isConfidenceAcceptable(confidence) {
        return confidence >= this.confidenceThreshold;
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
                service: 'textract',
                status: hasCredentials ? 'healthy' : 'unhealthy',
                region: process.env.AWS_REGION || 'us-east-1',
                confidenceThreshold: this.confidenceThreshold,
                timestamp: new Date().toISOString()
            };
        } catch (error) {
            return {
                service: 'textract',
                status: 'unhealthy',
                error: error.message,
                timestamp: new Date().toISOString()
            };
        }
    }
}

// Create singleton instance
const textractService = new TextractService();

export default textractService;