import statisticsService from './statisticsService.js';
import databaseService from './databaseService.js';

describe('StatisticsService', () => {
    beforeAll(async () => {
        // Initialize database for testing
        await databaseService.initialize();
    });

    afterAll(async () => {
        // Clean up database connection
        await databaseService.close();
    });

    beforeEach(async () => {
        // Clean up test data before each test
        await databaseService.run('DELETE FROM line_items');
        await databaseService.run('DELETE FROM processed_data');
        await databaseService.run('DELETE FROM invoices');
    });

    describe('getBasicStatistics', () => {
        test('should return zero statistics for empty database', async () => {
            const stats = await statisticsService.getBasicStatistics();

            expect(stats).toEqual({
                totalInvoices: 0,
                totalAmount: 0,
                averageAmount: 0,
                minAmount: 0,
                maxAmount: 0,
                totalTax: 0,
                averageTax: 0,
                totalSubtotal: 0,
                totalDiscounts: 0,
                averageProcessingTime: 0
            });
        });

        test('should calculate correct statistics with sample data', async () => {
            // Create test invoice
            const invoice = await databaseService.createInvoice({
                filename: 'test-invoice.pdf',
                filePath: '/docs/test-invoice.pdf'
            });

            // Create processed data
            await databaseService.createProcessedData({
                documentId: invoice.id,
                vendorName: 'Test Vendor',
                vendorAddress: '123 Test St',
                customerName: 'Test Customer',
                customerAddress: '456 Customer Ave',
                invoiceNumber: 'INV-001',
                invoiceDate: '2024-01-15',
                currency: 'USD',
                subtotal: 100.00,
                taxAmount: 10.00,
                discountAmount: 5.00,
                totalAmount: 105.00,
                confidence: 0.95,
                extractionMethod: 'textract'
            });

            const stats = await statisticsService.getBasicStatistics();

            expect(stats.totalInvoices).toBe(1);
            expect(stats.totalAmount).toBe(105.00);
            expect(stats.averageAmount).toBe(105.00);
            expect(stats.minAmount).toBe(105.00);
            expect(stats.maxAmount).toBe(105.00);
            expect(stats.totalTax).toBe(10.00);
            expect(stats.averageTax).toBe(10.00);
            expect(stats.totalSubtotal).toBe(100.00);
            expect(stats.totalDiscounts).toBe(5.00);
        });
    });

    describe('getVendorStatistics', () => {
        test('should return empty vendor statistics for no data', async () => {
            const stats = await statisticsService.getVendorStatistics();

            expect(stats.topByAmount).toEqual([]);
            expect(stats.topByFrequency).toEqual([]);
            expect(stats.diversity.unique_vendors).toBe(0);
            expect(stats.diversity.total_invoices).toBe(0);
        });

        test('should calculate vendor rankings correctly', async () => {
            // Create test invoices with different vendors
            const invoice1 = await databaseService.createInvoice({
                filename: 'invoice1.pdf',
                filePath: '/docs/invoice1.pdf'
            });

            const invoice2 = await databaseService.createInvoice({
                filename: 'invoice2.pdf',
                filePath: '/docs/invoice2.pdf'
            });

            await databaseService.createProcessedData({
                documentId: invoice1.id,
                vendorName: 'Vendor A',
                vendorAddress: '123 A St',
                customerName: 'Customer 1',
                customerAddress: '456 Customer Ave',
                invoiceNumber: 'INV-001',
                invoiceDate: '2024-01-15',
                currency: 'USD',
                subtotal: 200.00,
                taxAmount: 20.00,
                totalAmount: 220.00,
                confidence: 0.95,
                extractionMethod: 'textract'
            });

            await databaseService.createProcessedData({
                documentId: invoice2.id,
                vendorName: 'Vendor B',
                vendorAddress: '123 B St',
                customerName: 'Customer 2',
                customerAddress: '789 Customer Blvd',
                invoiceNumber: 'INV-002',
                invoiceDate: '2024-01-16',
                currency: 'USD',
                subtotal: 100.00,
                taxAmount: 10.00,
                totalAmount: 110.00,
                confidence: 0.90,
                extractionMethod: 'textract'
            });

            const stats = await statisticsService.getVendorStatistics();

            expect(stats.topByAmount).toHaveLength(2);
            expect(stats.topByAmount[0].vendor_name).toBe('Vendor A');
            expect(stats.topByAmount[0].total_amount).toBe(220.00);
            expect(stats.topByAmount[1].vendor_name).toBe('Vendor B');
            expect(stats.topByAmount[1].total_amount).toBe(110.00);

            expect(stats.diversity.unique_vendors).toBe(2);
            expect(stats.diversity.total_invoices).toBe(2);
            expect(stats.diversity.vendor_diversity_ratio).toBe(1.0);
        });
    });

    describe('getCurrencyStatistics', () => {
        test('should return empty currency statistics for no data', async () => {
            const stats = await statisticsService.getCurrencyStatistics();

            expect(stats.breakdown).toEqual([]);
            expect(stats.totalCurrencies).toBe(0);
        });

        test('should calculate currency breakdown correctly', async () => {
            // Create test invoices with different currencies
            const invoice1 = await databaseService.createInvoice({
                filename: 'invoice1.pdf',
                filePath: '/docs/invoice1.pdf'
            });

            const invoice2 = await databaseService.createInvoice({
                filename: 'invoice2.pdf',
                filePath: '/docs/invoice2.pdf'
            });

            await databaseService.createProcessedData({
                documentId: invoice1.id,
                vendorName: 'Vendor A',
                vendorAddress: '123 A St',
                customerName: 'Customer 1',
                customerAddress: '456 Customer Ave',
                invoiceNumber: 'INV-001',
                invoiceDate: '2024-01-15',
                currency: 'USD',
                subtotal: 100.00,
                taxAmount: 10.00,
                totalAmount: 110.00,
                confidence: 0.95,
                extractionMethod: 'textract'
            });

            await databaseService.createProcessedData({
                documentId: invoice2.id,
                vendorName: 'Vendor B',
                vendorAddress: '123 B St',
                customerName: 'Customer 2',
                customerAddress: '789 Customer Blvd',
                invoiceNumber: 'INV-002',
                invoiceDate: '2024-01-16',
                currency: 'EUR',
                subtotal: 200.00,
                taxAmount: 20.00,
                totalAmount: 220.00,
                confidence: 0.90,
                extractionMethod: 'textract'
            });

            const stats = await statisticsService.getCurrencyStatistics();

            expect(stats.breakdown).toHaveLength(2);
            expect(stats.totalCurrencies).toBe(2);
            
            // EUR should be first (higher total amount)
            expect(stats.breakdown[0].currency).toBe('EUR');
            expect(stats.breakdown[0].total_amount).toBe(220.00);
            expect(stats.breakdown[0].percentage).toBe(50.0);
            
            expect(stats.breakdown[1].currency).toBe('USD');
            expect(stats.breakdown[1].total_amount).toBe(110.00);
            expect(stats.breakdown[1].percentage).toBe(50.0);
        });
    });

    describe('getProcessingStatistics', () => {
        test('should return empty processing statistics for no data', async () => {
            const stats = await statisticsService.getProcessingStatistics();

            expect(stats.methods).toEqual([]);
            expect(stats.confidence).toEqual([]);
            expect(stats.errors).toEqual([]);
        });

        test('should calculate processing method breakdown', async () => {
            // Create test invoice
            const invoice = await databaseService.createInvoice({
                filename: 'test-invoice.pdf',
                filePath: '/docs/test-invoice.pdf'
            });

            await databaseService.createProcessedData({
                documentId: invoice.id,
                vendorName: 'Test Vendor',
                vendorAddress: '123 Test St',
                customerName: 'Test Customer',
                customerAddress: '456 Customer Ave',
                invoiceNumber: 'INV-001',
                invoiceDate: '2024-01-15',
                currency: 'USD',
                subtotal: 100.00,
                taxAmount: 10.00,
                totalAmount: 110.00,
                confidence: 0.85,
                extractionMethod: 'textract'
            });

            const stats = await statisticsService.getProcessingStatistics();

            expect(stats.methods).toHaveLength(1);
            expect(stats.methods[0].extraction_method).toBe('textract');
            expect(stats.methods[0].count).toBe(1);
            expect(stats.methods[0].average_confidence).toBe(0.85);
            expect(stats.methods[0].percentage).toBe(100.0);
        });
    });

    describe('getDashboardMetrics', () => {
        test('should return dashboard metrics with sample data', async () => {
            // Create test invoice
            const invoice = await databaseService.createInvoice({
                filename: 'test-invoice.pdf',
                filePath: '/docs/test-invoice.pdf'
            });

            await databaseService.createProcessedData({
                documentId: invoice.id,
                vendorName: 'Top Vendor',
                vendorAddress: '123 Test St',
                customerName: 'Test Customer',
                customerAddress: '456 Customer Ave',
                invoiceNumber: 'INV-001',
                invoiceDate: new Date().toISOString().split('T')[0], // Today's date
                currency: 'USD',
                subtotal: 100.00,
                taxAmount: 10.00,
                totalAmount: 110.00,
                confidence: 0.95,
                extractionMethod: 'textract'
            });

            const metrics = await statisticsService.getDashboardMetrics();

            expect(metrics.totalInvoices).toBe(1);
            expect(metrics.totalAmount).toBe(110.00);
            expect(metrics.averageAmount).toBe(110.00);
            expect(metrics.topVendor).toBe('Top Vendor');
            expect(metrics.topVendorAmount).toBe(110.00);
            expect(metrics.recentInvoices).toBe(1);
            expect(metrics.recentAmount).toBe(110.00);
        });
    });

    describe('getComprehensiveStatistics', () => {
        test('should return all statistics sections', async () => {
            const stats = await statisticsService.getComprehensiveStatistics();

            expect(stats).toHaveProperty('basic');
            expect(stats).toHaveProperty('vendors');
            expect(stats).toHaveProperty('timeBased');
            expect(stats).toHaveProperty('currencies');
            expect(stats).toHaveProperty('processing');
            expect(stats).toHaveProperty('generatedAt');
            expect(typeof stats.generatedAt).toBe('string');
        });
    });
});