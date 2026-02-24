import textractService from './textractService.js';
import bedrockService from './bedrockService.js';
import localPdfProcessor from './localPdfProcessor.js';
import { statSync } from 'fs';
import path from 'path';

/**
 * Service selection logic for choosing appropriate AWS service
 * Handles service failures and fallbacks with intelligent routing
 */
class ServiceSelector {
    constructor() {
        this.serviceHealth = {
            textract: { status: 'unknown', lastCheck: null, failures: 0 },
            bedrock: { status: 'unknown', lastCheck: null, failures: 0 }
        };
        this.healthCheckInterval = 5 * 60 * 1000; // 5 minutes
        this.maxFailures = 3;
        this.fallbackStrategy = 'adaptive'; // 'textract-first', 'bedrock-first', 'adaptive'
    }

    /**
     * Select the appropriate service for document processing
     * @param {string} filePath - Path to the document
     * @param {Object} options - Processing options
     * @returns {Promise<Object>} Service selection result
     */
    async selectService(filePath, options = {}) {
        try {
            console.log(`🎯 Selecting service for: ${path.basename(filePath)}`);
            
            // Analyze document characteristics
            const documentAnalysis = await this.analyzeDocument(filePath);
            
            // Check service health
            await this.updateServiceHealth();
            
            // Determine optimal service based on multiple factors
            const serviceDecision = this.makeServiceDecision(documentAnalysis, options);
            
            console.log(`📊 Service decision: ${serviceDecision.primary} (confidence: ${serviceDecision.confidence}%)`);
            
            return {
                primary: serviceDecision.primary,
                fallback: serviceDecision.fallback,
                confidence: serviceDecision.confidence,
                reasoning: serviceDecision.reasoning,
                documentAnalysis,
                serviceHealth: { ...this.serviceHealth }
            };
            
        } catch (error) {
            console.error('❌ Service selection failed:', error.message);
            
            // Return safe fallback
            return {
                primary: 'textract',
                fallback: 'bedrock',
                confidence: 50,
                reasoning: ['Service selection failed, using default fallback'],
                error: error.message
            };
        }
    }

    /**
     * Analyze document characteristics to inform service selection
     * @param {string} filePath - Path to the document
     * @returns {Promise<Object>} Document analysis
     */
    async analyzeDocument(filePath) {
        try {
            const stats = statSync(filePath);
            const extension = path.extname(filePath).toLowerCase();
            const filename = path.basename(filePath);
            
            const analysis = {
                filename,
                extension,
                size: stats.size,
                sizeCategory: this.categorizeFileSize(stats.size),
                complexity: this.estimateComplexity(filename, extension, stats.size),
                isImage: ['.png', '.jpg', '.jpeg'].includes(extension),
                isPdf: extension === '.pdf',
                estimatedPages: this.estimatePageCount(stats.size, extension),
                processingDifficulty: 'medium' // Will be determined by multiple factors
            };
            
            // Determine processing difficulty
            analysis.processingDifficulty = this.assessProcessingDifficulty(analysis);
            
            return analysis;
            
        } catch (error) {
            console.warn('⚠️ Document analysis failed:', error.message);
            return {
                filename: path.basename(filePath),
                extension: path.extname(filePath).toLowerCase(),
                size: 0,
                sizeCategory: 'unknown',
                complexity: 'medium',
                isImage: false,
                isPdf: false,
                estimatedPages: 1,
                processingDifficulty: 'medium'
            };
        }
    }

