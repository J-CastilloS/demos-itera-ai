import textractService from './textractService.js';

describe('TextractService', () => {
    describe('Service Initialization', () => {
        test('should initialize with proper configuration', async () => {
            const healthStatus = await textractService.getHealthStatus();
            
            expect(healthStatus).toHaveProperty('service', 'textract');
            expect(healthStatus).toHaveProperty('status');
            expect(healthStatus).toHaveProperty('region');
            expect(healthStatus).toHaveProperty('confidenceThreshold');
            expect(healthStatus).toHaveProperty('timestamp');
        });

        test('should have proper confidence threshold', () => {
            expect(textractService.confidenceThreshold).toBeGreaterThan(0);
            expect(textractService.confidenceThreshold).toBeLessThanOrEqual(1);
        });
    });

    describe('Data Parsing Utilities', () => {
        test('should parse dates correctly', () => {
            const validDate = textractService.parseDate('2024-01-15');
            expect(validDate).toBe('2024-01-15');

            const invalidDate = textractService.parseDate('invalid-date');
            expect(invalidDate).toBeNull();
        });

        test('should parse amounts correctly', () => {
            expect(textractService.parseAmount('$123.45')).toBe(123.45);
            expect(textractService.parseAmount('€1,234.56')).toBe(1234.56);
            expect(textractService.parseAmount('invalid')).toBe(0);
        });

        test('should parse numbers correctly', () => {
            expect(textractService.parseNumber('123')).toBe(123);
            expect(textractService.parseNumber('12 items')).toBe(12);
            expect(textractService.parseNumber('invalid')).toBe(0);
        });

        test('should check confidence levels', () => {
            expect(textractService.isConfidenceAcceptable(0.9)).toBe(true);
            expect(textractService.isConfidenceAcceptable(0.5)).toBe(false);
        });
    });

    describe('Response Parsing', () => {
        test('should handle empty Textract response', () => {
            const emptyResponse = { ExpenseDocuments: [] };
            const result = textractService.parseTextractResponse(emptyResponse);
            
            expect(result).toHaveProperty('vendor', {});
            expect(result).toHaveProperty('customer', {});
            expect(result).toHaveProperty('invoiceDetails', {});
            expect(result).toHaveProperty('lineItems', []);
            expect(result).toHaveProperty('financials', {});
            expect(result.overallConfidence).toBe(0);
        });

        test('should parse line items correctly', () => {
            const mockLineItem = {
                LineItemExpenseFields: [
                    {
                        Type: { Text: 'ITEM' },
                        ValueDetection: { Text: 'Test Product', Confidence: 95 }
                    },
                    {
                        Type: { Text: 'QUANTITY' },
                        ValueDetection: { Text: '2', Confidence: 90 }
                    },
                    {
                        Type: { Text: 'PRICE' },
                        ValueDetection: { Text: '$50.00', Confidence: 85 }
                    }
                ]
            };

            const result = textractService.parseLineItem(mockLineItem);
            
            expect(result).toHaveProperty('description', 'Test Product');
            expect(result).toHaveProperty('quantity', 2);
            expect(result).toHaveProperty('totalPrice', 50);
            expect(result.confidence).toBeGreaterThan(0);
        });
    });
});