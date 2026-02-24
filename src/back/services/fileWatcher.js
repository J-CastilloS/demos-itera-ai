import chokidar from 'chokidar';
import path from 'path';
import { fileURLToPath } from 'url';
import { EventEmitter } from 'events';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * File watcher service for monitoring the /docs directory
 * Validates file types and emits events for file system changes
 */
class FileWatcher extends EventEmitter {
  constructor() {
    super();
    this.watcher = null;
    this.watchPath = path.join(__dirname, '../../../docs');
    this.supportedExtensions = ['.pdf', '.png', '.jpg', '.jpeg'];
  }

  /**
   * Validates if a file has a supported format
   * @param {string} filePath - Path to the file
   * @returns {boolean} - True if file format is supported
   */
  isValidFileType(filePath) {
    const ext = path.extname(filePath).toLowerCase();
    return this.supportedExtensions.includes(ext);
  }

  /**
   * Starts monitoring the /docs directory
   */
  start() {
    if (this.watcher) {
      console.log('File watcher is already running');
      return;
    }

    console.log(`Starting file watcher for directory: ${this.watchPath}`);
    
    this.watcher = chokidar.watch(this.watchPath, {
      ignored: /(^|[\/\\])\../, // ignore dotfiles
      persistent: true,
      ignoreInitial: false, // Process existing files on startup
      awaitWriteFinish: {
        stabilityThreshold: 2000, // Wait 2 seconds for file to stabilize
        pollInterval: 100
      }
    });

    // Handle file addition
    this.watcher.on('add', (filePath) => {
      this.handleFileEvent('add', filePath);
    });

    // Handle file change
    this.watcher.on('change', (filePath) => {
      this.handleFileEvent('change', filePath);
    });

    // Handle file deletion
    this.watcher.on('unlink', (filePath) => {
      this.handleFileEvent('delete', filePath);
    });

    // Handle errors
    this.watcher.on('error', (error) => {
      console.error('File watcher error:', error);
      this.emit('error', error);
    });

    // Handle ready event
    this.watcher.on('ready', () => {
      console.log('File watcher is ready and monitoring for changes');
      this.emit('ready');
    });
  }

  /**
   * Handles file system events
   * @param {string} eventType - Type of event (add, change, delete)
   * @param {string} filePath - Path to the affected file
   */
  handleFileEvent(eventType, filePath) {
    const filename = path.basename(filePath);
    const relativePath = path.relative(this.watchPath, filePath);
    
    console.log(`File ${eventType}: ${relativePath}`);

    // Validate file type for add and change events
    if (eventType === 'add' || eventType === 'change') {
      if (!this.isValidFileType(filePath)) {
        console.log(`Skipping unsupported file type: ${filename}`);
        this.emit('invalidFile', {
          filePath,
          filename,
          relativePath,
          reason: 'Unsupported file format'
        });
        return;
      }
    }

    // Emit appropriate event
    this.emit('fileEvent', {
      eventType,
      filePath,
      filename,
      relativePath,
      timestamp: new Date()
    });

    // Emit specific event types
    switch (eventType) {
      case 'add':
        this.emit('fileAdded', {
          filePath,
          filename,
          relativePath,
          timestamp: new Date()
        });
        break;
      case 'change':
        this.emit('fileChanged', {
          filePath,
          filename,
          relativePath,
          timestamp: new Date()
        });
        break;
      case 'delete':
        this.emit('fileDeleted', {
          filePath,
          filename,
          relativePath,
          timestamp: new Date()
        });
        break;
    }
  }

  /**
   * Stops the file watcher
   */
  async stop() {
    if (this.watcher) {
      console.log('Stopping file watcher');
      await this.watcher.close();
      this.watcher = null;
      this.emit('stopped');
    }
  }

  /**
   * Gets the list of supported file extensions
   * @returns {string[]} - Array of supported extensions
   */
  getSupportedExtensions() {
    return [...this.supportedExtensions];
  }

  /**
   * Gets the current watch path
   * @returns {string} - Path being monitored
   */
  getWatchPath() {
    return this.watchPath;
  }
}

export default FileWatcher;