    /**
     * Make service selection decision based on analysis
     * @param {Object} documentAnalysis - Document analysis results
     * @param {Object} options - Processing options
     * @returns {Object} Service decision
     */
    makeServiceDecision(documentAnalysis, options = {}) {
        const reasoning = [];
        let primaryService = 'textract';
        let fallbackService = 'bedrock';
        let confidence = 70; // Base confidence

        // Factor 1: Service health
        const textractHealthy = this.serviceHealth.textract.status === 'healthy';
        const bedrockHealthy = this.serviceHealth.bedrock.status === 'healthy';
        
        if (!textractHealthy && bedrockHealthy) {
            primaryService = 'bedrock';
            fallbackService = 'textract';
            confidence -= 20;
            reasoning.push('Textract unhealthy, using Bedrock');
        } else if (!bedrockHealthy && textractHealthy) {
            primaryService = 'textract';
            fallbackService = 'bedrock';
            reasoning.push('Bedrock unhealthy, using Textract');
        } else if (!textractHealthy && !bedrockHealthy) {
            confidence = 30;
            reasoning.push('Both services unhealthy, attempting Textract first');
        }

        // Factor 2: Document complexity
        if (documentAnalysis.processingDifficulty === 'high') {
            if (primaryService === 'textract' && bedrockHealthy) {
                primaryService = 'bedrock';
                fallbackService = 'textract';
                confidence += 15;
                reasoning.push('High complexity document, preferring Bedrock');
            }
        } else if (documentAnalysis.processingDifficulty === 'low') {
            if (primaryService === 'bedrock' && textractHealthy) {
                primaryService = 'textract';
                fallbackService = 'bedrock';
                confidence += 10;
                reasoning.push('Low complexity document, preferring Textract for speed');
            }
        }

        // Factor 3: File type optimization
        if (documentAnalysis.isPdf && documentAnalysis.estimatedPages > 5) {
            if (primaryService === 'textract' && bedrockHealthy) {
                primaryService = 'bedrock';
                fallbackService = 'textract';
                confidence += 10;
                reasoning.push('Multi-page PDF, Bedrock may handle better');
            }
        }

        // Factor 4: File size considerations
        if (documentAnalysis.sizeCategory === 'large') {
            confidence -= 10;
            reasoning.push('Large file may have processing challenges');
        } else if (documentAnalysis.sizeCategory === 'small') {
            confidence += 5;
            reasoning.push('Small file should process reliably');
        }

        // Factor 5: User preferences or overrides
        if (options.preferredService) {
            if (options.preferredService === 'textract' && textractHealthy) {
                primaryService = 'textract';
                fallbackService = 'bedrock';
                reasoning.push('User preference: Textract');
            } else if (options.preferredService === 'bedrock' && bedrockHealthy) {
                primaryService = 'bedrock';
                fallbackService = 'textract';
                reasoning.push('User preference: Bedrock');
            }
        }

        // Factor 6: Fallback strategy
        if (this.fallbackStrategy === 'textract-first') {
            primaryService = 'textract';
            fallbackService = 'bedrock';
            reasoning.push('Strategy: Textract-first');
        } else if (this.fallbackStrategy === 'bedrock-first') {
            primaryService = 'bedrock';
            fallbackService = 'textract';
            reasoning.push('Strategy: Bedrock-first');
        }

        // Ensure confidence is within bounds
        confidence = Math.max(10, Math.min(95, confidence));

        return {
            primary: primaryService,
            fallback: fallbackService,
            confidence,
            reasoning
        };
    }

    /**
     * Update service health status
     * @returns {Promise<void>}
     */
    async updateServiceHealth() {
        const now = Date.now();
        
        // Check if health check is needed
        const needsTextractCheck = !this.serviceHealth.textract.lastCheck || 
            (now - this.serviceHealth.textract.lastCheck) > this.healthCheckInterval;
            
        const needsBedrockCheck = !this.serviceHealth.bedrock.lastCheck || 
            (now - this.serviceHealth.bedrock.lastCheck) > this.healthCheckInterval;

        // Check Textract health
        if (needsTextractCheck) {
            try {
                const textractHealth = await textractService.getHealthStatus();
                this.serviceHealth.textract = {
                    status: textractHealth.status,
                    lastCheck: now,
                    failures: textractHealth.status === 'healthy' ? 0 : this.serviceHealth.textract.failures + 1
                };
            } catch (error) {
                this.serviceHealth.textract = {
                    status: 'unhealthy',
                    lastCheck: now,
                    failures: this.serviceHealth.textract.failures + 1
                };
            }
        }

        // Check Bedrock health
        if (needsBedrockCheck) {
            try {
                const bedrockHealth = await bedrockService.getHealthStatus();
                this.serviceHealth.bedrock = {
                    status: bedrockHealth.status,
                    lastCheck: now,
                    failures: bedrockHealth.status === 'healthy' ? 0 : this.serviceHealth.bedrock.failures + 1
                };
            } catch (error) {
                this.serviceHealth.bedrock = {
                    status: 'unhealthy',
                    lastCheck: now,
                    failures: this.serviceHealth.bedrock.failures + 1
                };
            }
        }
    }

