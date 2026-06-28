/**
 * Cancellation support for dataset ingestion
 * Allows cancelling long-running operations
 */

class CancellableOperation {
  constructor(operationId) {
    this.operationId = operationId;
    this.cancelled = false;
    this.cancelReason = null;
    this.onCancelCallbacks = [];
  }

  /**
   * Cancel the operation
   @param {string} reason - Cancellation reason
   @returns {void}
   */
  cancel(reason = 'Operation cancelled by user') {
    if (this.cancelled) return;

    this.cancelled = true;
    this.cancelReason = reason;

    // Execute all cancel callbacks
    this.onCancelCallbacks.forEach(callback => {
      try {
        callback(reason);
      } catch (error) {
        console.error('Cancel callback error:', error);
      }
    });
  }

  /**
   * Check if operation is cancelled
   @returns {boolean} Cancellation status
   */
  isCancelled() {
    return this.cancelled;
  }

  /**
   * Add cancel callback
   @param {Function} callback - Callback function
   @returns {void}
   */
  onCancel(callback) {
    this.onCancelCallbacks.push(callback);
  }

  /**
   * Throw if cancelled
   @returns {void}
   @throws {Error} If operation is cancelled
   */
  throwIfCancelled() {
    if (this.cancelled) {
      throw new Error(this.cancelReason || 'Operation was cancelled');
    }
  }
}

class CancellationManager {
  constructor() {
    this.operations = new Map();
  }

  /**
   * Create a new cancellable operation
   @param {string} operationId - Unique operation ID
   @returns {CancellableOperation} Operation object
   */
  createOperation(operationId) {
    const operation = new CancellableOperation(operationId);
    this.operations.set(operationId, operation);
    return operation;
  }

  /**
   * Get an operation
   @param {string} operationId - Operation ID
   @returns {CancellableOperation|null} Operation object
   */
  getOperation(operationId) {
    return this.operations.get(operationId) || null;
  }

  /**
   * Cancel an operation
   @param {string} operationId - Operation ID
   @param {string} reason - Cancellation reason
   @returns {boolean} Success status
   */
  cancelOperation(operationId, reason) {
    const operation = this.operations.get(operationId);
    if (operation) {
      operation.cancel(reason);
      return true;
    }
    return false;
  }

  /**
   * Delete an operation
   @param {string} operationId - Operation ID
   @returns {boolean} Success status
   */
  deleteOperation(operationId) {
    return this.operations.delete(operationId);
  }

  /**
   * Cancel all operations
   @param {string} reason - Cancellation reason
   @returns {number} Number of operations cancelled
   */
  cancelAll(reason = 'All operations cancelled') {
    let count = 0;
    for (const operation of this.operations.values()) {
      if (!operation.isCancelled()) {
        operation.cancel(reason);
        count++;
      }
    }
    return count;
  }

  /**
   * Get all active operations
   @returns {Array} Array of active operations
   */
  getActiveOperations() {
    return Array.from(this.operations.values()).filter(op => !op.isCancelled());
  }

  /**
   * Get operation count
   @returns {number} Number of operations
   */
  getOperationCount() {
    return this.operations.size;
  }
}

/**
 * Wrap an async function with cancellation support
 * @param {Function} fn - Async function to wrap
 * @param {CancellationManager} manager - Cancellation manager
 * @param {string} operationId - Operation ID
 * @returns {Function} Wrapped function
 */
function withCancellation(fn, manager, operationId) {
  return async (...args) => {
    const operation = manager.getOperation(operationId);
    if (!operation) {
      throw new Error(`Operation ${operationId} not found`);
    }

    operation.throwIfCancelled();

    try {
      const result = await fn(...args, () => operation.isCancelled());
      operation.throwIfCancelled();
      return result;
    } catch (error) {
      if (operation.isCancelled()) {
        throw new Error(`Operation cancelled: ${operation.cancelReason}`);
      }
      throw error;
    }
  };
}

/**
 * Create a cancellable async iterator
 * @param {AsyncIterator} iterator - Async iterator to wrap
 * @param {CancellableOperation} operation - Cancellable operation
 * @returns {AsyncIterator} Cancellable async iterator
 */
async function* cancellableIterator(iterator, operation) {
  try {
    for await (const item of iterator) {
      operation.throwIfCancelled();
      yield item;
    }
  } catch (error) {
    if (operation.isCancelled()) {
      throw new Error(`Operation cancelled: ${operation.cancelReason}`);
    }
    throw error;
  }
}

/**
 * Create a cancellable batch processor
 * @param {Array} items - Items to process
 * @param {Function} processor - Processing function
 * @param {CancellableOperation} operation - Cancellable operation
 * @param {Object} options - Processing options
 * @returns {AsyncGenerator} Async generator
 */
async function* cancellableBatchProcessor(items, processor, operation, options = {}) {
  const { batchSize = 10, onProgress } = options;
  const total = items.length;

  for (let i = 0; i < items.length; i += batchSize) {
    operation.throwIfCancelled();

    const batch = items.slice(i, i + batchSize);
    const results = await Promise.all(
      batch.map(item => processor(item))
    );

    if (onProgress) {
      onProgress({
        processed: Math.min(i + batchSize, total),
        total,
        progress: ((Math.min(i + batchSize, total)) / total) * 100,
      });
    }

    yield* results;
  }
}

/**
 * Setup cancellation routes for Express
 * @param {Object} app - Express app
 * @param {CancellationManager} manager - Cancellation manager
 * @returns {void}
 */
function setupCancellationRoutes(app, manager) {
  // Cancel operation endpoint
  app.post('/api/operations/:operationId/cancel', (req, res) => {
    const { operationId } = req.params;
    const { reason } = req.body;

    const success = manager.cancelOperation(operationId, reason || 'Cancelled via API');
    
    if (success) {
      res.json({ success: true, operationId });
    } else {
      res.status(404).json({ error: 'Operation not found' });
    }
  });

  // Get operation status endpoint
  app.get('/api/operations/:operationId/status', (req, res) => {
    const { operationId } = req.params;
    const operation = manager.getOperation(operationId);

    if (operation) {
      res.json({
        operationId,
        cancelled: operation.isCancelled(),
        cancelReason: operation.cancelReason,
      });
    } else {
      res.status(404).json({ error: 'Operation not found' });
    }
  });

  // Cancel all operations endpoint
  app.post('/api/operations/cancel-all', (req, res) => {
    const { reason } = req.body;
    const count = manager.cancelAll(reason || 'All operations cancelled via API');
    
    res.json({ success: true, count });
  });

  // Get active operations endpoint
  app.get('/api/operations/active', (req, res) => {
    const active = manager.getActiveOperations();
    res.json({
      count: active.length,
      operations: active.map(op => op.operationId),
    });
  });
}

module.exports = {
  CancellableOperation,
  CancellationManager,
  withCancellation,
  cancellableIterator,
  cancellableBatchProcessor,
  setupCancellationRoutes,
};
