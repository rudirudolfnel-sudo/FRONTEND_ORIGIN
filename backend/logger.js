// Logging utility with configurable log levels

/**
 * Log levels in order of severity
 */
const LOG_LEVELS = {
  DEBUG: 0,
  INFO: 1,
  WARN: 2,
  ERROR: 3,
  SILENT: 4,
};

/**
 * Default log level configuration
 */
const DEFAULT_LOG_LEVEL = process.env.LOG_LEVEL || 'INFO';

/**
 * Logger class with configurable log levels
 */
class Logger {
  constructor(options = {}) {
    this.level = LOG_LEVELS[options.level || DEFAULT_LOG_LEVEL] ?? LOG_LEVELS.INFO;
    this.prefix = options.prefix || '';
    this.enableTimestamp = options.enableTimestamp ?? true;
    this.enableColors = options.enableColors ?? true;
    this.logToFile = options.logToFile ?? false;
    this.logFilePath = options.logFilePath || './logs/app.log';
  }

  /**
   * Set the log level
   * @param {string} level - The log level (DEBUG, INFO, WARN, ERROR, SILENT)
   */
  setLevel(level) {
    this.level = LOG_LEVELS[level] ?? LOG_LEVELS.INFO;
  }

  /**
   * Get the current log level
   * @returns {number} - The current log level
   */
  getLevel() {
    return this.level;
  }

  /**
   * Format a log message
   * @param {string} level - The log level
   * @param {string} message - The message
   * @param {Array} args - Additional arguments
   * @returns {string} - Formatted message
   */
  formatMessage(level, message, args) {
    const timestamp = this.enableTimestamp ? new Date().toISOString() : '';
    const prefix = this.prefix ? `[${this.prefix}]` : '';
    const levelStr = `[${level}]`;
    
    let formatted = '';
    if (timestamp) formatted += `${timestamp} `;
    formatted += `${levelStr} ${prefix} ${message}`;
    
    if (args.length > 0) {
      formatted += ' ' + args.map(arg => 
        typeof arg === 'object' ? JSON.stringify(arg, null, 2) : String(arg)
      ).join(' ');
    }
    
    return formatted;
  }

  /**
   * Colorize a message (if colors are enabled)
   * @param {string} level - The log level
   * @param {string} message - The message
   * @returns {string} - Colorized message
   */
  colorize(level, message) {
    if (!this.enableColors) return message;

    const colors = {
      DEBUG: '\x1b[36m', // Cyan
      INFO: '\x1b[32m',  // Green
      WARN: '\x1b[33m',  // Yellow
      ERROR: '\x1b[31m', // Red
      RESET: '\x1b[0m',
    };

    const color = colors[level] || '';
    const reset = colors.RESET;
    
    return `${color}${message}${reset}`;
  }

  /**
   * Log a debug message
   * @param {string} message - The message
   * @param {...any} args - Additional arguments
   */
  debug(message, ...args) {
    if (this.level <= LOG_LEVELS.DEBUG) {
      const formatted = this.formatMessage('DEBUG', message, args);
      console.debug(this.colorize('DEBUG', formatted));
    }
  }

  /**
   * Log an info message
   * @param {string} message - The message
   * @param {...any} args - Additional arguments
   */
  info(message, ...args) {
    if (this.level <= LOG_LEVELS.INFO) {
      const formatted = this.formatMessage('INFO', message, args);
      console.info(this.colorize('INFO', formatted));
    }
  }

  /**
   * Log a warning message
   * @param {string} message - The message
   * @param {...any} args - Additional arguments
   */
  warn(message, ...args) {
    if (this.level <= LOG_LEVELS.WARN) {
      const formatted = this.formatMessage('WARN', message, args);
      console.warn(this.colorize('WARN', formatted));
    }
  }

  /**
   * Log an error message
   * @param {string} message - The message
   * @param {...any} args - Additional arguments
   */
  error(message, ...args) {
    if (this.level <= LOG_LEVELS.ERROR) {
      const formatted = this.formatMessage('ERROR', message, args);
      console.error(this.colorize('ERROR', formatted));
    }
  }

  /**
   * Create a child logger with a different prefix
   * @param {string} prefix - The child logger prefix
   * @returns {Logger} - The child logger
   */
  child(prefix) {
    return new Logger({
      level: Object.keys(LOG_LEVELS).find(key => LOG_LEVELS[key] === this.level),
      prefix: this.prefix ? `${this.prefix}:${prefix}` : prefix,
      enableTimestamp: this.enableTimestamp,
      enableColors: this.enableColors,
      logToFile: this.logToFile,
      logFilePath: this.logFilePath,
    });
  }
}

/**
 * Create a logger instance
 * @param {Object} options - Logger options
 * @returns {Logger} - The logger instance
 */
function createLogger(options = {}) {
  return new Logger(options);
}

/**
 * Global logger instance
 */
const logger = createLogger({
  level: process.env.LOG_LEVEL || 'INFO',
  prefix: 'APP',
});

/**
 * Category-specific loggers
 */
const loggers = {
  app: logger,
  api: logger.child('API'),
  git: logger.child('GIT'),
  memory: logger.child('MEMORY'),
  websocket: logger.child('WS'),
  file: logger.child('FILE'),
  auth: logger.child('AUTH'),
  error: logger.child('ERROR'),
};

/**
 * Configure all loggers
 * @param {Object} config - Configuration object
 */
function configureLoggers(config) {
  const { level, enableTimestamp, enableColors } = config;
  
  Object.values(loggers).forEach(loggerInstance => {
    if (level) loggerInstance.setLevel(level);
    if (enableTimestamp !== undefined) loggerInstance.enableTimestamp = enableTimestamp;
    if (enableColors !== undefined) loggerInstance.enableColors = enableColors;
  });
}

/**
 * Get a logger by category
 * @param {string} category - The logger category
 * @returns {Logger} - The logger instance
 */
function getLogger(category = 'app') {
  return loggers[category] || logger;
}

/**
 * Middleware to log HTTP requests
 * @param {Object} req - Express request
 * @param {Object} res - Express response
 * @param {Function} next - Express next function
 */
function requestLogger(req, res, next) {
  const start = Date.now();
  const apiLogger = getLogger('api');
  
  apiLogger.info(`${req.method} ${req.path}`, {
    query: req.query,
    ip: req.ip,
  });

  res.on('finish', () => {
    const duration = Date.now() - start;
    const level = res.statusCode >= 400 ? 'error' : 'info';
    
    apiLogger[level](`${req.method} ${req.path} - ${res.statusCode} (${duration}ms)`);
  });

  next();
}

module.exports = {
  Logger,
  createLogger,
  logger,
  loggers,
  getLogger,
  configureLoggers,
  requestLogger,
  LOG_LEVELS,
};
