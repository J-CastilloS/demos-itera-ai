import FileWatcher from './fileWatcher.js';
import ProcessingQueue from './processingQueue.js';
import dataExtractionService from './dataExtractionService.js';
import databaseService from './databaseService.js';
import { EventEmitter } from 'events';

/**
 * Processing pipeline that connects file watcher to processing services
 * Integrates file detection with Textract processing, Bedrock enhancement, and database storage
 */
class ProcessingPipeline extends EventEmitter {
    constructor() {
        super();
        this.fileWatcher = new FileWatcher();
        this.processingQueue = new ProcessingQueue({
            maxRetries: 3,
            retryDelay: 5000,
            concurrency: 2 // Process 2 files concurrently
        });
        this.isRunning = false;
        this.stats = {
            filesDetected: 0,
            filesProcessed: 0,
            filesCompleted: 0,
            filesFailed: 0,
            startTime: null
        };
    }

    /**
     * Start the processing pipeline
     * Connects file watcher to processing queue and starts monitoring
     */
    async start() {
        if (this.isRunning) {
            console.log('Processing pipeline is already running');
            return;
        }

        try {
            console.log('🚀 Starting processing pipeline...');
            this.isRunning = true;
            this.stats.startTime = new Date();

            // Set up file watcher event handlers
            this.setupFileWatcherHandlers();
            
            // Set up processing queue event handlers
            this.setupProcessingQueueHandlers();

            // Start file watcher
            this.fileWatcher.start();
            
            // Start processing queue
            this.processingQueue.startProcessing();

            console.log('✅ Processing pipeline started successfully');
            this.emit('pipelineStarted');

        } catch (error) {
            console.error('❌ Failed to start processing pipeline:', error.message);
            this.isRunning = false;
            throw error;
        }
    }

    /**
     * Stop the processing pipeline
     */
    async stop() {
        if (!this.isRunning) {
            console.log('Processing pipeline is not running');
            return;
        }

        try {
            console.log('🛑 Stopping processing pipeline...');
            this.isRunning = false;

            // Stop file watcher
            await this.fileWatcher.stop();
            
            // Stop processing queue
            this.processingQueue.stopProcessing();

            console.log('✅ Processing pipeline stopped successfully');
            this.emit('pipelineStopped');

        } catch (error) {
            console.error('❌ Failed to stop processing pipeline:', error.message);
            throw error;
        }
    }

    /**
     * Set up file watcher event handlers
     */
    setupFileWatcherHandlers() {
        // Handle valid file additions
        this.fileWatcher.on('fileAdded', async (fileInfo) => {
            try {
                console.log(`📁 File detected: ${fileInfo.filename}`);
                this.stats.filesDetected++;

                // Check if invoice already exists for this filename to avoid duplicates
                const existingInvoices = await databaseService.getAllInvoices();
                const existingInvoice = existingInvoices.find(inv => 
                    inv.filename === fileInfo.filename && 
                    (inv.status === 'pending' || inv.status === 'processing' || inv.status === 'completed')
                );

                if (existingInvoice) {
                    console.log(`⏭️ Skipping duplicate: ${fileInfo.filename} (Invoice ID: ${existingInvoice.id} already exists with status: ${existingInvoice.status})`);
                    return;
                }

                // Create invoice record in database
                const invoice = await databaseService.createInvoice({
                    filename: fileInfo.filename,
                    filePath: fileInfo.filePath,
                    status: 'pending'
                });

                // Add to processing queue with invoice ID
                const taskId = this.processingQueue.addFile({
                    ...fileInfo,
                    invoiceId: invoice.id
                });

                console.log(`📋 Added to processing queue: ${fileInfo.filename} (Invoice ID: ${invoice.id}, Task ID: ${taskId})`);
                
                this.emit('fileDetected', {
                    fileInfo,
                    invoiceId: invoice.id,
                    taskId
                });

            } catch (error) {
                console.error(`❌ Failed to handle file addition: ${fileInfo.filename}`, error.message);
                this.emit('fileError', {
                    fileInfo,
                    error: error.message
                });
            }
        });

        // Handle file changes (re-process if needed)
        this.fileWatcher.on('fileChanged', async (fileInfo) => {
            console.log(`🔄 File changed: ${fileInfo.filename}`);
            // For now, we'll treat changes like new files
            // In a production system, you might want to check if the file is already processed
            this.fileWatcher.emit('fileAdded', fileInfo);
        });

        // Handle file deletions
        this.fileWatcher.on('fileDeleted', async (fileInfo) => {
            try {
                console.log(`🗑️ File deleted: ${fileInfo.filename}`);
                
                // Find and update invoice status to error (deleted files can't be processed)
                const invoices = await databaseService.getAllInvoices();
                const invoice = invoices.find(inv => inv.filename === fileInfo.filename);
                
                if (invoice) {
                    await databaseService.updateInvoiceStatus(invoice.id, 'error', 'Source file was deleted');
                    console.log(`📝 Updated invoice status to error: ${invoice.id}`);
                }

                this.emit('fileDeleted', {
                    fileInfo,
                    invoiceId: invoice?.id
                });

            } catch (error) {
                console.error(`❌ Failed to handle file deletion: ${fileInfo.filename}`, error.message);
            }
        });

        // Handle invalid files
        this.fileWatcher.on('invalidFile', (fileInfo) => {
            console.log(`⚠️ Invalid file detected: ${fileInfo.filename} - ${fileInfo.reason}`);
            this.emit('invalidFile', fileInfo);
        });

        // Handle file watcher errors
        this.fileWatcher.on('error', (error) => {
            console.error('❌ File watcher error:', error.message);
            this.emit('watcherError', error);
        });
    }

