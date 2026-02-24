import sqlite3 from 'sqlite3';
import { v4 as uuidv4 } from 'uuid';
import { runMigrations } from '../migrations/migrate.js';
import config from '../config/config.js';

/**
 * Database service for invoice processing system
 * Provides connection utilities and CRUD operations
 */
class DatabaseService {
    constructor(dbPath = null) {
        this.dbPath = dbPath || config.database.path;
        this.db = null;
    }

    /**
     * Initialize database connection and run migrations
     */
    async initialize() {
        try {
            // Run migrations first
            await runMigrations(this.dbPath);
            
            // Create database connection with config options
            this.db = new sqlite3.Database(this.dbPath, (err) => {
                if (err) {
                    throw new Error(`Failed to connect to database: ${err.message}`);
                }
                console.log('✅ Connected to SQLite database');
            });

            // Apply configuration options
            if (config.database.options.enableForeignKeys) {
                await this.run('PRAGMA foreign_keys = ON');
            }
            
            if (config.database.options.busyTimeout) {
                await this.run(`PRAGMA busy_timeout = ${config.database.options.busyTimeout}`);
            }
            
        } catch (error) {
            throw new Error(`Database initialization failed: ${error.message}`);
        }
    }

    /**
     * Close database connection
     */
    async close() {
        return new Promise((resolve, reject) => {
            if (this.db) {
                this.db.close((err) => {
                    if (err) {
                        reject(new Error(`Failed to close database: ${err.message}`));
                    } else {
                        console.log('✅ Database connection closed');
                        resolve();
                    }
                });
            } else {
                resolve();
            }
        });
    }

    /**
     * Execute a SQL query that doesn't return data
     */
    async run(sql, params = []) {
        return new Promise((resolve, reject) => {
            if (!this.db) {
                reject(new Error('Database not initialized'));
                return;
            }

            this.db.run(sql, params, function(err) {
                if (err) {
                    reject(new Error(`SQL execution failed: ${err.message}`));
                } else {
                    resolve({ lastID: this.lastID, changes: this.changes });
                }
            });
        });
    }

    /**
     * Execute a SQL query that returns a single row
     */
    async get(sql, params = []) {
        return new Promise((resolve, reject) => {
            if (!this.db) {
                reject(new Error('Database not initialized'));
                return;
            }

            this.db.get(sql, params, (err, row) => {
                if (err) {
                    reject(new Error(`SQL query failed: ${err.message}`));
                } else {
                    resolve(row);
                }
            });
        });
    }

    /**
     * Execute a SQL query that returns multiple rows
     */
    async all(sql, params = []) {
        return new Promise((resolve, reject) => {
            if (!this.db) {
                reject(new Error('Database not initialized'));
                return;
            }

            this.db.all(sql, params, (err, rows) => {
                if (err) {
                    reject(new Error(`SQL query failed: ${err.message}`));
                } else {
                    resolve(rows || []);
                }
            });
        });
    }

    // ==================== INVOICE OPERATIONS ====================

    /**
     * Create a new invoice record
     */
    async createInvoice(invoiceData) {
        try {
            const id = uuidv4();
            const { filename, filePath, status = 'pending' } = invoiceData;

            await this.run(`
                INSERT INTO invoices (id, filename, file_path, status)
                VALUES (?, ?, ?, ?)
            `, [id, filename, filePath, status]);

            return await this.getInvoiceById(id);
        } catch (error) {
            throw new Error(`Failed to create invoice: ${error.message}`);
        }
    }

    /**
     * Get invoice by ID
     */
    async getInvoiceById(id) {
        try {
            const invoice = await this.get(`
                SELECT * FROM invoices WHERE id = ?
            `, [id]);

            if (!invoice) {
                throw new Error(`Invoice with ID ${id} not found`);
            }

            return invoice;
        } catch (error) {
            throw new Error(`Failed to get invoice: ${error.message}`);
        }
    }

    /**
     * Get all invoices with optional filtering
     */
    async getAllInvoices(filters = {}) {
        try {
            let sql = 'SELECT * FROM invoices';
            const params = [];
            const conditions = [];

            if (filters.status) {
                conditions.push('status = ?');
                params.push(filters.status);
            }

            if (filters.limit) {
                conditions.push('LIMIT ?');
                params.push(filters.limit);
            }

            if (conditions.length > 0) {
                sql += ' WHERE ' + conditions.join(' AND ');
            }

            sql += ' ORDER BY upload_date DESC';

            return await this.all(sql, params);
        } catch (error) {
            throw new Error(`Failed to get invoices: ${error.message}`);
        }
    }

    /**
     * Update invoice status
     */
    async updateInvoiceStatus(id, status, errorMessage = null) {
        try {
            await this.run(`
                UPDATE invoices 
                SET status = ?, error_message = ?, updated_at = CURRENT_TIMESTAMP
                WHERE id = ?
            `, [status, errorMessage, id]);

            return await this.getInvoiceById(id);
        } catch (error) {
            throw new Error(`Failed to update invoice status: ${error.message}`);
        }
    }

