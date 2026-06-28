/**
 * Progress tracking for dataset ingestion
 * Tracks and reports progress of long-running operations
 */

class ProgressTracker {
  constructor(options = {}) {
    this.operations = new Map();
    this.updateInterval = options.updateInterval || 1000;
    this.listeners = new Map();
  }

  /**
   * Create a new operation
   @param {string} operationId - Unique operation ID
   @param {Object} metadata - Operation metadata
   @returns {Object} Operation object
   */
  createOperation(operationId, metadata = {}) {
    const operation = {
      id: operationId,
      status: 'pending',
      progress: 0,
      total: 0,
      processed: 0,
      startTime: Date.now(),
      endTime: null,
      error: null,
      metadata,
      stages: [],
      currentStage: null,
    };

    this.operations.set(operationId, operation);
    this.notifyListeners(operationId, operation);
    return operation;
  }

  /**
   * Update operation progress
   @param {string} operationId - Operation ID
   @param {Object} updates - Progress updates
   @returns {Object} Updated operation
   */
  updateProgress(operationId, updates = {}) {
    const operation = this.operations.get(operationId);
    if (!operation) {
      throw new Error(`Operation ${operationId} not found`);
    }

    Object.assign(operation, updates);

    // Calculate progress percentage
    if (operation.total > 0) {
      operation.progress = (operation.processed / operation.total) * 100;
    }

    this.notifyListeners(operationId, operation);
    return operation;
  }

  /**
   * Set operation status
   @param {string} operationId - Operation ID
   @param {string} status - New status
   @returns {Object} Updated operation
   */
  setStatus(operationId, status) {
    return this.updateProgress(operationId, { status });
  }

  /**
   * Add a stage to the operation
   @param {string} operationId - Operation ID
   @param {string} stageName - Stage name
   @returns {Object} Updated operation
   */
  addStage(operationId, stageName) {
    const operation = this.operations.get(operationId);
    if (!operation) {
      throw new Error(`Operation ${operationId} not found`);
    }

    const stage = {
      name: stageName,
      startTime: Date.now(),
      endTime: null,
    };

    operation.stages.push(stage);
    operation.currentStage = stageName;

    this.notifyListeners(operationId, operation);
    return operation;
  }

  /**
   * Complete current stage
   @param {string} operationId - Operation ID
   @returns {Object} Updated operation
   */
  completeStage(operationId) {
    const operation = this.operations.get(operationId);
    if (!operation || !operation.currentStage) {
      return operation;
    }

    const stage = operation.stages.find(s => s.name === operation.currentStage);
    if (stage) {
      stage.endTime = Date.now();
    }

    this.notifyListeners(operationId, operation);
    return operation;
  }

  /**
   * Mark operation as complete
   @param {string} operationId - Operation ID
   @param {Object} result - Operation result
   @returns {Object} Completed operation
   */
  completeOperation(operationId, result = {}) {
    const operation = this.operations.get(operationId);
    if (!operation) {
      throw new Error(`Operation ${operationId} not found`);
    }

    operation.status = 'completed';
    operation.progress = 100;
    operation.endTime = Date.now();
    operation.result = result;

    if (operation.currentStage) {
      this.completeStage(operationId);
    }

    this.notifyListeners(operationId, operation);
    return operation;
  }

  /**
   * Mark operation as failed
   @param {string} operationId - Operation ID
   @param {Error} error - Error object
   @returns {Object} Failed operation
   */
  failOperation(operationId, error) {
    const operation = this.operations.get(operationId);
    if (!operation) {
      throw new Error(`Operation ${operationId} not found`);
    }

    operation.status = 'failed';
    operation.error = error.message || String(error);
    operation.endTime = Date.now();

    this.notifyListeners(operationId, operation);
    return operation;
  }

  /**
   * Cancel an operation
   @param {string} operationId - Operation ID
   @returns {Object} Cancelled operation
   */
  cancelOperation(operationId) {
    const operation = this.operations.get(operationId);
    if (!operation) {
      throw new Error(`Operation ${operationId} not found`);
    }

    operation.status = 'cancelled';
    operation.endTime = Date.now();

    this.notifyListeners(operationId, operation);
    return operation;
  }

