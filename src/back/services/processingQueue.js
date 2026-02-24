import { EventEmitter } from 'events';
import { v4 as uuidv4 } from 'uuid';

/**
 * Processing queue for managing document processing tasks
 * Handles status tracking and retry logic for failed processing
 */
class ProcessingQueue extends EventEmitter {
  constructor(options = {}) {
    super();
    this.queue = new Map(); // Map of taskId -> task
    this.processing = new Set(); // Set of taskIds currently being processed
    this.maxRetries = options.maxRetries || 3;
    this.retryDelay = options.retryDelay || 5000; // 5 seconds
    this.concurrency = options.concurrency || 3; // Max concurrent processing
    this.isRunning = false;
  }

  /**
   * Adds a file to the processing queue
   * @param {Object} fileInfo - File information from file watcher
   * @returns {string} - Task ID
   */
  addFile(fileInfo) {
    const taskId = uuidv4();
    const task = {
      id: taskId,
      filePath: fileInfo.filePath,
      filename: fileInfo.filename,
      relativePath: fileInfo.relativePath,
      invoiceId: fileInfo.invoiceId, // Include invoice ID from pipeline
      status: 'pending',
      retryCount: 0,
      createdAt: new Date(),
      updatedAt: new Date(),
      error: null
    };

    this.queue.set(taskId, task);
    console.log(`Added file to processing queue: ${fileInfo.filename} (ID: ${taskId})`);
    
    this.emit('taskAdded', task);
    
    // Start processing if not already running
    if (!this.isRunning) {
      this.startProcessing();
    }

    return taskId;
  }

  /**
   * Updates the status of a task
   * @param {string} taskId - Task ID
   * @param {string} status - New status
   * @param {string} error - Error message if applicable
   */
  updateTaskStatus(taskId, status, error = null) {
    const task = this.queue.get(taskId);
    if (!task) {
      console.warn(`Task not found: ${taskId}`);
      return;
    }

    const oldStatus = task.status;
    task.status = status;
    task.updatedAt = new Date();
    
    if (error) {
      task.error = error;
    }

    console.log(`Task ${taskId} status changed: ${oldStatus} -> ${status}`);
    
    this.emit('taskStatusChanged', {
      taskId,
      oldStatus,
      newStatus: status,
      task: { ...task }
    });

    // Remove from processing set if completed or failed
    if (status === 'completed' || status === 'failed') {
      this.processing.delete(taskId);
    }
  }

  /**
   * Gets a task by ID
   * @param {string} taskId - Task ID
   * @returns {Object|null} - Task object or null if not found
   */
  getTask(taskId) {
    const task = this.queue.get(taskId);
    return task ? { ...task } : null;
  }

  /**
   * Gets all tasks with optional status filter
   * @param {string} statusFilter - Optional status to filter by
   * @returns {Object[]} - Array of tasks
   */
  getAllTasks(statusFilter = null) {
    const tasks = Array.from(this.queue.values());
    
    if (statusFilter) {
      return tasks.filter(task => task.status === statusFilter);
    }
    
    return tasks.map(task => ({ ...task }));
  }

  /**
   * Gets pending tasks that are ready for processing
   * @returns {Object[]} - Array of pending tasks
   */
  getPendingTasks() {
    return Array.from(this.queue.values())
      .filter(task => task.status === 'pending')
      .sort((a, b) => a.createdAt - b.createdAt);
  }

  /**
   * Gets tasks that need to be retried
   * @returns {Object[]} - Array of tasks ready for retry
   */
  getRetryTasks() {
    const now = new Date();
    return Array.from(this.queue.values())
      .filter(task => 
        task.status === 'retry' && 
        task.retryCount < this.maxRetries &&
        (now - task.updatedAt) >= this.retryDelay
      )
      .sort((a, b) => a.updatedAt - b.updatedAt);
  }

  /**
   * Starts the processing loop
   */
  startProcessing() {
    if (this.isRunning) {
      return;
    }

    this.isRunning = true;
    console.log('Starting processing queue');
    this.emit('processingStarted');
    
    // Start the processing loop
    this.processLoop();
  }

  /**
   * Stops the processing loop
   */
  stopProcessing() {
    this.isRunning = false;
    console.log('Stopping processing queue');
    this.emit('processingStopped');
  }

