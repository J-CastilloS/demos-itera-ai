import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs/promises';
import { v4 as uuidv4 } from 'uuid';
import databaseService from '../services/databaseService.js';
import config from '../config/config.js';

const router = express.Router();

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: async (req, file, cb) => {
    const docsDir = config.fileProcessing.docsDirectory;
    try {
      await fs.mkdir(docsDir, { recursive: true });
      cb(null, docsDir);
    } catch (error) {
      cb(error);
    }
  },
  filename: (req, file, cb) => {
    // Keep original filename, add timestamp only if file exists
    const ext = path.extname(file.originalname);
    const name = path.basename(file.originalname, ext);
    // Use original name directly - the file watcher will handle duplicates
    cb(null, file.originalname);
  }
});

const fileFilter = (req, file, cb) => {
  const allowedTypes = config.fileProcessing.allowedExtensions;
  const ext = path.extname(file.originalname).toLowerCase();
  
  if (allowedTypes.includes(ext)) {
    cb(null, true);
  } else {
    cb(new Error(`Unsupported file type: ${ext}. Allowed types: ${allowedTypes.join(', ')}`), false);
  }
};

const upload = multer({ 
  storage,
  fileFilter,
  limits: {
    fileSize: config.fileProcessing.maxFileSize
  }
});

/**
 * GET /api/invoices
 * Get all invoices with optional filtering
 */
router.get('/', async (req, res, next) => {
  try {
    const { status, limit } = req.query;
    const filters = {};
    
    if (status) filters.status = status;
    if (limit) filters.limit = parseInt(limit);

    const invoices = await databaseService.getAllInvoices(filters);
    
    // Enrich with processed data if available
    const enrichedInvoices = await Promise.all(
      invoices.map(async (invoice) => {
        try {
          const processedData = await databaseService.getProcessedDataByDocumentId(invoice.id);
          return {
            ...invoice,
            processedData
          };
        } catch (error) {
          // If no processed data exists, just return the invoice
          return invoice;
        }
      })
    );

    res.json({
      success: true,
      data: enrichedInvoices,
      count: enrichedInvoices.length
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/invoices/:id
 * Get specific invoice by ID with processed data
 */
router.get('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    
    const invoice = await databaseService.getInvoiceById(id);
    const processedData = await databaseService.getProcessedDataByDocumentId(id);
    
    res.json({
      success: true,
      data: {
        ...invoice,
        processedData
      }
    });
  } catch (error) {
    if (error.message.includes('not found')) {
      res.status(404).json({
        success: false,
        error: {
          message: error.message
        }
      });
    } else {
      next(error);
    }
  }
});

/**
 * GET /api/invoices/:id/preview
 * Get invoice file for preview
 */
router.get('/:id/preview', async (req, res, next) => {
  try {
    const { id } = req.params;
    
    const invoice = await databaseService.getInvoiceById(id);
    
    if (!invoice.file_path) {
      return res.status(404).json({
        success: false,
        error: { message: 'File not found' }
      });
    }

    // Check if file exists
    try {
      await fs.access(invoice.file_path);
    } catch {
      return res.status(404).json({
        success: false,
        error: { message: 'File not found on disk' }
      });
    }

    // Determine content type
    const ext = path.extname(invoice.file_path).toLowerCase();
    const contentTypes = {
      '.pdf': 'application/pdf',
      '.png': 'image/png',
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg'
    };
    
    const contentType = contentTypes[ext] || 'application/octet-stream';
    
    res.setHeader('Content-Type', contentType);
    res.setHeader('Content-Disposition', `inline; filename="${invoice.filename}"`);
    res.setHeader('Cache-Control', 'public, max-age=86400'); // Cache for 1 day
    
    const fileBuffer = await fs.readFile(invoice.file_path);
    res.send(fileBuffer);
    
  } catch (error) {
    console.error('Preview error:', error);
    if (error.message.includes('not found')) {
      res.status(404).json({
        success: false,
        error: { message: error.message }
      });
    } else {
      next(error);
    }
  }
});

/**
 * POST /api/invoices/upload
 * Upload invoice file manually
 */
router.post('/upload', upload.single('invoice'), async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: {
          message: 'No file uploaded'
        }
      });
    }

    // Check for existing invoice with same filename to avoid duplicates
    const existingInvoices = await databaseService.getAllInvoices();
    const existingInvoice = existingInvoices.find(inv => 
      inv.filename === req.file.originalname && 
      (inv.status === 'pending' || inv.status === 'processing')
    );

    if (existingInvoice) {
      // Clean up uploaded file since we already have one processing
      try {
        await fs.unlink(req.file.path);
      } catch (e) {}
      
      return res.status(409).json({
        success: false,
        error: {
          message: `Ya existe una factura "${req.file.originalname}" en proceso. Espera a que termine o elimínala primero.`
        }
      });
    }

    // Create invoice record in database
    const invoiceData = {
      filename: req.file.originalname,
      filePath: req.file.path,
      status: 'processing' // Start as processing since we'll process immediately
    };

    const invoice = await databaseService.createInvoice(invoiceData);

    // Process the invoice immediately
    const { default: dataExtractionService } = await import('../services/dataExtractionService.js');
    
    // Process in background but don't wait
    dataExtractionService.extractInvoiceData(invoice.id, req.file.path)
      .then(result => {
        console.log(`✅ Upload processing completed for ${req.file.originalname}: ${result.success ? 'success' : 'failed'}`);
      })
      .catch(err => {
        console.error(`❌ Upload processing failed for ${req.file.originalname}:`, err.message);
      });

    res.status(201).json({
      success: true,
      data: invoice,
      message: 'File uploaded successfully and processing started'
    });
  } catch (error) {
    // Clean up uploaded file if database operation fails
    if (req.file) {
      try {
        await fs.unlink(req.file.path);
      } catch (unlinkError) {
        console.error('Failed to clean up uploaded file:', unlinkError);
      }
    }
    next(error);
  }
});

