// Cache utility for git blame results and other expensive operations

/**
 * Simple in-memory cache with TTL support
 */
class Cache {
  constructor(options = {}) {
    this.cache = new Map();
    this.defaultTTL = options.defaultTTL || 60000; // 1 minute default
    this.maxSize = options.maxSize || 100;
  }

  /**
   * Set a value in the cache
   * @param {string} key - The cache key
   * @param {*} value - The value to cache
   * @param {number} ttl - Time to live in milliseconds
   */
  set(key, value, ttl = this.defaultTTL) {
    // Remove oldest entries if cache is full
    if (this.cache.size >= this.maxSize) {
      const firstKey = this.cache.keys().next().value;
      this.cache.delete(firstKey);
    }

    this.cache.set(key, {
      value,
      expiresAt: Date.now() + ttl,
    });
  }

  /**
   * Get a value from the cache
   * @param {string} key - The cache key
   * @returns {*} - The cached value or undefined if not found/expired
   */
  get(key) {
    const entry = this.cache.get(key);
    
    if (!entry) {
      return undefined;
    }

    if (Date.now() > entry.expiresAt) {
      this.cache.delete(key);
      return undefined;
    }

    return entry.value;
  }

  /**
   * Check if a key exists in the cache
   * @param {string} key - The cache key
   * @returns {boolean} - Whether the key exists and is not expired
   */
  has(key) {
    return this.get(key) !== undefined;
  }

  /**
   * Delete a key from the cache
   * @param {string} key - The cache key
   */
  delete(key) {
    this.cache.delete(key);
  }

  /**
   * Clear the entire cache
   */
  clear() {
    this.cache.clear();
  }

  /**
   * Get the current cache size
   * @returns {number} - Number of entries in the cache
   */
  size() {
    return this.cache.size;
  }

  /**
   * Clean up expired entries
   */
  cleanup() {
    const now = Date.now();
    for (const [key, entry] of this.cache.entries()) {
      if (now > entry.expiresAt) {
        this.cache.delete(key);
      }
    }
  }

  /**
   * Get cache statistics
   * @returns {Object} - Cache statistics
   */
  getStats() {
    return {
      size: this.cache.size,
      maxSize: this.maxSize,
      keys: Array.from(this.cache.keys()),
    };
  }
}

/**
 * Git blame cache with file content hashing
 */
class GitBlameCache {
  constructor(options = {}) {
    this.cache = new Cache({
      defaultTTL: options.defaultTTL || 300000, // 5 minutes
      maxSize: options.maxSize || 50,
    });
    this.fileContentCache = new Cache({
      defaultTTL: options.defaultTTL || 60000, // 1 minute
      maxSize: options.maxSize || 50,
    });
  }

  /**
   * Generate a cache key for git blame
   * @param {string} filePath - The file path
   * @param {string} workspacePath - The workspace path
   * @returns {string} - The cache key
   */
  generateKey(filePath, workspacePath) {
    return `${workspacePath}:${filePath}`;
  }

  /**
   * Get cached blame data
   * @param {string} filePath - The file path
   * @param {string} workspacePath - The workspace path
   * @returns {*} - The cached blame data or undefined
   */
  get(filePath, workspacePath) {
    const key = this.generateKey(filePath, workspacePath);
    return this.cache.get(key);
  }

  /**
   * Set cached blame data
   * @param {string} filePath - The file path
   * @param {string} workspacePath - The workspace path
   * @param {*} data - The blame data to cache
   * @param {number} ttl - Time to live in milliseconds
   */
  set(filePath, workspacePath, data, ttl) {
    const key = this.generateKey(filePath, workspacePath);
    this.cache.set(key, data, ttl);
  }

  /**
   * Invalidate cache for a specific file
   * @param {string} filePath - The file path
   * @param {string} workspacePath - The workspace path
   */
  invalidate(filePath, workspacePath) {
    const key = this.generateKey(filePath, workspacePath);
    this.cache.delete(key);
    this.fileContentCache.delete(key);
  }

  /**
   * Invalidate all cache entries for a workspace
   * @param {string} workspacePath - The workspace path
   */
  invalidateWorkspace(workspacePath) {
    const stats = this.cache.getStats();
    stats.keys.forEach(key => {
      if (key.startsWith(workspacePath + ':')) {
        this.cache.delete(key);
        this.fileContentCache.delete(key);
      }
    });
  }

  /**
   * Check if file content has changed (to invalidate cache)
   * @param {string} filePath - The file path
   * @param {string} workspacePath - The workspace path
   * @param {string} currentContent - Current file content
   * @returns {boolean} - Whether the file has changed
   */
  hasFileChanged(filePath, workspacePath, currentContent) {
    const key = this.generateKey(filePath, workspacePath);
    const cachedContent = this.fileContentCache.get(key);
    
    if (!cachedContent) {
      // First time seeing this file
      this.fileContentCache.set(key, currentContent);
      return false;
    }

    if (cachedContent !== currentContent) {
      // File content changed, invalidate cache
      this.invalidate(filePath, workspacePath);
      this.fileContentCache.set(key, currentContent);
      return true;
    }

    return false;
  }

  /**
   * Get cache statistics
   * @returns {Object} - Cache statistics
   */
  getStats() {
    return {
      blameCache: this.cache.getStats(),
      contentCache: this.fileContentCache.getStats(),
    };
  }
}

// Singleton instances
const gitBlameCache = new GitBlameCache();
const generalCache = new Cache();

/**
 * Memoize a function with caching
 * @param {Function} fn - The function to memoize
 * @param {Function} keyFn - Function to generate cache key from arguments
 * @param {Object} options - Cache options
 * @returns {Function} - The memoized function
 */
export function memoize(fn, keyFn, options = {}) {
  const cache = new Cache(options);
  
  return function(...args) {
    const key = keyFn ? keyFn(...args) : JSON.stringify(args);
    
    if (cache.has(key)) {
      return cache.get(key);
    }

    const result = fn.apply(this, args);
    cache.set(key, result);
    return result;
  };
}

/**
 * Create a cached version of an async function
 * @param {Function} fn - The async function to cache
 * @param {Function} keyFn - Function to generate cache key from arguments
 * @param {Object} options - Cache options
 * @returns {Function} - The cached async function
 */
export function memoizeAsync(fn, keyFn, options = {}) {
  const cache = new Cache(options);
  const pendingPromises = new Map();
  
  return async function(...args) {
    const key = keyFn ? keyFn(...args) : JSON.stringify(args);
    
    if (cache.has(key)) {
      return cache.get(key);
    }

    if (pendingPromises.has(key)) {
      return pendingPromises.get(key);
    }

    const promise = fn.apply(this, args).then(result => {
      cache.set(key, result);
      pendingPromises.delete(key);
      return result;
    }).catch(error => {
      pendingPromises.delete(key);
      throw error;
    });

    pendingPromises.set(key, promise);
    return promise;
  };
}

export { Cache, GitBlameCache, gitBlameCache, generalCache };
