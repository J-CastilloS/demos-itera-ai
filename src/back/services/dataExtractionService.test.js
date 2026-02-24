import dataExtractionService from './dataExtractionService.js';

describe('DataExtractionService', () => {
    describe('Service Initialization', () => {
        test('should initialize with proper configuration', async () => {
            const healthStatus = await dataExtractionService.getHealthStatus();
            
            expect(healthStatus).toHaveProperty('service', 'dataExtraction');
            expect(healthStatus).toHaveProperty('status');
            expect(healthStatus).toHaveProperty('dependencies');
            expect(healthStatus).toHaveProperty('confidenceThreshold');
            expect(healthStatus).toHaveProperty('timestamp');
        });
    });

    describe('Data Transformation', () => {
        test('should transform Textract data to database format', () => {
            const mockTextractData = {
                vendor: {
                    name: 'Test Vendor',
                    address: '123 Test St',
                    phone: '555-1234'
                },
                customer: {
                    name: 'Test Customer',
                    address: '456 Customer Ave'
                },
                invoiceDetails: {
                    invoiceNumber: 'INV-001',
                    invoiceDate: '2024-01-15',
                    dueDate: '2024-02-15'
                },
                financials: {
                    subtotal: 100,
                    taxAmount: 10,
                    totalAmount: 110
                },
                lineItems: [
                    {
                        description: 'Test Item',
                        quantity: 2,
                        unitPrice: 50,
                        totalPrice: 100,
                        confidence: 0.9
                    }
                ],
                overallConfidence: 0.85
            };

            const result = dataExtractionService.transformToProcessedData('test-doc-id', mockTextractData);
            
            expect(result.documentId).toBe('test-doc-id');
            expect(result.vendorName).toBe('Test Vendor');
            expect(result.customerName).toBe('Test Customer');
            expect(result.invoiceNumber).toBe('INV-001');
            expect(result.totalAmount).toBe(110);
            expect(result.lineItems).toHaveLength(1);
            expect(result.extractionMethod).toBe('textract');
        });

        test('should validate financial data', () => {
            const processedData = {
                subtotal: 'invalid',
                taxAmount: null,
                discountAmount: 0,
                totalAmount: 100,
                lineItems: [
                    {
                        quantity: 'invalid',
                        unitPrice: 50,
                        totalPrice: 0
                    }
                ]
            };

            dataExtractionService.validateFinancialData(processedData);
            
            expect(processedData.subtotal).toBe(100); // Should be calculated: 100 - 0 + 0
            expect(processedData.taxAmount).toBe(0);
            expect(processedData.lineItems[0].quantity).toBe(1);
            expect(processedData.lineItems[0].totalPrice).toBe(50); // Should be calculated
        });
    });

    describe('Confidence Analysis', () => {
        test('should analyze confidence and flag issues', () => {
            const mockTextractData = {
                vendor: { name: null }, // Missing critical field
                invoiceDetails: { invoiceNumber: 'INV-001' },
                financials: { totalAmount: 0 }, // Missing critical field
                lineItems: [
                    { confidence: 0.5 } // Low confidence item
                ],
                overallConfidence: 0.6 // Low overall confidence
            };

            const flags = dataExtractionService.analyzeConfidence(mockTextractData);
            
            expect(flags.needsReview).toBe(true);
            expect(flags.lowConfidenceFields).toHaveLength(2); // Overall + line items
            expect(flags.missingCriticalFields).toHaveLength(2); // Vendor name + total amount
        });

        test('should not flag high confidence extractions', () => {
            const mockTextractData = {
                vendor: { name: 'Test Vendor' },
                invoiceDetails: { invoiceNumber: 'INV-001' },
                financials: { totalAmount: 100 },
                lineItems: [
                    { confidence: 0.9 }
                ],
                overallConfidence: 0.9
            };

            const flags = dataExtractionService.analyzeConfidence(mockTextractData);
            
            expect(flags.needsReview).toBe(false);
            expect(flags.lowConfidenceFields).toHaveLength(0);
            expect(flags.missingCriticalFields).toHaveLength(0);
        });
    });

    describe('Currency Detection', () => {
        test('should detect currency from vendor address', () => {
            const testCases = [
                { address: '123 Main St, New York, USA $', expected: 'USD' },
                { address: '456 High St, London, UK £', expected: 'GBP' },
                { address: '789 Rue de la Paix, Paris, France €', expected: 'EUR' },
                { address: '321 Unknown St', expected: 'USD' } // Default
            ];

            for (const testCase of testCases) {
                const mockData = { vendor: { address: testCase.address } };
                const currency = dataExtractionService.detectCurrency(mockData);
                expect(currency).toBe(testCase.expected);
            }
        });
    });

    describe('Field Summary', () => {
        test('should generate extraction summary', () => {
            const mockProcessedData = {
                vendorName: 'Test Vendor',
                vendorAddress: null,
                customerName: 'Test Customer',
                invoiceNumber: 'INV-001',
                invoiceDate: '2024-01-15',
                totalAmount: 100,
                lineItems: [
                    { description: 'Item 1', totalPrice: 50 },
                    { description: '', totalPrice: 0 }
                ]
            };

            const summary = dataExtractionService.getExtractedFieldsSummary(mockProcessedData);
            
            expect(summary.vendor.name).toBe(true);
            expect(summary.vendor.address).toBe(false);
            expect(summary.lineItems.count).toBe(2);
            expect(summary.lineItems.hasDescriptions).toBe(1);
            expect(summary.lineItems.hasPrices).toBe(1);
            expect(summary.completenessScore).toBeGreaterThan(0);
        });
    });
});