/**
 * POST /api/invoices/upload-multiple
 * Upload multiple invoice files at once
 */
router.post('/upload-multiple', upload.array('invoices', 20), async (req, res, next) => {
  const successfulUploads = [];
  const failedUploads = [];

  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({
        success: false,
        error: {
          message: 'No files uploaded'
        }
      });
    }

    const existingInvoices = await databaseService.getAllInvoices();
    const { default: dataExtractionService } = await import('../services/dataExtractionService.js');

    for (const file of req.files) {
      try {
        // Check for existing invoice with same filename
        const existingInvoice = existingInvoices.find(inv => 
          inv.filename === file.originalname && 
          (inv.status === 'pending' || inv.status === 'processing')
        );

        if (existingInvoice) {
          try {
            await fs.unlink(file.path);
          } catch (e) {}
          
          failedUploads.push({
            file: file.originalname,
            error: 'Ya existe una factura con este nombre en proceso'
          });
          continue;
        }

        // Create invoice record
        const invoiceData = {
          filename: file.originalname,
          filePath: file.path,
          status: 'processing'
        };

        const invoice = await databaseService.createInvoice(invoiceData);
        successfulUploads.push(invoice);

        // Process in background
        dataExtractionService.extractInvoiceData(invoice.id, file.path)
          .then(result => {
            console.log(`✅ Upload processing completed for ${file.originalname}: ${result.success ? 'success' : 'failed'}`);
          })
          .catch(err => {
            console.error(`❌ Upload processing failed for ${file.originalname}:`, err.message);
          });

      } catch (fileError) {
        // Clean up file on error
        try {
          await fs.unlink(file.path);
        } catch (e) {}
        
        failedUploads.push({
          file: file.originalname,
          error: fileError.message
        });
      }
    }

    res.status(201).json({
      success: true,
      data: {
        success: successfulUploads,
        failed: failedUploads
      },
      message: `${successfulUploads.length} archivo(s) subido(s), ${failedUploads.length} fallaron`
    });
  } catch (error) {
    // Clean up all uploaded files on general error
    if (req.files) {
      for (const file of req.files) {
        try {
          await fs.unlink(file.path);
        } catch (e) {}
      }
    }
    next(error);
  }
});

