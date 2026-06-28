// Git operation queue to prevent conflicts and ensure sequential execution

class GitOperationQueue {
  constructor() {
    this.queue = [];
    this.isProcessing = false;
    this.maxConcurrent = 1; // Git operations should be sequential
  }

  /**
   * Add a git operation to the queue
   * @param {Function} operation - The git operation function to execute
   * @param {Object} options - Options for the operation
   * @param {string} options.name - Name of the operation for logging
   * @param {Function} options.onSuccess - Callback when operation succeeds
   * @param {Function} options.onError - Callback when operation fails
   * @returns {Promise} - Promise that resolves when operation completes
   */
  async add(operation, options = {}) {
    const { name = 'Git operation', onSuccess, onError } = options;
    
    return new Promise((resolve, reject) => {
      const task = {
        operation,
        name,
        onSuccess,
        onError,
        resolve,
        reject,
        timestamp: Date.now(),
      };
      
      this.queue.push(task);
      console.log(`[GIT QUEUE] Added operation: ${name} (queue size: ${this.queue.length})`);
      
      this.process();
    });
  }

  /**
   * Process the queue
   */
  async process() {
    if (this.isProcessing || this.queue.length === 0) {
      return;
    }

    this.isProcessing = true;
    const task = this.queue.shift();

    try {
      console.log(`[GIT QUEUE] Processing: ${task.name}`);
      const startTime = Date.now();
      
      const result = await task.operation();
      
      const duration = Date.now() - startTime;
      console.log(`[GIT QUEUE] Completed: ${task.name} (${duration}ms)`);
      
      if (task.onSuccess) {
        task.onSuccess(result);
      }
      
      task.resolve(result);
    } catch (error) {
      console.error(`[GIT QUEUE] Failed: ${task.name}`, error.message);
      
      if (task.onError) {
        task.onError(error);
      }
      
      task.reject(error);
    } finally {
      this.isProcessing = false;
      
      // Process next operation
      if (this.queue.length > 0) {
        this.process();
      }
    }
  }

  /**
   * Get the current queue size
   * @returns {number} - Queue size
   */
  size() {
    return this.queue.length;
  }

  /**
   * Clear the queue
   */
  clear() {
    const count = this.queue.length;
    this.queue = [];
    console.log(`[GIT QUEUE] Cleared ${count} operations`);
  }

  /**
   * Get queue status
   * @returns {Object} - Queue status information
   */
  getStatus() {
    return {
      isProcessing: this.isProcessing,
      queueSize: this.queue.length,
      pendingOperations: this.queue.map(t => ({
        name: t.name,
        timestamp: t.timestamp,
        age: Date.now() - t.timestamp,
      })),
    };
  }
}

// Singleton instance
const gitQueue = new GitOperationQueue();

module.exports = gitQueue;