    /**
     * Delete invoice and all related data
     */
    async deleteInvoice(id) {
        try {
            const result = await this.run(`
                DELETE FROM invoices WHERE id = ?
            `, [id]);

            if (result.changes === 0) {
                throw new Error(`Invoice with ID ${id} not found`);
            }

            return { success: true, deletedId: id };
        } catch (error) {
            throw new Error(`Failed to delete invoice: ${error.message}`);
        }
    }

    // ==================== PROCESSED DATA OPERATIONS ====================

    /**
     * Create processed data for an invoice
     */
    async createProcessedData(processedData) {
        try {
            const id = uuidv4();
            const {
                documentId,
                vendorName, vendorAddress, vendorTaxId, vendorPhone, vendorEmail,
                customerName, customerAddress, customerTaxId,
                invoiceNumber, invoiceDate, dueDate, currency = 'USD',
                subtotal, taxAmount, discountAmount, totalAmount,
                confidence, extractionMethod,
                lineItems = []
            } = processedData;

            // Insert processed data
            await this.run(`
                INSERT INTO processed_data (
                    id, document_id, vendor_name, vendor_address, vendor_tax_id, 
                    vendor_phone, vendor_email, customer_name, customer_address, 
                    customer_tax_id, invoice_number, invoice_date, due_date, currency,
                    subtotal, tax_amount, discount_amount, total_amount, confidence, 
                    extraction_method
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            `, [
                id, documentId, vendorName, vendorAddress, vendorTaxId,
                vendorPhone, vendorEmail, customerName, customerAddress,
                customerTaxId, invoiceNumber, invoiceDate, dueDate, currency,
                subtotal, taxAmount, discountAmount, totalAmount, confidence,
                extractionMethod
            ]);

            // Insert line items
            for (const item of lineItems) {
                await this.createLineItem(id, item);
            }

            return await this.getProcessedDataById(id);
        } catch (error) {
            throw new Error(`Failed to create processed data: ${error.message}`);
        }
    }

    /**
     * Get processed data by ID with line items
     */
    async getProcessedDataById(id) {
        try {
            const processedData = await this.get(`
                SELECT * FROM processed_data WHERE id = ?
            `, [id]);

            if (!processedData) {
                throw new Error(`Processed data with ID ${id} not found`);
            }

            // Get line items
            const lineItems = await this.all(`
                SELECT * FROM line_items WHERE processed_data_id = ?
                ORDER BY created_at
            `, [id]);

            return {
                ...processedData,
                lineItems
            };
        } catch (error) {
            throw new Error(`Failed to get processed data: ${error.message}`);
        }
    }

    /**
     * Get processed data by document ID
     */
    async getProcessedDataByDocumentId(documentId) {
        try {
            const processedData = await this.get(`
                SELECT * FROM processed_data WHERE document_id = ?
            `, [documentId]);

            if (!processedData) {
                return null;
            }

            // Get line items
            const lineItems = await this.all(`
                SELECT * FROM line_items WHERE processed_data_id = ?
                ORDER BY created_at
            `, [processedData.id]);

            return {
                ...processedData,
                lineItems
            };
        } catch (error) {
            throw new Error(`Failed to get processed data by document ID: ${error.message}`);
        }
    }

    /**
     * Delete processed data by document ID
     */
    async deleteProcessedDataByDocumentId(documentId) {
        try {
            // First get the processed data to find line items
            const processedData = await this.get(`
                SELECT id FROM processed_data WHERE document_id = ?
            `, [documentId]);

            if (!processedData) {
                return { success: true, message: 'No processed data found' };
            }

            // Delete line items first (foreign key constraint)
            await this.run(`
                DELETE FROM line_items WHERE processed_data_id = ?
            `, [processedData.id]);

            // Delete processed data
            await this.run(`
                DELETE FROM processed_data WHERE document_id = ?
            `, [documentId]);

            return { success: true, deletedId: processedData.id };
        } catch (error) {
            throw new Error(`Failed to delete processed data: ${error.message}`);
        }
    }

    // ==================== LINE ITEM OPERATIONS ====================

    /**
     * Create a line item
     */
    async createLineItem(processedDataId, lineItemData) {
        try {
            const id = uuidv4();
            const { description, quantity = 1, unitPrice, totalPrice, taxRate } = lineItemData;

            await this.run(`
                INSERT INTO line_items (id, processed_data_id, description, quantity, unit_price, total_price, tax_rate)
                VALUES (?, ?, ?, ?, ?, ?, ?)
            `, [id, processedDataId, description, quantity, unitPrice, totalPrice, taxRate]);

            return { id, processedDataId, description, quantity, unitPrice, totalPrice, taxRate };
        } catch (error) {
            throw new Error(`Failed to create line item: ${error.message}`);
        }
    }

