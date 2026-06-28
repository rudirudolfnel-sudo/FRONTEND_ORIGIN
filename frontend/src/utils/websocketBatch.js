// WebSocket event batching utility

import { BatchManager } from './batch';

/**
 * WebSocketEventBatcher - Batches WebSocket events before sending
 */
class WebSocketEventBatcher {
  constructor(socket, options = {}) {
    this.socket = socket;
    this.batchSize = options.batchSize || 20;
    this.batchTimeout = options.batchTimeout || 500;
    this.eventTypes = options.eventTypes || [];
    this.batchManagers = {};
    
    // Create a batch manager for each event type
    this.eventTypes.forEach(eventType => {
      this.batchManagers[eventType] = new BatchManager({
        batchSize: this.batchSize,
        batchTimeout: this.batchTimeout,
        processor: async (batch) => {
          return await this.sendBatch(eventType, batch);
        },
        onBatchProcessed: (result) => {
          console.log(`[WS BATCH] Sent ${batch.length} ${eventType} events`);
        },
      });
    });
  }

  /**
   * Add an event to the appropriate batch
   * @param {string} eventType - The type of event
   * @param {*} data - The event data
   */
  addEvent(eventType, data) {
    if (!this.batchManagers[eventType]) {
      // If no batch manager for this type, send immediately
      return this.socket.emit(eventType, data);
    }
    
    return this.batchManagers[eventType].add(data);
  }

  /**
   * Send a batch of events
   * @param {string} eventType - The event type
   * @param {Array} batch - The batch of events
   * @returns {Promise} - Promise that resolves when sent
   */
  async sendBatch(eventType, batch) {
    return new Promise((resolve, reject) => {
      try {
        this.socket.emit(eventType, batch);
        resolve(batch);
      } catch (error) {
        reject(error);
      }
    });
  }

  /**
   * Flush all pending batches
   */
  async flushAll() {
    const promises = Object.values(this.batchManagers).map(manager => manager.flush());
    await Promise.all(promises);
  }

  /**
   * Get the status of all batch managers
   * @returns {Object} - Status information
   */
  getStatus() {
    const status = {};
    Object.entries(this.batchManagers).forEach(([eventType, manager]) => {
      status[eventType] = {
        batchSize: manager.size(),
        isPending: manager.timeoutId !== null,
      };
    });
    return status;
  }
}

/**
 * Create a WebSocket event batcher
 * @param {Object} socket - The socket.io socket instance
 * @param {Array} eventTypes - Event types to batch
 * @param {Object} options - Options for batching
 * @returns {WebSocketEventBatcher} - The batcher instance
 */
export function createWebSocketEventBatcher(socket, eventTypes, options = {}) {
  return new WebSocketEventBatcher(socket, {
    eventTypes,
    ...options,
  });
}

/**
 * Create a batched socket emit function
 * @param {Object} socket - The socket.io socket instance
 * @param {string} eventType - The event type
 * @param {Object} options - Options for batching
 * @returns {Function} - The batched emit function
 */
export function createBatchedEmit(socket, eventType, options = {}) {
  const { batchSize = 20, batchTimeout = 500 } = options;
  const batchManager = new BatchManager({
    batchSize,
    batchTimeout,
    processor: async (batch) => {
      return new Promise((resolve, reject) => {
        try {
          socket.emit(eventType, batch);
          resolve(batch);
        } catch (error) {
          reject(error);
        }
      });
    },
  });

  return function(data) {
    return batchManager.add(data);
  };
}

/**
 * Create a React hook for WebSocket event batching
 * @param {Object} socket - The socket.io socket instance
 * @param {Array} eventTypes - Event types to batch
 * @param {Object} options - Options for batching
 * @returns {Object} - Batching utilities
 */
export function useWebSocketBatching(socket, eventTypes, options = {}) {
  const batcher = React.useMemo(() => {
    if (!socket) return null;
    return createWebSocketEventBatcher(socket, eventTypes, options);
  }, [socket, eventTypes]);

  const batchedEmit = React.useCallback((eventType, data) => {
    if (batcher) {
      return batcher.addEvent(eventType, data);
    }
    return socket?.emit(eventType, data);
  }, [batcher, socket]);

  const flushAll = React.useCallback(async () => {
    if (batcher) {
      await batcher.flushAll();
    }
  }, [batcher]);

  const getStatus = React.useCallback(() => {
    if (batcher) {
      return batcher.getStatus();
    }
    return {};
  }, [batcher]);

  return {
    batchedEmit,
    flushAll,
    getStatus,
  };
}