  /**
   * Main processing loop
   */
  async processLoop() {
    while (this.isRunning) {
      try {
        // Check if we can process more tasks
        if (this.processing.size < this.concurrency) {
          // Get next task to process (pending or retry)
          const pendingTasks = this.getPendingTasks();
          const retryTasks = this.getRetryTasks();
          const nextTasks = [...pendingTasks, ...retryTasks];

          if (nextTasks.length > 0) {
            const availableSlots = this.concurrency - this.processing.size;
            const tasksToProcess = nextTasks.slice(0, availableSlots);

            for (const task of tasksToProcess) {
              this.processTask(task);
            }
          }
        }

        // Wait before next iteration
        await this.sleep(1000); // Check every second
      } catch (error) {
        console.error('Error in processing loop:', error);
        this.emit('processingError', error);
      }
    }
  }

  /**
   * Processes a single task
   * @param {Object} task - Task to process
   */
  async processTask(task) {
    try {
      // Mark as processing
      this.processing.add(task.id);
      this.updateTaskStatus(task.id, 'processing');

      console.log(`Processing task: ${task.filename} (ID: ${task.id}, Attempt: ${task.retryCount + 1})`);

      // Emit processing event for external handlers
      this.emit('taskProcessing', { ...task });

      // The actual processing will be handled by external listeners
      // This queue just manages the workflow and status
      
    } catch (error) {
      console.error(`Error processing task ${task.id}:`, error);
      this.handleTaskError(task.id, error);
    }
  }

  /**
   * Handles task completion (called by external processors)
   * @param {string} taskId - Task ID
   * @param {Object} result - Processing result
   */
  completeTask(taskId, result = null) {
    const task = this.queue.get(taskId);
    if (!task) {
      console.warn(`Cannot complete task - not found: ${taskId}`);
      return;
    }

    this.updateTaskStatus(taskId, 'completed');
    console.log(`Task completed successfully: ${task.filename} (ID: ${taskId})`);
    
    this.emit('taskCompleted', {
      task: { ...task },
      result
    });
  }

  /**
   * Handles task errors and retry logic
   * @param {string} taskId - Task ID
   * @param {Error} error - Error that occurred
   */
  handleTaskError(taskId, error) {
    const task = this.queue.get(taskId);
    if (!task) {
      console.warn(`Cannot handle error for task - not found: ${taskId}`);
      return;
    }

    task.retryCount++;
    const errorMessage = error.message || error.toString();

    if (task.retryCount < this.maxRetries) {
      // Schedule for retry
      this.updateTaskStatus(taskId, 'retry', errorMessage);
      console.log(`Task failed, scheduling retry ${task.retryCount}/${this.maxRetries}: ${task.filename} (ID: ${taskId})`);
      
      this.emit('taskRetry', {
        task: { ...task },
        error: errorMessage,
        retryCount: task.retryCount
      });
    } else {
      // Max retries reached, mark as failed
      this.updateTaskStatus(taskId, 'failed', errorMessage);
      console.log(`Task failed permanently after ${this.maxRetries} retries: ${task.filename} (ID: ${taskId})`);
      
      this.emit('taskFailed', {
        task: { ...task },
        error: errorMessage
      });
    }
  }

  /**
   * Removes completed or failed tasks older than specified time
   * @param {number} maxAge - Maximum age in milliseconds
   */
  cleanup(maxAge = 24 * 60 * 60 * 1000) { // Default: 24 hours
    const now = new Date();
    const tasksToRemove = [];

    for (const [taskId, task] of this.queue.entries()) {
      if ((task.status === 'completed' || task.status === 'failed') &&
          (now - task.updatedAt) > maxAge) {
        tasksToRemove.push(taskId);
      }
    }

    for (const taskId of tasksToRemove) {
      this.queue.delete(taskId);
      console.log(`Cleaned up old task: ${taskId}`);
    }

    if (tasksToRemove.length > 0) {
      this.emit('tasksCleanedUp', tasksToRemove);
    }
  }

  /**
   * Gets queue statistics
   * @returns {Object} - Queue statistics
   */
  getStats() {
    const tasks = Array.from(this.queue.values());
    const stats = {
      total: tasks.length,
      pending: tasks.filter(t => t.status === 'pending').length,
      processing: tasks.filter(t => t.status === 'processing').length,
      completed: tasks.filter(t => t.status === 'completed').length,
      failed: tasks.filter(t => t.status === 'failed').length,
      retry: tasks.filter(t => t.status === 'retry').length,
      currentlyProcessing: this.processing.size,
      isRunning: this.isRunning
    };

    return stats;
  }

  /**
   * Utility function for sleeping
   * @param {number} ms - Milliseconds to sleep
   * @returns {Promise} - Promise that resolves after the specified time
   */
  sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

export default ProcessingQueue;