    /**
     * Categorize file size
     * @param {number} size - File size in bytes
     * @returns {string} Size category
     */
    categorizeFileSize(size) {
        if (size < 100 * 1024) return 'small'; // < 100KB
        if (size < 1024 * 1024) return 'medium'; // < 1MB
        if (size < 5 * 1024 * 1024) return 'large'; // < 5MB
        return 'very-large'; // >= 5MB
    }

    /**
     * Estimate document complexity
     * @param {string} filename - File name
     * @param {string} extension - File extension
     * @param {number} size - File size
     * @returns {string} Complexity estimate
     */
    estimateComplexity(filename, extension, size) {
        let complexity = 'medium';
        
        // File size factor
        if (size > 2 * 1024 * 1024) complexity = 'high'; // > 2MB
        if (size < 200 * 1024) complexity = 'low'; // < 200KB
        
        // File type factor
        if (extension === '.pdf') {
            // PDFs can be complex
            if (size > 1024 * 1024) complexity = 'high';
        } else if (['.png', '.jpg', '.jpeg'].includes(extension)) {
            // Images are generally simpler for OCR
            if (complexity === 'medium') complexity = 'low';
        }
        
        // Filename hints
        const lowerFilename = filename.toLowerCase();
        if (lowerFilename.includes('scan') || lowerFilename.includes('photo')) {
            complexity = 'high'; // Scanned documents are harder
        }
        if (lowerFilename.includes('simple') || lowerFilename.includes('basic')) {
            complexity = 'low';
        }
        
        return complexity;
    }

    /**
     * Estimate page count based on file size and type
     * @param {number} size - File size in bytes
     * @param {string} extension - File extension
     * @returns {number} Estimated page count
     */
    estimatePageCount(size, extension) {
        if (extension === '.pdf') {
            // Rough estimate: 50KB per page for PDF
            return Math.max(1, Math.round(size / (50 * 1024)));
        } else {
            // Images are single page
            return 1;
        }
    }

    /**
     * Assess overall processing difficulty
     * @param {Object} analysis - Document analysis
     * @returns {string} Processing difficulty
     */
    assessProcessingDifficulty(analysis) {
        let score = 0;
        
        // Size factor
        if (analysis.sizeCategory === 'small') score -= 1;
        if (analysis.sizeCategory === 'large') score += 1;
        if (analysis.sizeCategory === 'very-large') score += 2;
        
        // Complexity factor
        if (analysis.complexity === 'low') score -= 1;
        if (analysis.complexity === 'high') score += 2;
        
        // Page count factor
        if (analysis.estimatedPages > 3) score += 1;
        if (analysis.estimatedPages > 10) score += 2;
        
        // File type factor
        if (analysis.isPdf && analysis.estimatedPages > 1) score += 1;
        
        // Determine difficulty
        if (score <= -1) return 'low';
        if (score >= 3) return 'high';
        return 'medium';
    }

