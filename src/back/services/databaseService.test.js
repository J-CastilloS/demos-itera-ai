import databaseService from './databaseService.js';
import { join } from 'path';
import { unlinkSync, existsSync } from 'fs';

describe('DatabaseService', () => {
    const testDbPath = join(process.cwd(), 'test-database.db');
    
    beforeAll(async () => {
        // Use a test database
        databaseService.dbPath = testDbPath;
        await databaseService.initialize();
    });

    afterAll(async () => {
        await databaseService.close();
        // Clean up test database
        if (existsSync(testDbPath)) {
            unlinkSync(testDbPath);
        }
    });

    describe('Invoice Operations', () => {
        test('should create and retrieve an invoice', async () => {
            const invoiceData = {
                filename: 'test-invoice.pdf',
                filePath: '/docs/test-invoice.pdf',
                status: 'pending'
            };

            const createdInvoice = await databaseService.createInvoice(invoiceData);
            
            expect(createdInvoice).toBeDefined();
            expect(createdInvoice.id).toBeDefined();
            expect(createdInvoice.filename).toBe(invoiceData.filename);
            expect(createdInvoice.file_path).toBe(invoiceData.filePath);
            expect(createdInvoice.status).toBe(invoiceData.status);

            // Retrieve the invoice
            const retrievedInvoice = await databaseService.getInvoiceById(createdInvoice.id);
            expect(retrievedInvoice.id).toBe(createdInvoice.id);
        });

        test('should update invoice status', async () => {
            const invoiceData = {
                filename: 'test-invoice-2.pdf',
                filePath: '/docs/test-invoice-2.pdf'
            };

            const invoice = await databaseService.createInvoice(invoiceData);
            
            const updatedInvoice = await databaseService.updateInvoiceStatus(
                invoice.id, 
                'completed'
            );

            expect(updatedInvoice.status).toBe('completed');
        });

        test('should get all invoices', async () => {
            const invoices = await databaseService.getAllInvoices();
            expect(Array.isArray(invoices)).toBe(true);
            expect(invoices.length).toBeGreaterThan(0);
        });
    });

    describe('Processed Data Operations', () => {
        test('should create and retrieve processed data with line items', async () => {
            // First create an invoice
            const invoice = await databaseService.createInvoice({
                filename: 'processed-test.pdf',
                filePath: '/docs/processed-test.pdf'
            });

            const processedData = {
                documentId: invoice.id,
                vendorName: 'Test Vendor Inc.',
                vendorAddress: '123 Test St, Test City',
                customerName: 'Test Customer',
                invoiceNumber: 'INV-001',
                invoiceDate: '2024-01-15',
                currency: 'USD',
                subtotal: 100.00,
                taxAmount: 10.00,
                totalAmount: 110.00,
                confidence: 0.95,
                extractionMethod: 'textract',
                lineItems: [
                    {
                        description: 'Test Product 1',
                        quantity: 2,
                        unitPrice: 25.00,
                        totalPrice: 50.00
                    },
                    {
                        description: 'Test Product 2',
                        quantity: 1,
                        unitPrice: 50.00,
                        totalPrice: 50.00
                    }
                ]
            };

            const created = await databaseService.createProcessedData(processedData);
            
            expect(created).toBeDefined();
            expect(created.vendor_name).toBe(processedData.vendorName);
            expect(created.total_amount).toBe(processedData.totalAmount);
            expect(created.lineItems).toHaveLength(2);
            expect(created.lineItems[0].description).toBe('Test Product 1');
        });
    });

    describe('Statistics Operations', () => {
        test('should calculate invoice statistics', async () => {
            const stats = await databaseService.getInvoiceStatistics();
            
            expect(stats).toBeDefined();
            expect(typeof stats.totalInvoices).toBe('number');
            expect(typeof stats.totalAmount).toBe('number');
            expect(typeof stats.averageAmount).toBe('number');
            expect(Array.isArray(stats.topVendors)).toBe(true);
            expect(Array.isArray(stats.monthlyTrends)).toBe(true);
        });
    });

    describe('Error Handling', () => {
        test('should handle non-existent invoice gracefully', async () => {
            await expect(
                databaseService.getInvoiceById('non-existent-id')
            ).rejects.toThrow('Invoice with ID non-existent-id not found');
        });

        test('should handle database connection errors', async () => {
            const originalDb = databaseService.db;
            databaseService.db = null;

            await expect(
                databaseService.getAllInvoices()
            ).rejects.toThrow('Database not initialized');

            databaseService.db = originalDb;
        });
    });
});