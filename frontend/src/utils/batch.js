// Batch utility for grouping memory server updates

/**
 * BatchManager - Manages batching of operations
 */
class BatchManager {
  constructor(options = {}) {
    this.batchSize = options.batchSize || 10;
    this.batchTimeout = options.batchTimeout || 1000; // ms
    this.batch = [];
    this.timeoutId = null;
    this.processor = options.processor || ((batch) => batch);
    this.onBatchProcessed = options.onBatchProcessed || (() => {});
  }

  /**
   * Add an item to the batch
   * @param {*} item - The item to add
   */
  add(item) {
    this.batch.push(item);
    
    if (this.batch.length >= this.batchSize) {
      this.flush();
    } else {
      this.scheduleFlush();
    }
  }

  /**
   * Schedule a batch flush after timeout
   */
  scheduleFlush() {
    if (this.timeoutId) {
      clearTimeout(this.timeoutId);
    }
    
    this.timeoutId = setTimeout(() => {
      this.flush();
    }, this.batchTimeout);
  }

  /**
   * Flush the current batch
   */
  async flush() {
    if (this.timeoutId) {
      clearTimeout(this.timeoutId);
      this.timeoutId = null;
    }

    if (this.batch.length === 0) {
      return;
    }

    const batchToProcess = [...this.batch];
    this.batch = [];

    try {
      console.log(`[BATCH] Processing batch of ${batchToProcess.length} items`);
      const result = await this.processor(batchToProcess);
      this.onBatchProcessed(result);
      console.log(`[BATCH] Batch processed successfully`);
    } catch (error) {
      console.error(`[BATCH] Batch processing failed:`, error);
      throw error;
    }
  }

  /**
   * Get the current batch size
   * @returns {number} - Current batch size
   */
  size() {
    return this.batch.length;
  }

  /**
   * Clear the current batch without processing
   */
  clear() {
    if (this.timeoutId) {
      clearTimeout(this.timeoutId);
      this.timeoutId = null;
    }
    this.batch = [];
  }
}

/**
 * Create a batch manager for memory server updates
 * @param {Function} updateFunction - The function to call with the batch
 * @param {Object} options - Options for the batch manager
 * @returns {BatchManager} - The batch manager instance
 */
export function createMemoryServerBatchManager(updateFunction, options = {}) {
  const defaultOptions = {
    batchSize: 10,
    batchTimeout: 1000,
    processor: async (batch) => {
      return await updateFunction(batch);
    },
    onBatchProcessed: (result) => {
      console.log(`[MEMORY BATCH] Updated ${result.length || 0} items`);
    },
    ...options,
  };

  return new BatchManager(defaultOptions);
}

/**
 * Create a batched version of a function that processes items individually
 * @param {Function} individualProcessor - The function that processes individual items
 * @param {Object} options - Options for batching
 * @returns {Function} - The batched function
 */
export function createBatchedFunction(individualProcessor, options = {}) {
  const { batchSize = 10, batchTimeout = 1000 } = options;
  const batchManager = new BatchManager({
    batchSize,
    batchTimeout,
    processor: async (batch) => {
      return await Promise.all(batch.map(item => individualProcessor(item)));
    },
  });

  return async function(item) {
    return batchManager.add(item);
  };
}

/**
 * Group items by a key function
 * @param {Array} items - Items to group
 * @param {Function} keyFn - Function to extract the grouping key
 * @returns {Object} - Object with grouped items
 */
export function groupBy(items, keyFn) {
  return items.reduce((groups, item) => {
    const key = keyFn(item);
    if (!groups[key]) {
      groups[key] = [];
    }
    groups[key].push(item);
    return groups;
  }, {});
}

/**
 * Chunk an array into smaller arrays
 * @param {Array} array - Array to chunk
 * @param {number} size - Chunk size
 * @returns {Array<Array>} - Array of chunks
 */
export function chunk(array, size) {
  const chunks = [];
  for (let i = 0; i < array.length; i += size) {
    chunks.push(array.slice(i, i + size));
  }
  return chunks;
}

/**
 * Process items in batches with concurrency control
 * @param {Array} items - Items to process
 * @param {Function} processor - Function to process each item
 * @param {Object} options - Options
 * @param {number} options.batchSize - Number of items per batch
 * @param {number} options.concurrency - Number of concurrent batches
 * @returns {Promise<Array>} - Results in original order
 */
export async function processInBatches(items, processor, options = {}) {
  const { batchSize = 10, concurrency = 3 } = options;
  const chunks = chunk(items, batchSize);
  const results = [];
  
  // Process chunks with concurrency control
  for (let i = 0; i < chunks.length; i += concurrency) {
    const batch = chunks.slice(i, i + concurrency);
    const batchResults = await Promise.all(
      batch.map(chunk => Promise.all(chunk.map(processor)))
    );
    results.push(...batchResults.flat());
  }
  
  return results;
}
