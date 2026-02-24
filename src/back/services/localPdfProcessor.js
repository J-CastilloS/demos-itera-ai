import fs from 'fs';

/**
 * Local PDF processor - placeholder for when AWS services are unavailable
 * This processor does NOT generate fake data - it returns an error indicating
 * that real AWS services are required for invoice processing
 */
class LocalPdfProcessor {
    constructor() {
        this.confidenceThreshold = 0.7;
    }

    /**
     * Process a PDF file locally - returns error since we cannot extract real data without AWS
     * @param {string} filePath - Path to the PDF file
     * @returns {Promise<Object>} Error result indicating AWS services are required
     */
    async processPdf(filePath) {
        try {
            console.log(`📄 Attempting local PDF processing: ${filePath}`);
            
            // Get file stats to verify file exists
            const stats = fs.statSync(filePath);
            const filename = filePath.split(/[/\\]/).pop();
            
            console.log(`📊 File size: ${stats.size} bytes`);
            console.log(`⚠️ AWS services are required for invoice data extraction`);
            console.log(`⚠️ Local processing cannot extract real invoice data`);
            
            // Return error - we cannot extract real data without AWS services
            return {
                success: false,
                error: 'Los servicios de AWS (Textract/Bedrock) son necesarios para extraer datos de facturas. Por favor configure las credenciales de AWS correctamente.',
                confidence: 0,
                extractionMethod: 'none',
                fileInfo: {
                    filename: filename,
                    size: stats.size,
                    created: stats.birthtime,
                    modified: stats.mtime
                }
            };
            
        } catch (error) {
            console.error(`❌ Local PDF processing failed: ${error.message}`);
            return {
                success: false,
                error: error.message,
                confidence: 0,
                extractionMethod: 'none'
            };
        }
    }

    /**
     * Get service health status
     * @returns {Object} Health status
     */
    getHealthStatus() {
        return {
            service: 'localPdfProcessor',
            status: 'unavailable',
            message: 'El procesador local no puede extraer datos reales de facturas. Se requieren servicios de AWS.',
            capabilities: [],
            timestamp: new Date().toISOString()
        };
    }
}

// Create singleton instance
const localPdfProcessor = new LocalPdfProcessor();

export default localPdfProcessor;
