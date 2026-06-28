/**
 * SQLite storage for chunks
 * Stores text chunks and their metadata in SQLite database
 */

const initSqlJs = require('sql.js');

class ChunkStorage {
  constructor(options = {}) {
    this.dbPath = options.dbPath || './chunks.db';
    this.db = null;
    this.SQL = null;
  }

  /**
   * Initialize the database
   @returns {Promise<void>}
   */
  async initialize() {
    this.SQL = await initSqlJs();
    
    try {
      const fs = require('fs');
      const fileBuffer = fs.readFileSync(this.dbPath);
      this.db = new this.SQL.Database(fileBuffer);
    } catch (error) {
      // File doesn't exist, create new database
      this.db = new this.SQL.Database();
      await this.createTables();
    }
  }

  /**
   * Create database tables
   @returns {Promise<void>}
   */
  async createTables() {
    const createChunksTable = `
      CREATE TABLE IF NOT EXISTS chunks (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        text TEXT NOT NULL,
        document_id TEXT,
        document_title TEXT,
        chunk_index INTEGER,
        start_index INTEGER,
        end_index INTEGER,
        char_count INTEGER,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `;

    const createEmbeddingsTable = `
      CREATE TABLE IF NOT EXISTS embeddings (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        chunk_id INTEGER,
        embedding BLOB,
        model TEXT,
        dimensions INTEGER,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (chunk_id) REFERENCES chunks(id) ON DELETE CASCADE
      )
    `;

    const createMetadataTable = `
      CREATE TABLE IF NOT EXISTS chunk_metadata (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        chunk_id INTEGER,
        key TEXT,
        value TEXT,
        FOREIGN KEY (chunk_id) REFERENCES chunks(id) ON DELETE CASCADE
      )
    `;

    const createIndexes = [
      'CREATE INDEX IF NOT EXISTS idx_chunks_document_id ON chunks(document_id)',
      'CREATE INDEX IF NOT EXISTS idx_embeddings_chunk_id ON embeddings(chunk_id)',
      'CREATE INDEX IF NOT EXISTS idx_metadata_chunk_id ON chunk_metadata(chunk_id)',
    ];

    this.db.run(createChunksTable);
    this.db.run(createEmbeddingsTable);
    this.db.run(createMetadataTable);
    
    createIndexes.forEach(index => this.db.run(index));
  }

  /**
   * Save database to file
   @returns {Promise<void>}
   */
  async save() {
    const fs = require('fs');
    const data = this.db.export();
    const buffer = Buffer.from(data);
    fs.writeFileSync(this.dbPath, buffer);
  }

  /**
   * Close the database
   @returns {Promise<void>}
   */
  async close() {
    if (this.db) {
      await this.save();
      this.db.close();
      this.db = null;
    }
  }

