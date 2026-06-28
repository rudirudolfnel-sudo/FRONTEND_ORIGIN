// Encryption utility for API keys and sensitive data

const crypto = require('crypto');

/**
 * Encryption utility for sensitive data like API keys
 */
class Encryption {
  constructor(options = {}) {
    this.algorithm = options.algorithm || 'aes-256-gcm';
    this.keyLength = options.keyLength || 32;
    this.ivLength = options.ivLength || 16;
    this.saltLength = options.saltLength || 64;
    this.tagLength = options.tagLength || 16;
    this.iterations = options.iterations || 100000;
    
    // Get or generate encryption key
    this.key = options.key || this.generateKey();
  }

  /**
   * Generate a random encryption key
   * @returns {Buffer} - The encryption key
   */
  generateKey() {
    return crypto.randomBytes(this.keyLength);
  }

  /**
   * Derive a key from a password using PBKDF2
   * @param {string} password - The password
   * @param {Buffer} salt - The salt
   * @returns {Buffer} - The derived key
   */
  deriveKey(password, salt) {
    return crypto.pbkdf2Sync(
      password,
      salt,
      this.iterations,
      this.keyLength,
      'sha256'
    );
  }

  /**
   * Encrypt data
   * @param {string} data - The data to encrypt
   * @param {Buffer} key - Optional custom key
   * @returns {Object} - Encrypted data with IV, salt, and auth tag
   */
  encrypt(data, key = this.key) {
    const iv = crypto.randomBytes(this.ivLength);
    const salt = crypto.randomBytes(this.saltLength);
    
    // Derive key from salt if using password-based encryption
    const derivedKey = key.length === this.keyLength ? key : this.deriveKey(key, salt);
    
    const cipher = crypto.createCipheriv(this.algorithm, derivedKey, iv);
    
    let encrypted = cipher.update(data, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    
    const authTag = cipher.getAuthTag();
    
    return {
      encrypted,
      iv: iv.toString('hex'),
      salt: salt.toString('hex'),
      authTag: authTag.toString('hex'),
    };
  }

  /**
   * Decrypt data
   * @param {Object} encryptedData - The encrypted data object
   * @param {Buffer} key - Optional custom key
   * @returns {string} - The decrypted data
   */
  decrypt(encryptedData, key = this.key) {
    const { encrypted, iv, salt, authTag } = encryptedData;
    
    const ivBuffer = Buffer.from(iv, 'hex');
    const saltBuffer = Buffer.from(salt, 'hex');
    const authTagBuffer = Buffer.from(authTag, 'hex');
    
    // Derive key from salt if using password-based encryption
    const derivedKey = key.length === this.keyLength ? key : this.deriveKey(key, saltBuffer);
    
    const decipher = crypto.createDecipheriv(this.algorithm, derivedKey, ivBuffer);
    decipher.setAuthTag(authTagBuffer);
    
    let decrypted = decipher.update(encrypted, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    
    return decrypted;
  }

  /**
   * Encrypt an API key
   * @param {string} apiKey - The API key to encrypt
   * @returns {string} - Encrypted API key as JSON string
   */
  encryptApiKey(apiKey) {
    const encrypted = this.encrypt(apiKey);
    return JSON.stringify(encrypted);
  }

  /**
   * Decrypt an API key
   * @param {string} encryptedApiKey - The encrypted API key as JSON string
   * @returns {string} - The decrypted API key
   */
  decryptApiKey(encryptedApiKey) {
    const encryptedData = JSON.parse(encryptedApiKey);
    return this.decrypt(encryptedData);
  }

  /**
   * Hash a value (for verification, not encryption)
   * @param {string} value - The value to hash
   * @returns {string} - The hashed value
   */
  hash(value) {
    return crypto.createHash('sha256').update(value).digest('hex');
  }

  /**
   * Verify a hash
   * @param {string} value - The value to verify
   * @param {string} hash - The hash to compare against
   * @returns {boolean} - Whether the hash matches
   */
  verifyHash(value, hash) {
   return this.hash(value) === hash;
  }
}

// Singleton instance with environment-based key
const getEncryptionKey = () => {
  const envKey = process.env.ENCRYPTION_KEY;
  if (envKey) {
    // Use environment key if available
    return Buffer.from(envKey, 'hex').slice(0, 32);
  }
  // Generate a random key (in production, this should be persisted)
  return crypto.randomBytes(32);
};

const encryption = new Encryption({
  key: getEncryptionKey(),
});

/**
 * Middleware to encrypt sensitive fields before storage
 * @param {Array} sensitiveFields - Array of field names to encrypt
 * @returns {Function} - Express middleware
 */
function encryptFieldsMiddleware(sensitiveFields = ['apiKey', 'secret', 'token']) {
  return (req, res, next) => {
    try {
      if (req.body) {
        sensitiveFields.forEach(field => {
          if (req.body[field]) {
            console.log(`[ENCRYPTION] Encrypting field: ${field}`);
            req.body[field] = encryption.encryptApiKey(req.body[field]);
          }
        });
      }
      next();
    } catch (error) {
      console.error('[ENCRYPTION] Error encrypting fields:', error);
      next(error);
    }
  };
}

/**
 * Middleware to decrypt sensitive fields before sending response
 * @param {Array} sensitiveFields - Array of field names to decrypt
 * @returns {Function} - Express middleware
 */
function decryptFieldsMiddleware(sensitiveFields = ['apiKey', 'secret', 'token']) {
  return (req, res, next) => {
    const originalJson = res.json.bind(res);
    
    res.json = function(data) {
      try {
        if (data && typeof data === 'object') {
          sensitiveFields.forEach(field => {
            if (data[field]) {
              console.log(`[ENCRYPTION] Decrypting field: ${field}`);
              data[field] = encryption.decryptApiKey(data[field]);
            }
          });
        }
      } catch (error) {
        console.error('[ENCRYPTION] Error decrypting fields:', error);
      }
      return originalJson(data);
    };
    
    next();
  };
}

module.exports = {
  Encryption,
  encryption,
  encryptFieldsMiddleware,
  decryptFieldsMiddleware,
  getEncryptionKey,
};