/**
 * PUT /api/invoices/:id/status
 * Update invoice status (mainly for internal use)
 */
router.put('/:id/status', async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status, errorMessage } = req.body;

    if (!status) {
      return res.status(400).json({
        success: false,
        error: {
          message: 'Status is required'
        }
      });
    }

    const validStatuses = ['pending', 'processing', 'completed', 'error'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        error: {
          message: `Invalid status. Must be one of: ${validStatuses.join(', ')}`
        }
      });
    }

    const updatedInvoice = await databaseService.updateInvoiceStatus(id, status, errorMessage);

    res.json({
      success: true,
      data: updatedInvoice
    });
  } catch (error) {
    if (error.message.includes('not found')) {
      res.status(404).json({
        success: false,
        error: {
          message: error.message
        }
      });
    } else {
      next(error);
    }
  }
});

/**
 * DELETE /api/invoices/:id
 * Delete invoice and associated data
 */
router.delete('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    
    // Get invoice to find file path
    const invoice = await databaseService.getInvoiceById(id);
    
    // Delete from database
    await databaseService.deleteInvoice(id);
    
    // Try to delete physical file
    if (invoice.file_path) {
      try {
        await fs.unlink(invoice.file_path);
      } catch (fileError) {
        console.warn(`Could not delete file ${invoice.file_path}:`, fileError.message);
      }
    }

    res.json({
      success: true,
      message: 'Invoice deleted successfully'
    });
  } catch (error) {
    if (error.message.includes('not found')) {
      res.status(404).json({
        success: false,
        error: {
          message: error.message
        }
      });
    } else {
      next(error);
    }
  }
});

/**
 * POST /api/invoices/:id/reprocess
 * Reprocess invoice with Bedrock Vision for better extraction
 */
router.post('/:id/reprocess', async (req, res, next) => {
  try {
    const { id } = req.params;
    
    // Get invoice
    const invoice = await databaseService.getInvoiceById(id);
    
    if (!invoice.file_path) {
      return res.status(400).json({
        success: false,
        error: { message: 'Invoice file not found' }
      });
    }

    // Update status to processing
    await databaseService.updateInvoiceStatus(id, 'processing');

    // Import Bedrock service directly for reprocessing
    const { default: bedrockService } = await import('../services/bedrockService.js');
    
    // Delete existing processed data
    try {
      await databaseService.deleteProcessedDataByDocumentId(id);
    } catch (e) {
      // Ignore if no processed data exists
    }

    // Use Bedrock directly for reprocessing (bypass Textract)
    console.log(`🔄 Reprocessing invoice ${id} with Bedrock Vision...`);
    const bedrockResult = await bedrockService.analyzeInvoice(invoice.file_path, null);

    if (!bedrockResult.success) {
      await databaseService.updateInvoiceStatus(id, 'error', bedrockResult.error);
      return res.status(500).json({
        success: false,
        error: { message: bedrockResult.error || 'Bedrock analysis failed' }
      });
    }

    // Transform and save the data
    const { default: dataExtractionService } = await import('../services/dataExtractionService.js');
    const processedData = dataExtractionService.transformToProcessedData(id, bedrockResult.data);
    processedData.extractionMethod = 'bedrock-reprocess';
    
    // Save to database
    await databaseService.createProcessedData(processedData);
    await databaseService.updateInvoiceStatus(id, 'completed');

    // Get updated invoice with new processed data
    const updatedInvoice = await databaseService.getInvoiceById(id);
    const newProcessedData = await databaseService.getProcessedDataByDocumentId(id);

    console.log(`✅ Reprocessing completed for invoice ${id}`);

    res.json({
      success: true,
      data: {
        ...updatedInvoice,
        processedData: newProcessedData
      },
      message: 'Invoice reprocessed successfully with AI Vision'
    });
  } catch (error) {
    console.error(`❌ Reprocessing failed:`, error.message);
    if (error.message.includes('not found')) {
      res.status(404).json({
        success: false,
        error: { message: error.message }
      });
    } else {
      next(error);
    }
  }
});

export default router;