  /**
   * Insert a chunk into the database
   @param {Object} chunk - Chunk object
   @returns {number} Inserted chunk ID
   */
  insertChunk(chunk) {
    const stmt = this.db.prepare(`
      INSERT INTO chunks (text, document_id, document_title, chunk_index, start_index, end_index, char_count)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    stmt.run(
      chunk.text,
      chunk.documentId || null,
      chunk.documentTitle || null,
      chunk.index || 0,
      chunk.startIndex || 0,
      chunk.endIndex || 0,
      chunk.charCount || chunk.text.length
    );

    stmt.free();
    return this.db.exec('SELECT last_insert_rowid() as id')[0].values[0][0];
  }

  /**
   * Insert multiple chunks in batch
   @param {Array} chunks - Array of chunk objects
   @returns {Array} Array of inserted chunk IDs
   */
  insertChunksBatch(chunks) {
    const stmt = this.db.prepare(`
      INSERT INTO chunks (text, document_id, document_title, chunk_index, start_index, end_index, char_count)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    const ids = [];
    this.db.exec('BEGIN TRANSACTION');

    chunks.forEach(chunk => {
      stmt.run(
        chunk.text,
        chunk.documentId || null,
        chunk.documentTitle || null,
        chunk.index || 0,
        chunk.startIndex || 0,
        chunk.endIndex || 0,
        chunk.charCount || chunk.text.length
      );
      ids.push(this.db.exec('SELECT last_insert_rowid() as id')[0].values[0][0]);
    });

    this.db.exec('COMMIT');
    stmt.free();
    return ids;
  }

  /**
   * Insert embedding for a chunk
   @param {number} chunkId - Chunk ID
   @param {Array} embedding - Embedding vector
   @param {string} model - Model name
   @returns {number} Inserted embedding ID
   */
  insertEmbedding(chunkId, embedding, model) {
    const embeddingBuffer = new Float32Array(embedding);
    const stmt = this.db.prepare(`
      INSERT INTO embeddings (chunk_id, embedding, model, dimensions)
      VALUES (?, ?, ?, ?)
    `);

    stmt.run(chunkId, embeddingBuffer, model, embedding.length);
    stmt.free();
    
    return this.db.exec('SELECT last_insert_rowid() as id')[0].values[0][0];
  }

  /**
   * Insert metadata for a chunk
   @param {number} chunkId - Chunk ID
   @param {string} key - Metadata key
   @param {string} value - Metadata value
   @returns {number} Inserted metadata ID
   */
  insertMetadata(chunkId, key, value) {
    const stmt = this.db.prepare(`
      INSERT INTO chunk_metadata (chunk_id, key, value)
      VALUES (?, ?, ?)
    `);

    stmt.run(chunkId, key, value);
    stmt.free();
    
    return this.db.exec('SELECT last_insert_rowid() as id')[0].values[0][0];
  }

  /**
   * Get a chunk by ID
   @param {number} chunkId - Chunk ID
   @returns {Object|null} Chunk object
   */
  getChunk(chunkId) {
    const stmt = this.db.prepare('SELECT * FROM chunks WHERE id = ?');
    const result = stmt.getAsObject(chunkId);
    stmt.free();
    return result || null;
  }

  /**
   * Get chunks by document ID
   @param {string} documentId - Document ID
   @returns {Array} Array of chunks
   */
  getChunksByDocument(documentId) {
    const stmt = this.db.prepare('SELECT * FROM chunks WHERE document_id = ? ORDER BY chunk_index');
    const results = stmt.getAsObject(documentId);
    stmt.free();
    return results;
  }

  /**
   * Get embedding for a chunk
   @param {number} chunkId - Chunk ID
   @returns {Array|null} Embedding vector
   */
  getEmbedding(chunkId) {
    const stmt = this.db.prepare('SELECT embedding FROM embeddings WHERE chunk_id = ?');
    const result = stmt.getAsObject(chunkId);
    stmt.free();
    
    if (result && result.embedding) {
      return Array.from(result.embedding);
    }
    return null;
  }

  /**
   * Get metadata for a chunk
   @param {number} chunkId - Chunk ID
   @returns {Object} Metadata object
   */
  getMetadata(chunkId) {
    const stmt = this.db.prepare('SELECT key, value FROM chunk_metadata WHERE chunk_id = ?');
    const results = stmt.getAsObject(chunkId);
    stmt.free();
    
    const metadata = {};
    results.forEach(row => {
      metadata[row.key] = row.value;
    });
    return metadata;
  }

  /**
   * Get chunk with embedding and metadata
   @param {number} chunkId - Chunk ID
   @returns {Object|null} Complete chunk object
   */
  getChunkWithEmbedding(chunkId) {
    const chunk = this.getChunk(chunkId);
    if (!chunk) return null;

    const embedding = this.getEmbedding(chunkId);
    const metadata = this.getMetadata(chunkId);

    return {
      ...chunk,
      embedding,
      metadata,
    };
  }

  /**
   * Search chunks by text
   @param {string} query - Search query
   @param {number} limit - Result limit
   @returns {Array} Matching chunks
   */
  searchChunks(query, limit = 10) {
    const stmt = this.db.prepare(`
      SELECT * FROM chunks 
      WHERE text LIKE ? 
      ORDER BY char_count DESC 
      LIMIT ?
    `);
    const results = stmt.getAsObject(`%${query}%`, limit);
    stmt.free();
    return results;
  }

  /**
   * Delete a chunk
   @param {number} chunkId - Chunk ID
   @returns {boolean} Success status
   */
  deleteChunk(chunkId) {
    const stmt = this.db.prepare('DELETE FROM chunks WHERE id = ?');
    stmt.run(chunkId);
    stmt.free();
    return true;
  }

  /**
   * Delete all chunks for a document
   @param {string} documentId - Document ID
   @returns {boolean} Success status
   */
  deleteChunksByDocument(documentId) {
    const stmt = this.db.prepare('DELETE FROM chunks WHERE document_id = ?');
    stmt.run(documentId);
    stmt.free();
    return true;
  }

  /**
   * Get chunk statistics
   @returns {Object} Statistics object
   */
  getStats() {
    const totalChunks = this.db.exec('SELECT COUNT(*) as count FROM chunks')[0].values[0][0];
    const totalEmbeddings = this.db.exec('SELECT COUNT(*) as count FROM embeddings')[0].values[0][0];
    const avgChunkSize = this.db.exec('SELECT AVG(char_count) as avg FROM chunks')[0].values[0][0];
    
    return {
      totalChunks,
      totalEmbeddings,
      avgChunkSize: Math.round(avgChunkSize),
    };
  }
}

/**
 * Create a chunk storage instance
 * @param {Object} options - Storage options
 * @returns {ChunkStorage} Storage instance
 */
function createChunkStorage(options) {
  return new ChunkStorage(options);
}

module.exports = {
  ChunkStorage,
  createChunkStorage,
};
