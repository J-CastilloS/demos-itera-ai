import bedrockService from './bedrockService.js';

describe('BedrockService', () => {
    describe('Service Configuration', () => {
        test('should initialize with default configuration', () => {
            expect(bedrockService).toBeDefined();
            expect(bedrockService.defaultModel).toBeDefined();
            expect(bedrockService.maxTokens).toBeGreaterThan(0);
            expect(bedrockService.temperature).toBeGreaterThanOrEqual(0);
        });

        test('should return available models', () => {
            const models = bedrockService.getAvailableModels();
            expect(Array.isArray(models)).toBe(true);
            expect(models.length).toBeGreaterThan(0);
            expect(models[0]).toHaveProperty('id');
            expect(models[0]).toHaveProperty('name');
            expect(models[0]).toHaveProperty('supportsImages');
        });
    });

    describe('Utility Methods', () => {
        test('should get correct MIME type for file extensions', () => {
            expect(bedrockService.getMimeType('pdf')).toBe('application/pdf');
            expect(bedrockService.getMimeType('png')).toBe('image/png');
            expect(bedrockService.getMimeType('jpg')).toBe('image/jpeg');
            expect(bedrockService.getMimeType('jpeg')).toBe('image/jpeg');
            expect(bedrockService.getMimeType('unknown')).toBe('application/octet-stream');
        });

        test('should get nested values correctly', () => {
            const testObj = {
                vendor: {
                    name: 'Test Company',
                    address: '123 Main St'
                },
                lineItems: [
                    { description: 'Item 1' }
                ]
            };

            expect(bedrockService.getNestedValue(testObj, 'vendor.name')).toBe('Test Company');
            expect(bedrockService.getNestedValue(testObj, 'vendor.address')).toBe('123 Main St');
            expect(bedrockService.getNestedValue(testObj, 'vendor.phone')).toBeNull();
            expect(bedrockService.getNestedValue(testObj, 'lineItems')).toEqual([{ description: 'Item 1' }]);
        });

        test('should calculate confidence scores correctly', () => {
            const completeData = {
                vendor: { name: 'Test Vendor', address: '123 Main St' },
                customer: { name: 'Test Customer' },
                invoiceDetails: { invoiceNumber: 'INV-001', invoiceDate: '2024-01-15' },
                financials: { totalAmount: 100 },
                lineItems: [{ description: 'Item 1' }]
            };

            const confidence = bedrockService.calculateBedrockConfidence(completeData);
            expect(confidence).toBeGreaterThan(80); // Should be high for complete data

            const incompleteData = {
                vendor: {},
                customer: {},
                invoiceDetails: {},
                financials: {},
                lineItems: []
            };

            const lowConfidence = bedrockService.calculateBedrockConfidence(incompleteData);
            expect(lowConfidence).toBeLessThan(20); // Should be low for incomplete data
        });
    });

    describe('Decision Logic', () => {
        test('should recommend Bedrock for failed Textract results', () => {
            const failedResult = { success: false, error: 'Analysis failed' };
            expect(bedrockService.shouldUseBedrock(failedResult, 'test.pdf')).toBe(true);
        });

        test('should recommend Bedrock for low confidence results', () => {
            const lowConfidenceResult = {
                success: true,
                confidence: 0.5, // Below default threshold of 0.7
                data: {
                    vendor: { name: 'Test' },
                    invoiceDetails: { invoiceNumber: 'INV-001' },
                    financials: { totalAmount: 100 }
                }
            };
            expect(bedrockService.shouldUseBedrock(lowConfidenceResult, 'test.pdf')).toBe(true);
        });

        test('should recommend Bedrock for missing critical fields', () => {
            const missingFieldsResult = {
                success: true,
                confidence: 0.9,
                data: {
                    vendor: {}, // Missing name
                    invoiceDetails: {}, // Missing invoice number
                    financials: {} // Missing total amount
                }
            };
            expect(bedrockService.shouldUseBedrock(missingFieldsResult, 'test.pdf')).toBe(true);
        });

        test('should skip Bedrock for good Textract results', () => {
            const goodResult = {
                success: true,
                confidence: 0.9,
                data: {
                    vendor: { name: 'Test Vendor' },
                    invoiceDetails: { invoiceNumber: 'INV-001' },
                    financials: { totalAmount: 100 },
                    lineItems: [
                        { description: 'Item 1' },
                        { description: 'Item 2' },
                        { description: 'Item 3' }
                    ]
                }
            };
            expect(bedrockService.shouldUseBedrock(goodResult, 'test.pdf')).toBe(false);
        });
    });

    describe('Prompt Generation', () => {
        test('should create extraction prompt', () => {
            const prompt = bedrockService.createExtractionPrompt();
            expect(typeof prompt).toBe('string');
            expect(prompt).toContain('JSON');
            expect(prompt).toContain('vendor');
            expect(prompt).toContain('customer');
            expect(prompt).toContain('invoiceDetails');
            expect(prompt).toContain('financials');
        });

        test('should create enhancement prompt with existing data', () => {
            const existingData = {
                vendor: { name: 'Test Vendor' },
                financials: { totalAmount: 100 }
            };
            const prompt = bedrockService.createEnhancementPrompt(existingData);
            expect(typeof prompt).toBe('string');
            expect(prompt).toContain('enhance');
            expect(prompt).toContain('Test Vendor');
            expect(prompt).toContain('100');
        });
    });

    describe('Response Parsing', () => {
        test('should parse valid JSON response', () => {
            const mockResponse = {
                content: [{
                    type: 'text',
                    text: 'Here is the extracted data: {"vendor":{"name":"Test"},"customer":{},"invoiceDetails":{},"financials":{},"lineItems":[]}'
                }]
            };

            const result = bedrockService.parseBedrockResponse(mockResponse);
            expect(result).toHaveProperty('vendor');
            expect(result.vendor.name).toBe('Test');
            expect(result).toHaveProperty('overallConfidence');
            expect(result).toHaveProperty('processingMode');
        });

        test('should handle invalid JSON response gracefully', () => {
            const mockResponse = {
                content: [{
                    type: 'text',
                    text: 'This is not valid JSON'
                }]
            };

            const result = bedrockService.parseBedrockResponse(mockResponse);
            expect(result).toHaveProperty('vendor');
            expect(result).toHaveProperty('parseError');
            expect(result.overallConfidence).toBe(0);
        });
    });

    describe('Health Status', () => {
        test('should return health status', async () => {
            const health = await bedrockService.getHealthStatus();
            expect(health).toHaveProperty('service');
            expect(health).toHaveProperty('status');
            expect(health).toHaveProperty('timestamp');
            expect(health.service).toBe('bedrock');
        });
    });
});