    /**
     * Execute processing with selected service and fallback
     * @param {string} filePath - Path to document
     * @param {Object} serviceSelection - Service selection result
     * @returns {Promise<Object>} Processing result
     */
    async executeWithFallback(filePath, serviceSelection) {
        const { primary, fallback } = serviceSelection;
        
        try {
            console.log(`🚀 Attempting processing with ${primary} service`);
            
            // Try primary service
            const primaryResult = await this.executeService(primary, filePath);
            
            if (primaryResult.success) {
                console.log(`✅ ${primary} processing successful`);
                return {
                    ...primaryResult,
                    serviceUsed: primary,
                    fallbackUsed: false
                };
            }
            
            // Check if primary failed due to AWS permissions - use local processor
            if (primaryResult.error && (
                primaryResult.error.includes('not authorized') || 
                primaryResult.error.includes('AccessDenied') ||
                primaryResult.error.includes('textract:AnalyzeExpense') ||
                primaryResult.error.includes('bedrock:InvokeModel')
            )) {
                console.log(`🔧 AWS service unavailable, using local PDF processor`);
                const localResult = await localPdfProcessor.processPdf(filePath);
                
                if (localResult.success) {
                    console.log(`✅ Local PDF processing successful`);
                    return {
                        ...localResult,
                        serviceUsed: 'hybrid', // Use 'hybrid' for database compatibility
                        fallbackUsed: true,
                        primaryError: primaryResult.error
                    };
                }
            }
            
            // Primary failed, try fallback
            console.log(`⚠️ ${primary} failed, trying ${fallback} fallback`);
            const fallbackResult = await this.executeService(fallback, filePath, primaryResult.data);
            
            if (fallbackResult.success) {
                console.log(`✅ ${fallback} fallback successful`);
                return {
                    ...fallbackResult,
                    serviceUsed: fallback,
                    fallbackUsed: true,
                    primaryError: primaryResult.error
                };
            }
            
            // Check if fallback also failed due to AWS permissions - use local processor
            if (fallbackResult.error && (
                fallbackResult.error.includes('not authorized') || 
                fallbackResult.error.includes('AccessDenied') ||
                fallbackResult.error.includes('textract:AnalyzeExpense') ||
                fallbackResult.error.includes('bedrock:InvokeModel')
            )) {
                console.log(`🔧 Both AWS services unavailable, using local PDF processor`);
                const localResult = await localPdfProcessor.processPdf(filePath);
                
                if (localResult.success) {
                    console.log(`✅ Local PDF processing successful`);
                    return {
                        ...localResult,
                        serviceUsed: 'hybrid', // Use 'hybrid' for database compatibility
                        fallbackUsed: true,
                        primaryError: primaryResult.error,
                        fallbackError: fallbackResult.error
                    };
                }
            }
            
            // Both failed
            console.error(`❌ Both ${primary} and ${fallback} failed`);
            return {
                success: false,
                error: `Both services failed. ${primary}: ${primaryResult.error}, ${fallback}: ${fallbackResult.error}`,
                serviceUsed: null,
                fallbackUsed: true,
                primaryError: primaryResult.error,
                fallbackError: fallbackResult.error
            };
            
        } catch (error) {
            console.error('❌ Service execution failed:', error.message);
            return {
                success: false,
                error: error.message,
                serviceUsed: null,
                fallbackUsed: false
            };
        }
    }

    /**
     * Execute a specific service
     * @param {string} serviceName - Service name ('textract' or 'bedrock')
     * @param {string} filePath - Path to document
     * @param {Object} existingData - Existing data for enhancement (Bedrock only)
     * @returns {Promise<Object>} Service result
     */
    async executeService(serviceName, filePath, existingData = null) {
        try {
            if (serviceName === 'textract') {
                return await textractService.analyzeInvoice(filePath);
            } else if (serviceName === 'bedrock') {
                return await bedrockService.analyzeInvoice(filePath, existingData);
            } else {
                throw new Error(`Unknown service: ${serviceName}`);
            }
        } catch (error) {
            // Check if it's an AWS permissions error or any AWS-related error
            if (error.message.includes('not authorized') || 
                error.message.includes('AccessDenied') ||
                error.message.includes('textract:AnalyzeExpense') ||
                error.message.includes('bedrock:InvokeModel') ||
                error.message.includes('All extraction methods failed')) {
                console.log(`🔧 AWS service unavailable, using local PDF processor instead of ${serviceName}`);
                return await localPdfProcessor.processPdf(filePath);
            }
            
            return {
                success: false,
                error: error.message,
                data: null
            };
        }
    }

    /**
     * Get service selector statistics
     * @returns {Object} Statistics
     */
    getStats() {
        return {
            serviceHealth: { ...this.serviceHealth },
            fallbackStrategy: this.fallbackStrategy,
            healthCheckInterval: this.healthCheckInterval,
            maxFailures: this.maxFailures
        };
    }

    /**
     * Update fallback strategy
     * @param {string} strategy - New strategy ('textract-first', 'bedrock-first', 'adaptive')
     */
    setFallbackStrategy(strategy) {
        const validStrategies = ['textract-first', 'bedrock-first', 'adaptive'];
        if (validStrategies.includes(strategy)) {
            this.fallbackStrategy = strategy;
            console.log(`📋 Fallback strategy updated to: ${strategy}`);
        } else {
            throw new Error(`Invalid strategy. Must be one of: ${validStrategies.join(', ')}`);
        }
    }

    /**
     * Force health check for all services
     * @returns {Promise<Object>} Health check results
     */
    async forceHealthCheck() {
        // Reset last check times to force immediate check
        this.serviceHealth.textract.lastCheck = null;
        this.serviceHealth.bedrock.lastCheck = null;
        
        await this.updateServiceHealth();
        
        return { ...this.serviceHealth };
    }
}

// Create singleton instance
const serviceSelector = new ServiceSelector();

export default serviceSelector;