// Log rotation utility for managing log files

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

/**
 * Log rotation configuration
 */
const DEFAULT_CONFIG = {
  maxSize: 10 * 1024 * 1024, // 10MB
  maxFiles: 5,
  compress: true,
  datePattern: 'YYYY-MM-DD',
  filename: 'app.log',
  dir: './logs',
};

/**
 * LogRotator class
 */
class LogRotator {
  constructor(config = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config };
    this.currentSize = 0;
    this.currentFile = null;
    this.ensureLogDirectory();
    this.initializeCurrentFile();
  }

  /**
   * Ensure the log directory exists
   */
  ensureLogDirectory() {
    if (!fs.existsSync(this.config.dir)) {
      fs.mkdirSync(this.config.dir, { recursive: true });
    }
  }

  /**
   * Get the current log file path
   * @returns {string} - The log file path
   */
  getCurrentFilePath() {
    return path.join(this.config.dir, this.config.filename);
  }

  /**
   * Initialize the current log file
   */
  initializeCurrentFile() {
    const filePath = this.getCurrentFilePath();
    
    if (fs.existsSync(filePath)) {
      const stats = fs.statSync(filePath);
      this.currentSize = stats.size;
    } else {
      this.currentSize = 0;
    }
    
    this.currentFile = filePath;
  }

  /**
   * Check if rotation is needed
   * @returns {boolean} - Whether rotation is needed
   */
  shouldRotate() {
    return this.currentSize >= this.config.maxSize;
  }

  /**
   * Rotate the log file
   */
  rotate() {
    const filePath = this.getCurrentFilePath();
    
    if (!fs.existsSync(filePath)) {
      return;
    }

    // Generate rotated filename with timestamp
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const rotatedFilename = `${this.config.filename}.${timestamp}`;
    const rotatedPath = path.join(this.config.dir, rotatedFilename);

    // Rename current file
    fs.renameSync(filePath, rotatedPath);

    // Compress if enabled
    if (this.config.compress) {
      this.compressFile(rotatedPath);
    }

    // Clean up old files
    this.cleanupOldFiles();

    // Reset current size
    this.currentSize = 0;
  }

  /**
   * Compress a log file
   * @param {string} filePath - The file path to compress
   */
  compressFile(filePath) {
    const compressedPath = `${filePath}.gz`;
    
    const readStream = fs.createReadStream(filePath);
    const gzip = zlib.createGzip();
    const writeStream = fs.createWriteStream(compressedPath);

    readStream.pipe(gzip).pipe(writeStream);

    writeStream.on('finish', () => {
      // Delete original file after compression
      fs.unlinkSync(filePath);
    });
  }

  /**
   * Clean up old log files
   */
  cleanupOldFiles() {
    const files = fs.readdirSync(this.config.dir);
    const logFiles = files
      .filter(file => file.startsWith(this.config.filename))
      .map(file => ({
        name: file,
        path: path.join(this.config.dir, file),
        time: fs.statSync(path.join(this.config.dir, file)).mtime.getTime(),
      }))
      .sort((a, b) => b.time - a.time);

    // Keep only the most recent files
    const filesToDelete = logFiles.slice(this.config.maxFiles);
    
    filesToDelete.forEach(file => {
      try {
        fs.unlinkSync(file.path);
      } catch (error) {
        console.error(`Failed to delete old log file ${file.name}:`, error);
      }
    });
  }

  /**
   * Write to the log file
   * @param {string} message - The message to write
   */
  write(message) {
    // Check if rotation is needed
    if (this.shouldRotate()) {
      this.rotate();
    }

    // Write message
    fs.appendFileSync(this.currentFile, message + '\n');
    this.currentSize += message.length + 1;
  }

  /**
   * Get log file statistics
   * @returns {Object} - Statistics about the log files
   */
  getStats() {
    const files = fs.readdirSync(this.config.dir);
    const logFiles = files.filter(file => file.startsWith(this.config.filename));
    
    let totalSize = 0;
    const fileStats = logFiles.map(file => {
      const filePath = path.join(this.config.dir, file);
      const stats = fs.statSync(filePath);
      totalSize += stats.size;
      return {
        name: file,
        size: stats.size,
        modified: stats.mtime,
      };
    });

    return {
      totalFiles: logFiles.length,
      totalSize,
      maxSize: this.config.maxSize,
      maxFiles: this.config.maxFiles,
      files: fileStats,
    };
  }
}

/**
 * Create a log rotator instance
 * @param {Object} config - Configuration object
 * @returns {LogRotator} - The log rotator instance
 */
function createLogRotator(config = {}) {
  return new LogRotator(config);
}

/**
 * Singleton log rotator instance
 */
let globalRotator = null;

/**
 * Get or create the global log rotator
 * @param {Object} config - Configuration object
 * @returns {LogRotator} - The log rotator instance
 */
function getLogRotator(config = {}) {
  if (!globalRotator) {
    globalRotator = createLogRotator(config);
  }
  return globalRotator;
}

/**
 * Set up automatic log rotation
 * @param {Object} config - Configuration object
 * @returns {LogRotator} - The log rotator instance
 */
function setupLogRotation(config = {}) {
  const rotator = getLogRotator(config);
  
  // Override console methods to use log rotation
  const originalConsole = {
    log: console.log,
    error: console.error,
    warn: console.warn,
    info: console.info,
    debug: console.debug,
  };

  const createRotatedLogger = (level, originalMethod) => {
    return (...args) => {
      const message = args.map(arg => 
        typeof arg === 'object' ? JSON.stringify(arg, null, 2) : String(arg)
      ).join(' ');
      
      rotator.write(`[${level}] ${message}`);
      originalMethod.apply(console, args);
    };
  };

  console.log = createRotatedLogger('LOG', originalConsole.log);
  console.error = createRotatedLogger('ERROR', originalConsole.error);
  console.warn = createRotatedLogger('WARN', originalConsole.warn);
  console.info = createRotatedLogger('INFO', originalConsole.info);
  console.debug = createRotatedLogger('DEBUG', originalConsole.debug);

  return rotator;
}

/**
 * Restore original console methods
 */
function restoreConsole() {
  if (globalRotator && globalRotator.originalConsole) {
    Object.assign(console, globalRotator.originalConsole);
  }
}

module.exports = {
  LogRotator,
  createLogRotator,
  getLogRotator,
  setupLogRotation,
  restoreConsole,
  DEFAULT_CONFIG,
};
