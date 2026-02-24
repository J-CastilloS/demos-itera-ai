-- Initial database schema for invoice processing system
-- Creates tables for invoices, processed_data, and statistics

-- Table for storing invoice documents metadata
CREATE TABLE IF NOT EXISTS invoices (
    id TEXT PRIMARY KEY,
    filename TEXT NOT NULL,
    upload_date DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    status TEXT NOT NULL CHECK (status IN ('pending', 'processing', 'completed', 'error')),
    file_path TEXT NOT NULL,
    error_message TEXT,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Table for storing processed invoice data
CREATE TABLE IF NOT EXISTS processed_data (
    id TEXT PRIMARY KEY,
    document_id TEXT NOT NULL,
    
    -- Vendor Information
    vendor_name TEXT,
    vendor_address TEXT,
    vendor_tax_id TEXT,
    vendor_phone TEXT,
    vendor_email TEXT,
    
    -- Customer Information
    customer_name TEXT,
    customer_address TEXT,
    customer_tax_id TEXT,
    
    -- Invoice Details
    invoice_number TEXT,
    invoice_date DATE,
    due_date DATE,
    currency TEXT DEFAULT 'USD',
    
    -- Financial Totals
    subtotal DECIMAL(10,2),
    tax_amount DECIMAL(10,2),
    discount_amount DECIMAL(10,2),
    total_amount DECIMAL(10,2),
    
    -- Processing Metadata
    confidence DECIMAL(3,2),
    processing_date DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    extraction_method TEXT CHECK (extraction_method IN ('textract', 'bedrock', 'hybrid')),
    
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (document_id) REFERENCES invoices(id) ON DELETE CASCADE
);

-- Table for storing line items
CREATE TABLE IF NOT EXISTS line_items (
    id TEXT PRIMARY KEY,
    processed_data_id TEXT NOT NULL,
    description TEXT NOT NULL,
    quantity DECIMAL(10,3) NOT NULL DEFAULT 1,
    unit_price DECIMAL(10,2) NOT NULL,
    total_price DECIMAL(10,2) NOT NULL,
    tax_rate DECIMAL(5,4),
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (processed_data_id) REFERENCES processed_data(id) ON DELETE CASCADE
);

-- Table for storing aggregated statistics (optional for caching)
CREATE TABLE IF NOT EXISTS statistics (
    id TEXT PRIMARY KEY,
    stat_type TEXT NOT NULL, -- 'monthly_total', 'vendor_ranking', etc.
    stat_key TEXT NOT NULL,   -- '2024-01', 'vendor_123', etc.
    stat_value TEXT NOT NULL, -- JSON string with the actual data
    calculated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    
    UNIQUE(stat_type, stat_key)
);

-- Indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_invoices_status ON invoices(status);
CREATE INDEX IF NOT EXISTS idx_invoices_upload_date ON invoices(upload_date);
CREATE INDEX IF NOT EXISTS idx_processed_data_document_id ON processed_data(document_id);
CREATE INDEX IF NOT EXISTS idx_processed_data_invoice_date ON processed_data(invoice_date);
CREATE INDEX IF NOT EXISTS idx_processed_data_vendor_name ON processed_data(vendor_name);
CREATE INDEX IF NOT EXISTS idx_line_items_processed_data_id ON line_items(processed_data_id);
CREATE INDEX IF NOT EXISTS idx_statistics_type_key ON statistics(stat_type, stat_key);

-- Triggers to update the updated_at timestamp
CREATE TRIGGER IF NOT EXISTS update_invoices_timestamp 
    AFTER UPDATE ON invoices
    BEGIN
        UPDATE invoices SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
    END;

CREATE TRIGGER IF NOT EXISTS update_processed_data_timestamp 
    AFTER UPDATE ON processed_data
    BEGIN
        UPDATE processed_data SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
    END;