    // ==================== STATISTICS OPERATIONS ====================

    /**
     * Get invoice statistics
     */
    async getInvoiceStatistics() {
        try {
            // Total invoices and amounts
            const totals = await this.get(`
                SELECT 
                    COUNT(*) as total_invoices,
                    COALESCE(SUM(total_amount), 0) as total_amount,
                    COALESCE(AVG(total_amount), 0) as average_amount
                FROM processed_data
            `);

            // Top vendors
            const topVendors = await this.all(`
                SELECT 
                    vendor_name,
                    COUNT(*) as invoice_count,
                    COALESCE(SUM(total_amount), 0) as total_amount
                FROM processed_data
                WHERE vendor_name IS NOT NULL
                GROUP BY vendor_name
                ORDER BY total_amount DESC
                LIMIT 10
            `);

            // Monthly trends (last 12 months)
            const monthlyTrends = await this.all(`
                SELECT 
                    strftime('%Y-%m', invoice_date) as month,
                    COUNT(*) as invoice_count,
                    COALESCE(SUM(total_amount), 0) as total_amount
                FROM processed_data
                WHERE invoice_date >= date('now', '-12 months')
                GROUP BY strftime('%Y-%m', invoice_date)
                ORDER BY month
            `);

            return {
                totalInvoices: totals.total_invoices,
                totalAmount: totals.total_amount,
                averageAmount: totals.average_amount,
                topVendors,
                monthlyTrends
            };
        } catch (error) {
            throw new Error(`Failed to get statistics: ${error.message}`);
        }
    }

    // ==================== CLEANUP OPERATIONS ====================

    /**
     * Remove duplicate invoices (keep the most recent one)
     * Duplicates are identified by filename
     */
    async cleanupDuplicates() {
        try {
            console.log('🧹 Checking for duplicate invoices...');
            
            // Find duplicates by filename
            const duplicates = await this.all(`
                SELECT filename, COUNT(*) as count, GROUP_CONCAT(id) as ids
                FROM invoices
                GROUP BY filename
                HAVING count > 1
            `);

            if (duplicates.length === 0) {
                console.log('✅ No duplicate invoices found');
                return { removed: 0 };
            }

            let totalRemoved = 0;

            for (const dup of duplicates) {
                // Get all invoices with this filename, ordered by upload_date DESC
                const invoices = await this.all(`
                    SELECT id, filename, upload_date, status
                    FROM invoices
                    WHERE filename = ?
                    ORDER BY upload_date DESC
                `, [dup.filename]);

                // Keep the first one (most recent), delete the rest
                const toDelete = invoices.slice(1);
                
                for (const inv of toDelete) {
                    // Delete processed data first
                    await this.deleteProcessedDataByDocumentId(inv.id);
                    // Delete invoice
                    await this.run('DELETE FROM invoices WHERE id = ?', [inv.id]);
                    totalRemoved++;
                    console.log(`🗑️ Removed duplicate: ${inv.filename} (ID: ${inv.id})`);
                }
            }

            console.log(`✅ Cleanup complete. Removed ${totalRemoved} duplicate invoices`);
            return { removed: totalRemoved };
        } catch (error) {
            console.error('❌ Cleanup failed:', error.message);
            throw new Error(`Failed to cleanup duplicates: ${error.message}`);
        }
    }

    /**
     * Remove invoices stuck in pending/processing status for too long
     * @param {number} maxAgeMinutes - Maximum age in minutes (default: 30)
     */
    async cleanupStuckInvoices(maxAgeMinutes = 30) {
        try {
            console.log('🧹 Checking for stuck invoices...');
            
            const result = await this.run(`
                UPDATE invoices 
                SET status = 'error', 
                    error_message = 'Processing timeout - stuck in queue',
                    updated_at = CURRENT_TIMESTAMP
                WHERE status IN ('pending', 'processing')
                AND datetime(upload_date) < datetime('now', '-${maxAgeMinutes} minutes')
            `);

            if (result.changes > 0) {
                console.log(`⚠️ Marked ${result.changes} stuck invoices as error`);
            } else {
                console.log('✅ No stuck invoices found');
            }

            return { updated: result.changes };
        } catch (error) {
            console.error('❌ Stuck invoice cleanup failed:', error.message);
            throw new Error(`Failed to cleanup stuck invoices: ${error.message}`);
        }
    }

    /**
     * Run all cleanup operations
     */
    async runCleanup() {
        try {
            const duplicatesResult = await this.cleanupDuplicates();
            const stuckResult = await this.cleanupStuckInvoices();
            
            return {
                duplicatesRemoved: duplicatesResult.removed,
                stuckUpdated: stuckResult.updated
            };
        } catch (error) {
            console.error('❌ Cleanup operations failed:', error.message);
            return { error: error.message };
        }
    }
}

// Create singleton instance
const databaseService = new DatabaseService();

export default databaseService;