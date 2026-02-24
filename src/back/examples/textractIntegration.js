/**
 * Example demonstrating Textract integration
 * This file shows how to use the Textract and Data Extraction services
 */

import textractService from '../services/textractService.js';
import dataExtractionService from '../services/dataExtractionService.js';
import databaseService from '../services/databaseService.js';

/**
 * Example function showing complete invoice processing workflow
 * Note: This is for demonstration purposes only
 */
async function demonstrateInvoiceProcessing() {
    try {
        console.log('🚀 Starting invoice processing demonstration...');
        
        // Initialize database
        await databaseService.initialize();
        
        // Check service health
        const textractHealth = await textractService.getHealthStatus();
        const extractionHealth = await dataExtractionService.getHealthStatus();
        
        console.log('📊 Service Health Status:');
        console.log('  Textract:', textractHealth.status);
        console.log('  Data Extraction:', extractionHealth.status);
        
        // Example: Create a mock invoice record
        const mockInvoice = await databaseService.createInvoice({
            filename: 'example-invoice.pdf',
            filePath: '/docs/example-invoice.pdf'
        });
        
        console.log('📄 Created mock invoice:', mockInvoice.id);
        
        // Note: In real usage, you would call:
        // const result = await dataExtractionService.extractInvoiceData(mockInvoice.id, filePath);
        
        console.log('✅ Demonstration completed successfully');
        console.log('');
        console.log('📝 To process a real invoice:');
        console.log('1. Place a PDF or image file in the /docs directory');
        console.log('2. The file watcher will detect it automatically');
        console.log('3. Call dataExtractionService.extractInvoiceData(invoiceId, filePath)');
        console.log('4. The service will use Textract to analyze the document');
        console.log('5. Extracted data will be stored in the database');
        
    } catch (error) {
        console.error('❌ Demonstration failed:', error.message);
    } finally {
        await databaseService.close();
    }
}

// Example of parsing utilities
function demonstrateParsingUtilities() {
    console.log('🔧 Textract Parsing Utilities:');
    
    // Date parsing examples
    console.log('Date parsing:');
    console.log('  "2024-01-15" →', textractService.parseDate('2024-01-15'));
    console.log('  "Jan 15, 2024" →', textractService.parseDate('Jan 15, 2024'));
    
    // Amount parsing examples
    console.log('Amount parsing:');
    console.log('  "$123.45" →', textractService.parseAmount('$123.45'));
    console.log('  "€1,234.56" →', textractService.parseAmount('€1,234.56'));
    console.log('  "1234.56 USD" →', textractService.parseAmount('1234.56 USD'));
    
    // Number parsing examples
    console.log('Number parsing:');
    console.log('  "5" →', textractService.parseNumber('5'));
    console.log('  "12 items" →', textractService.parseNumber('12 items'));
    
    // Confidence checking
    console.log('Confidence checking:');
    console.log('  0.9 acceptable →', textractService.isConfidenceAcceptable(0.9));
    console.log('  0.5 acceptable →', textractService.isConfidenceAcceptable(0.5));
}

// Run demonstrations if this file is executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
    console.log('🎯 Textract Integration Examples\n');
    
    demonstrateParsingUtilities();
    console.log('');
    
    await demonstrateInvoiceProcessing();
}

export { demonstrateInvoiceProcessing, demonstrateParsingUtilities };