  /**
   * Get operation status
   @param {string} operationId - Operation ID
   @returns {Object|null} Operation object
   */
  getOperation(operationId) {
    return this.operations.get(operationId) || null;
  }

  /**
   * Get all operations
   @returns {Array} Array of all operations
   */
  getAllOperations() {
    return Array.from(this.operations.values());
  }

  /**
   * Get active operations
   @returns {Array} Array of active operations
   */
  getActiveOperations() {
    return this.getAllOperations().filter(
      op => ['pending', 'running'].includes(op.status)
    );
  }

  /**
   * Add progress listener
   @param {string} operationId - Operation ID
   @param {Function} callback - Callback function
   @returns {void}
   */
  addListener(operationId, callback) {
    if (!this.listeners.has(operationId)) {
      this.listeners.set(operationId, []);
    }
    this.listeners.get(operationId).push(callback);
  }

  /**
   * Remove progress listener
   @param {string} operationId - Operation ID
   @param {Function} callback - Callback function
   @returns {void}
   */
  removeListener(operationId, callback) {
    const callbacks = this.listeners.get(operationId);
    if (callbacks) {
      const index = callbacks.indexOf(callback);
      if (index > -1) {
        callbacks.splice(index, 1);
      }
    }
  }

  /**
   * Notify all listeners for an operation
   @param {string} operationId - Operation ID
   @param {Object} operation - Operation object
   @returns {void}
   */
  notifyListeners(operationId, operation) {
    const callbacks = this.listeners.get(operationId);
    if (callbacks) {
      callbacks.forEach(callback => {
        try {
          callback(operation);
        } catch (error) {
          console.error('Listener callback error:', error);
        }
      });
    }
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
   * Clear all completed operations
   @returns {number} Number of operations cleared
   */
  clearCompleted() {
    let count = 0;
    for (const [id, operation] of this.operations.entries()) {
      if (['completed', 'failed', 'cancelled'].includes(operation.status)) {
        this.operations.delete(id);
        count++;
      }
    }
    return count;
  }

  /**
   * Get operation statistics
   @returns {Object} Statistics object
   */
  getStats() {
    const operations = this.getAllOperations();
    const stats = {
      total: operations.length,
      pending: 0,
      running: 0,
      completed: 0,
      failed: 0,
      cancelled: 0,
      avgDuration: 0,
    };

    let totalDuration = 0;
    let completedCount = 0;

    operations.forEach(op => {
      stats[op.status]++;
      
      if (op.endTime && op.startTime) {
        totalDuration += op.endTime - op.startTime;
        completedCount++;
      }
    });

    if (completedCount > 0) {
      stats.avgDuration = Math.round(totalDuration / completedCount);
    }

    return stats;
  }
}

/**
 * Create a progress tracker instance
 * @param {Object} options - Tracker options
 * @returns {ProgressTracker} Tracker instance
 */
function createProgressTracker(options) {
  return new ProgressTracker(options);
}

/**
 * Wrap an async function with progress tracking
 * @param {Function} fn - Async function to wrap
 * @param {ProgressTracker} tracker - Progress tracker instance
 * @param {string} operationId - Operation ID
 * @param {Object} metadata - Operation metadata
 * @returns {Function} Wrapped function
 */
function withProgress(fn, tracker, operationId, metadata = {}) {
  return async (...args) => {
    tracker.createOperation(operationId, metadata);
    tracker.setStatus(operationId, 'running');

    try {
      const result = await fn(...args, (progress) => {
        tracker.updateProgress(operationId, progress);
      });
      
      tracker.completeOperation(operationId, { result });
      return result;
    } catch (error) {
      tracker.failOperation(operationId, error);
      throw error;
    }
  };
}

module.exports = {
  ProgressTracker,
  createProgressTracker,
  withProgress,
};
