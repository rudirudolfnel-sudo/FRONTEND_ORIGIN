// Error message utility for better user-facing error messages

/**
 * Error code to message mapping
 */
const errorMessages = {
  // Git errors
  GIT_NO_WORKSPACE: 'No workspace selected. Please select a workspace first.',
  GIT_NOT_REPO: 'The selected directory is not a Git repository.',
  GIT_NO_CHANGES: 'No changes to commit.',
  GIT_COMMIT_FAILED: 'Failed to commit changes. Please check your commit message and try again.',
  GIT_STAGE_FAILED: 'Failed to stage files. Please try again.',
  GIT_UNSTAGE_FAILED: 'Failed to unstage files. Please try again.',
  GIT_BLAME_FAILED: 'Failed to retrieve blame information. The file may not be tracked by Git.',
  
  // File errors
  FILE_NOT_FOUND: 'The requested file was not found.',
  FILE_READ_FAILED: 'Failed to read the file. Please check if the file exists and you have permission to read it.',
  FILE_WRITE_FAILED: 'Failed to write the file. Please check if you have permission to write to this location.',
  FILE_DELETE_FAILED: 'Failed to delete the file. Please check if the file exists and you have permission to delete it.',
  FILE_INVALID_PATH: 'The file path is invalid.',
  
  // API errors
  API_NO_KEY: 'API key is missing. Please configure your API key in settings.',
  API_INVALID_KEY: 'The provided API key is invalid. Please check your settings.',
  API_RATE_LIMIT: 'API rate limit exceeded. Please wait a moment and try again.',
  API_TIMEOUT: 'The API request timed out. Please check your connection and try again.',
  API_ERROR: 'An error occurred while communicating with the API. Please try again.',
  
  // Memory server errors
  MEMORY_NOT_AVAILABLE: 'Memory server is not available. Please check if the server is running.',
  MEMORY_SAVE_FAILED: 'Failed to save data to memory server.',
  MEMORY_RETRIEVE_FAILED: 'Failed to retrieve data from memory server.',
  
  // Validation errors
  VALIDATION_FAILED: 'The provided data is invalid. Please check your input.',
  VALIDATION_REQUIRED_FIELD: 'Required field is missing: {field}',
  VALIDATION_INVALID_TYPE: 'Invalid type for field {field}: expected {expected}, got {actual}',
  
  // Network errors
  NETWORK_OFFLINE: 'You appear to be offline. Please check your internet connection.',
  NETWORK_ERROR: 'A network error occurred. Please check your connection and try again.',
  
  // General errors
  UNKNOWN_ERROR: 'An unexpected error occurred. Please try again.',
  PERMISSION_DENIED: 'You do not have permission to perform this action.',
};

/**
 * Get a user-friendly error message
 * @param {string|Error} error - The error object or error code
 * @param {Object} context - Additional context for the error
 * @returns {string} - A user-friendly error message
 */
function getErrorMessage(error, context = {}) {
  if (typeof error === 'string') {
    return errorMessages[error] || error;
  }

  if (error instanceof Error) {
    // Check if the error has a code that maps to a message
    if (error.code && errorMessages[error.code]) {
      let message = errorMessages[error.code];
      
      // Replace placeholders with context values
      Object.keys(context).forEach(key => {
        message = message.replace(`{${key}}`, context[key]);
      });
      
      return message;
    }

    // Return the error message if it's user-friendly
    if (error.message && !error.message.includes('Error:')) {
      return error.message;
    }

    // Return a generic error message
    return errorMessages.UNKNOWN_ERROR;
  }

  return errorMessages.UNKNOWN_ERROR;
}

/**
 * Create a standardized error object
 * @param {string} code - The error code
 * @param {string} message - The error message
 * @param {Object} details - Additional error details
 * @returns {Object} - The error object
 */
function createError(code, message, details = {}) {
  return {
    code,
    message: message || errorMessages[code] || errorMessages.UNKNOWN_ERROR,
    details,
    timestamp: new Date().toISOString(),
  };
}

/**
 * Format an error for API responses
 * @param {Error|string} error - The error
 * @param {Object} context - Additional context
 * @returns {Object} - Formatted error for API response
 */
function formatApiError(error, context = {}) {
  const message = getErrorMessage(error, context);
  
  return {
    error: true,
    message,
    code: error.code || 'UNKNOWN_ERROR',
    details: error.details || context,
    timestamp: new Date().toISOString(),
  };
}

/**
 * Get a suggested action for an error
 * @param {string} code - The error code
 * @returns {string} - Suggested action
 */
function getSuggestedAction(code) {
  const actions = {
    GIT_NO_WORKSPACE: 'Select a workspace from the file explorer.',
    GIT_NOT_REPO: 'Initialize a Git repository in this directory.',
    GIT_NO_CHANGES: 'Make some changes to your files first.',
    GIT_COMMIT_FAILED: 'Check your commit message and ensure files are staged.',
    API_NO_KEY: 'Go to Settings and configure your API key.',
    API_INVALID_KEY: 'Verify your API key in Settings.',
    API_RATE_LIMIT: 'Wait a few moments before trying again.',
    API_TIMEOUT: 'Check your internet connection and try again.',
    NETWORK_OFFLINE: 'Check your internet connection.',
    PERMISSION_DENIED: 'Check your file permissions.',
    FILE_NOT_FOUND: 'Verify the file path and try again.',
  };

  return actions[code] || 'Please try again or contact support if the issue persists.';
}

/**
 * Create a comprehensive error response
 * @param {Error|string} error - The error
 * @param {Object} context - Additional context
 * @returns {Object} - Comprehensive error response
 */
function createErrorResponse(error, context = {}) {
  const message = getErrorMessage(error, context);
  const code = error.code || (typeof error === 'string' ? error : 'UNKNOWN_ERROR');
  
  return {
    success: false,
    error: {
      code,
      message,
      suggestedAction: getSuggestedAction(code),
      details: error.details || context,
      timestamp: new Date().toISOString(),
    },
  };
}

/**
 * Log an error with context
 * @param {Error|string} error - The error
 * @param {Object} context - Additional context
 */
function logError(error, context = {}) {
  const code = error.code || (typeof error === 'string' ? error : 'UNKNOWN_ERROR');
  const message = getErrorMessage(error, context);
  
  console.error(`[ERROR] ${code}: ${message}`, {
    error: error instanceof Error ? error.stack : error,
    context,
    timestamp: new Date().toISOString(),
  });
}

/**
 * Error class with code support
 */
class CodedError extends Error {
  constructor(code, message, details = {}) {
    super(message || errorMessages[code] || errorMessages.UNKNOWN_ERROR);
    this.code = code;
    this.details = details;
    this.name = 'CodedError';
  }
}

module.exports = {
  errorMessages,
  getErrorMessage,
  createError,
  formatApiError,
  getSuggestedAction,
  createErrorResponse,
  logError,
  CodedError,
};
