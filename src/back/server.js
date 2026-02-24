import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

// Import configuration
import config from './config/config.js';

// Import routes
import invoicesRouter from './routes/invoices.js';
import statisticsRouter from './routes/statistics.js';
import dashboardRouter from './routes/dashboard.js';
import processingRouter from './routes/processing.js';

// Import services
import databaseService from './services/databaseService.js';
import processingPipeline from './services/processingPipeline.js';

// Load environment variables from root directory
dotenv.config({ path: '../../.env' });

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = config.server.port;

// Middleware
app.use(cors(config.cors));

app.use(express.json({ limit: config.validation.api.maxRequestSize }));
app.use(express.urlencoded({ extended: true, limit: config.validation.api.maxRequestSize }));

// Request logging middleware
app.use((req, res, next) => {
  const timestamp = new Date().toISOString();
  console.log(`[${timestamp}] ${req.method} ${req.path} - ${req.ip}`);
  next();
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    timestamp: new Date().toISOString(),
    environment: config.server.environment,
    version: '1.0.0'
  });
});

// Configuration endpoint (development only)
if (config.isDevelopment()) {
  app.get('/config', (req, res) => {
    res.json({
      success: true,
      data: config.getAll()
    });
  });
}

// API Routes
app.use('/api/invoices', invoicesRouter);
app.use('/api/statistics', statisticsRouter);
app.use('/api/dashboard', dashboardRouter);
app.use('/api/processing', processingRouter);

// Global error handling middleware
app.use((err, req, res, next) => {
  console.error('Error occurred:', {
    message: err.message,
    stack: config.isDevelopment() ? err.stack : undefined,
    url: req.url,
    method: req.method,
    timestamp: new Date().toISOString()
  });

  // Don't leak error details in production
  res.status(err.status || 500).json({
    error: {
      message: config.isDevelopment() ? err.message : 'Internal server error',
      ...(config.isDevelopment() && { stack: err.stack })
    }
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    error: {
      message: `Route ${req.method} ${req.originalUrl} not found`
    }
  });
});

// Start server
const startServer = async () => {
  try {
    // Validate configuration
    console.log('🔧 Validating configuration...');
    
    // Initialize database with config
    console.log('🗄️  Initializing database...');
    await databaseService.initialize();
    
    // Run cleanup operations
    console.log('🧹 Running database cleanup...');
    await databaseService.runCleanup();
    
    // Start processing pipeline
    console.log('⚙️ Starting processing pipeline...');
    await processingPipeline.start();
    
    app.listen(PORT, () => {
      console.log(`🚀 Server running on port ${PORT}`);
      console.log(`📊 Environment: ${config.server.environment}`);
      console.log(`🏥 Health check: http://localhost:${PORT}/health`);
      
      if (config.isDevelopment()) {
        console.log(`⚙️  Configuration: http://localhost:${PORT}/config`);
      }
      
      console.log(`📡 API endpoints:`);
      console.log(`  - GET  /api/invoices`);
      console.log(`  - GET  /api/invoices/:id`);
      console.log(`  - POST /api/invoices/upload`);
      console.log(`  - POST /api/invoices/:id/reprocess`);
      console.log(`  - GET  /api/statistics`);
      console.log(`  - GET  /api/dashboard`);
      console.log(`  - GET  /api/processing/status`);
      console.log(`  - POST /api/processing/process`);
      
      console.log(`🔧 Configuration loaded:`);
      console.log(`  - AWS Region: ${config.aws.region}`);
      console.log(`  - Database: ${config.database.path}`);
      console.log(`  - Docs Directory: ${config.fileProcessing.docsDirectory}`);
      console.log(`  - Max File Size: ${(config.fileProcessing.maxFileSize / 1024 / 1024).toFixed(1)}MB`);
      
      console.log(`📁 Processing pipeline active - monitoring: ${config.fileProcessing.docsDirectory}`);
    });
    
    // Schedule periodic cleanup (every hour)
    setInterval(async () => {
      console.log('🧹 Running scheduled cleanup...');
      await databaseService.runCleanup();
    }, 60 * 60 * 1000); // 1 hour
    
  } catch (error) {
    console.error('❌ Failed to start server:', error.message);
    
    if (config.isDevelopment()) {
      console.error('Stack trace:', error.stack);
    }
    
    process.exit(1);
  }
};

startServer();

// Graceful shutdown handling
const gracefulShutdown = async (signal) => {
  console.log(`\n🛑 Received ${signal}. Starting graceful shutdown...`);
  
  try {
    // Stop processing pipeline
    console.log('⚙️ Stopping processing pipeline...');
    await processingPipeline.stop();
    
    // Close database connection
    console.log('🗄️ Closing database connection...');
    await databaseService.close();
    
    console.log('✅ Graceful shutdown completed');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error during shutdown:', error.message);
    process.exit(1);
  }
};

// Handle shutdown signals
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

export default app;