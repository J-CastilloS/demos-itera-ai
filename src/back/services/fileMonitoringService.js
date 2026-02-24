import FileWatcher from './fileWatcher.js';
import ProcessingQueue from './processingQueue.js';
import { EventEmitter } from 'events';

/**
 * File monitoring service that integrates file watcher with processing queue
 * Coordinates file detection, validation, and processing workflow
 */
class FileMonitoringService extends EventEmitter {
  constructor(options = {}) {
    super();
    this.fileWatcher = new FileWatcher();
    this.processingQueue = new ProcessingQueue(options.queueOptions || {});
    this.isRunning = false;
    
    this.setupEventHandlers();
  }

  /**
   * Sets up event handlers between file watcher and processing queue
   */
  setupEventHandlers() {
    // File watcher events
    this.fileWatcher.on('fileAdded', (fileInfo) => {
      console.log(`New file detected: ${fileInfo.filename}`);
      const taskId = this.processingQueue.addFile(fileInfo);
      this.emit('fileDetected', { ...fileInfo, taskId });
    });

    this.fileWatcher.on('fileChanged', (fileInfo) => {
      console.log(`File changed: ${fileInfo.filename}`);
      // For changed files, we might want to reprocess them
      const taskId = this.processingQueue.addFile(fileInfo);
      this.emit('fileChanged', { ...fileInfo, taskId });
    });

    this.fileWatcher.on('fileDeleted', (fileInfo) => {
      console.log(`File deleted: ${fileInfo.filename}`);
      this.emit('fileDeleted', fileInfo);
    });

    this.fileWatcher.on('invalidFile', (fileInfo) => {
      console.log(`Invalid file detected: ${fileInfo.filename} - ${fileInfo.reason}`);
      this.emit('invalidFile', fileInfo);
    });

    this.fileWatcher.on('error', (error) => {
      console.error('File watcher error:', error);
      this.emit('error', error);
    });

    // Processing queue events
    this.processingQueue.on('taskProcessing', (task) => {
      console.log(`Processing started for: ${task.filename}`);
      this.emit('processingStarted', task);
    });

    this.processingQueue.on('taskCompleted', (data) => {
      console.log(`Processing completed for: ${data.task.filename}`);
      this.emit('processingCompleted', data);
    });

    this.processingQueue.on('taskFailed', (data) => {
      console.log(`Processing failed for: ${data.task.filename}`);
      this.emit('processingFailed', data);
    });

    this.processingQueue.on('taskRetry', (data) => {
      console.log(`Processing retry for: ${data.task.filename} (${data.retryCount}/${this.processingQueue.maxRetries})`);
      this.emit('processingRetry', data);
    });

    this.processingQueue.on('taskStatusChanged', (data) => {
      this.emit('taskStatusChanged', data);
    });
  }

  /**
   * Starts the file monitoring service
   */
  async start() {
    if (this.isRunning) {
      console.log('File monitoring service is already running');
      return;
    }

    console.log('Starting file monitoring service...');
    this.isRunning = true;

    try {
      // Start file watcher
      this.fileWatcher.start();
      
      // Start processing queue
      this.processingQueue.startProcessing();

      console.log('File monitoring service started successfully');
      this.emit('started');
    } catch (error) {
      console.error('Error starting file monitoring service:', error);
      this.isRunning = false;
      this.emit('error', error);
      throw error;
    }
  }

  /**
   * Stops the file monitoring service
   */
  async stop() {
    if (!this.isRunning) {
      console.log('File monitoring service is not running');
      return;
    }

    console.log('Stopping file monitoring service...');
    this.isRunning = false;

    try {
      // Stop processing queue
      this.processingQueue.stopProcessing();
      
      // Stop file watcher
      await this.fileWatcher.stop();

      console.log('File monitoring service stopped successfully');
      this.emit('stopped');
    } catch (error) {
      console.error('Error stopping file monitoring service:', error);
      this.emit('error', error);
      throw error;
    }
  }

  /**
   * Gets the current status of the monitoring service
   * @returns {Object} - Service status information
   */
  getStatus() {
    return {
      isRunning: this.isRunning,
      watchPath: this.fileWatcher.getWatchPath(),
      supportedExtensions: this.fileWatcher.getSupportedExtensions(),
      queueStats: this.processingQueue.getStats()
    };
  }

  /**
   * Gets all tasks from the processing queue
   * @param {string} statusFilter - Optional status filter
   * @returns {Object[]} - Array of tasks
   */
  getTasks(statusFilter = null) {
    return this.processingQueue.getAllTasks(statusFilter);
  }

  /**
   * Gets a specific task by ID
   * @param {string} taskId - Task ID
   * @returns {Object|null} - Task object or null if not found
   */
  getTask(taskId) {
    return this.processingQueue.getTask(taskId);
  }

  /**
   * Manually completes a task (called by external processors)
   * @param {string} taskId - Task ID
   * @param {Object} result - Processing result
   */
  completeTask(taskId, result = null) {
    this.processingQueue.completeTask(taskId, result);
  }

  /**
   * Manually fails a task (called by external processors)
   * @param {string} taskId - Task ID
   * @param {Error} error - Error that occurred
   */
  failTask(taskId, error) {
    this.processingQueue.handleTaskError(taskId, error);
  }

  /**
   * Cleans up old completed/failed tasks
   * @param {number} maxAge - Maximum age in milliseconds
   */
  cleanup(maxAge) {
    this.processingQueue.cleanup(maxAge);
  }
}

export default FileMonitoringService;