    /**
     * Set up processing queue event handlers
     */
    setupProcessingQueueHandlers() {
        // Handle task processing
        this.processingQueue.on('taskProcessing', async (task) => {
            try {
                console.log(`⚙️ Processing started: ${task.filename} (Task ID: ${task.id})`);
                this.stats.filesProcessed++;

                // Extract invoice data using the data extraction service
                const result = await dataExtractionService.extractInvoiceData(
                    task.invoiceId,
                    task.filePath
                );

                if (result.success) {
                    // Mark task as completed
                    this.processingQueue.completeTask(task.id, result);
                    console.log(`✅ Processing completed: ${task.filename} (confidence: ${result.confidence}%)`);
                } else {
                    // Handle processing failure
                    throw new Error(result.error || 'Data extraction failed');
                }

            } catch (error) {
                console.error(`❌ Processing failed: ${task.filename}`, error.message);
                this.processingQueue.handleTaskError(task.id, error);
            }
        });

        // Handle task completion
        this.processingQueue.on('taskCompleted', (event) => {
            console.log(`🎉 Task completed successfully: ${event.task.filename}`);
            this.stats.filesCompleted++;
            
            this.emit('processingCompleted', {
                task: event.task,
                result: event.result
            });
        });

        // Handle task failures
        this.processingQueue.on('taskFailed', (event) => {
            console.log(`💥 Task failed permanently: ${event.task.filename} - ${event.error}`);
            this.stats.filesFailed++;
            
            this.emit('processingFailed', {
                task: event.task,
                error: event.error
            });
        });

        // Handle task retries
        this.processingQueue.on('taskRetry', (event) => {
            console.log(`🔄 Task retry ${event.retryCount}: ${event.task.filename}`);
            
            this.emit('processingRetry', {
                task: event.task,
                retryCount: event.retryCount,
                error: event.error
            });
        });

        // Handle processing queue errors
        this.processingQueue.on('processingError', (error) => {
            console.error('❌ Processing queue error:', error.message);
            this.emit('queueError', error);
        });
    }

    /**
     * Get current pipeline statistics
     * @returns {Object} Pipeline statistics
     */
    getStats() {
        const queueStats = this.processingQueue.getStats();
        const uptime = this.stats.startTime ? Date.now() - this.stats.startTime : 0;

        return {
            pipeline: {
                isRunning: this.isRunning,
                uptime: Math.round(uptime / 1000), // seconds
                filesDetected: this.stats.filesDetected,
                filesProcessed: this.stats.filesProcessed,
                filesCompleted: this.stats.filesCompleted,
                filesFailed: this.stats.filesFailed,
                successRate: this.stats.filesProcessed > 0 
                    ? Math.round((this.stats.filesCompleted / this.stats.filesProcessed) * 100) 
                    : 0
            },
            queue: queueStats,
            fileWatcher: {
                watchPath: this.fileWatcher.getWatchPath(),
                supportedExtensions: this.fileWatcher.getSupportedExtensions()
            }
        };
    }

    /**
     * Get pipeline health status
     * @returns {Promise<Object>} Health status information
     */
    async getHealthStatus() {
        try {
            const extractionHealth = await dataExtractionService.getHealthStatus();
            
            return {
                service: 'processingPipeline',
                status: this.isRunning && extractionHealth.status !== 'unhealthy' ? 'healthy' : 'unhealthy',
                components: {
                    fileWatcher: this.fileWatcher ? 'healthy' : 'unhealthy',
                    processingQueue: this.processingQueue ? 'healthy' : 'unhealthy',
                    dataExtraction: extractionHealth.status
                },
                isRunning: this.isRunning,
                stats: this.getStats(),
                timestamp: new Date().toISOString()
            };
        } catch (error) {
            return {
                service: 'processingPipeline',
                status: 'unhealthy',
                error: error.message,
                timestamp: new Date().toISOString()
            };
        }
    }

    /**
     * Process a single file manually (for testing or manual uploads)
     * @param {string} filePath - Path to the file to process
     * @returns {Promise<Object>} Processing result
     */
    async processFile(filePath) {
        try {
            console.log(`🔧 Manual processing requested: ${filePath}`);

            // Validate file type
            if (!this.fileWatcher.isValidFileType(filePath)) {
                throw new Error('Unsupported file type');
            }

            // Create invoice record
            const filename = filePath.split('/').pop();
            const invoice = await databaseService.createInvoice({
                filename,
                filePath,
                status: 'processing'
            });

            // Process directly without queue
            const result = await dataExtractionService.extractInvoiceData(
                invoice.id,
                filePath
            );

            console.log(`✅ Manual processing completed: ${filename}`);
            return result;

        } catch (error) {
            console.error(`❌ Manual processing failed: ${filePath}`, error.message);
            throw error;
        }
    }

    /**
     * Cleanup old completed/failed tasks
     * @param {number} maxAge - Maximum age in milliseconds (default: 24 hours)
     */
    cleanup(maxAge = 24 * 60 * 60 * 1000) {
        if (this.processingQueue) {
            this.processingQueue.cleanup(maxAge);
        }
    }
}

// Create singleton instance
const processingPipeline = new ProcessingPipeline();

export default processingPipeline;