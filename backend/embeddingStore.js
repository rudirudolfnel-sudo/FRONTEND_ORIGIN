/**
 * ChromaDB integration for storing and querying embeddings
 * Provides vector database functionality for RAG systems
 */

const { ChromaClient } = require('chromadb');

class EmbeddingStore {
  constructor(options = {}) {
    this.client = new ChromaClient({
      path: options.path || 'http://localhost:8000',
    });
    this.collectionName = options.collectionName || 'documents';
    this.collection = null;
  }

  /**
   * Initialize the store and get or create collection
   @returns {Promise<void>}
   */
  async initialize() {
    try {
      // Try to get existing collection
      this.collection = await this.client.getCollection({
        name: this.collectionName,
      });
    } catch (error) {
      // Collection doesn't exist, create it
      this.collection = await this.client.createCollection({
        name: this.collectionName,
        metadata: { description: 'Document chunks for RAG' },
      });
    }
  }

  /**
   * Add embeddings to the collection
   @param {Array} embeddings - Array of embedding vectors
   @param {Array} documents - Array of document texts
   @param {Array} metadatas - Array of metadata objects
   @param {Array} ids - Array of unique IDs
   @returns {Promise<void>}
   */
  async addEmbeddings(embeddings, documents, metadatas, ids) {
    if (!this.collection) {
      await this.initialize();
    }

    await this.collection.add({
      embeddings,
      documents,
      metadatas,
      ids,
    });
  }

  /**
   * Add a single embedding
   @param {Array} embedding - Embedding vector
   @param {string} document - Document text
   @param {Object} metadata - Metadata object
   @param {string} id - Unique ID
   @returns {Promise<void>}
   */
  async addEmbedding(embedding, document, metadata, id) {
    await this.addEmbeddings([embedding], [document], [metadata], [id]);
  }

  /**
   * Query embeddings by similarity
   @param {Array} queryEmbedding - Query embedding vector
   @param {number} nResults - Number of results to return
   @param {Object} where - Metadata filter
   @returns {Promise<Object>} Query results
   */
  async queryEmbeddings(queryEmbedding, nResults = 5, where = {}) {
    if (!this.collection) {
      await this.initialize();
    }

    const results = await this.collection.query({
      queryEmbeddings: [queryEmbedding],
      nResults,
      where,
    });

    return results;
  }

  /**
   * Get embeddings by IDs
   @param {Array} ids - Array of IDs to retrieve
   @returns {Promise<Object>} Retrieved embeddings
   */
  async getEmbeddings(ids) {
    if (!this.collection) {
      await this.initialize();
    }

    return await this.collection.get({
      ids,
    });
  }

  /**
   * Delete embeddings by IDs
   @param {Array} ids - Array of IDs to delete
   @returns {Promise<void>}
   */
  async deleteEmbeddings(ids) {
    if (!this.collection) {
      await this.initialize();
    }

    await this.collection.delete({
      ids,
    });
  }

  /**
   * Update embeddings
   @param {Array} embeddings - Array of embedding vectors
   @param {Array} documents - Array of document texts
   @param {Array} metadatas - Array of metadata objects
   @param {Array} ids - Array of IDs to update
   @returns {Promise<void>}
   */
  async updateEmbeddings(embeddings, documents, metadatas, ids) {
    if (!this.collection) {
      await this.initialize();
    }

    await this.collection.update({
      embeddings,
      documents,
      metadatas,
      ids,
    });
  }

  /**
   * Get collection count
   @returns {Promise<number>} Number of embeddings in collection
   */
  async getCount() {
    if (!this.collection) {
      await this.initialize();
    }

    return await this.collection.count();
  }

  /**
   * Delete the entire collection
   @returns {Promise<void>}
   */
  async deleteCollection() {
    if (this.collection) {
      await this.client.deleteCollection({
        name: this.collectionName,
      });
      this.collection = null;
    }
  }

  /**
   * Reset and recreate the collection
   @returns {Promise<void>}
   */
  async reset() {
    await this.deleteCollection();
    await this.initialize();
  }
}

/**
 * Create an embedding store instance
 * @param {Object} options - Store options
 * @returns {EmbeddingStore} Store instance
 */
function createEmbeddingStore(options) {
  return new EmbeddingStore(options);
}

/**
 * Batch add chunks with embeddings to Chroma
 * @param {Array} chunks - Chunks with embeddings
 * @param {EmbeddingStore} store - Embedding store instance
 * @param {Function} onProgress - Progress callback
 * @returns {Promise<void>}
 */
async function batchAddChunks(chunks, store, onProgress) {
  const batchSize = 100;
  const total = chunks.length;

  for (let i = 0; i < chunks.length; i += batchSize) {
    const batch = chunks.slice(i, i + batchSize);
    
    const embeddings = batch.map(c => c.embedding);
    const documents = batch.map(c => c.text);
    const metadatas = batch.map(c => ({
      documentId: c.documentId,
      documentTitle: c.documentTitle,
      chunkIndex: c.index,
      charCount: c.charCount,
      ...c.documentMetadata,
    }));
    const ids = batch.map((c, idx) => `chunk_${i + idx}_${c.documentId || 'doc'}`);

    await store.addEmbeddings(embeddings, documents, metadatas, ids);

    if (onProgress) {
      onProgress({
        processed: Math.min(i + batchSize, total),
        total,
        progress: ((Math.min(i + batchSize, total)) / total) * 100,
      });
    }
  }
}

/**
 * Perform RAG query
 * @param {string} query - Query text
 * @param {Array} queryEmbedding - Query embedding
 * @param {EmbeddingStore} store - Embedding store instance
 * @param {number} topK - Number of results
 * @returns {Promise<Array>} Relevant chunks
 */
async function ragQuery(query, queryEmbedding, store, topK = 5) {
  const results = await store.queryEmbeddings(queryEmbedding, topK);
  
  return results.documents[0].map((doc, idx) => ({
    text: doc,
    metadata: results.metadatas[0][idx],
    distance: results.distances[0][idx],
    id: results.ids[0][idx],
  }));
}

/**
 * Hybrid search combining vector and keyword search
 * @param {string} query - Query text
 * @param {Array} queryEmbedding - Query embedding
 * @param {EmbeddingStore} store - Embedding store instance
 * @param {Array} keywordResults - Keyword search results
 * @param {number} topK - Number of results
 * @returns {Promise<Array>} Combined results
 */
async function hybridSearch(query, queryEmbedding, store, keywordResults, topK = 5) {
  const vectorResults = await store.queryEmbeddings(queryEmbedding, topK * 2);
  
  // Combine and deduplicate results
  const combined = new Map();
  
  vectorResults.ids[0].forEach((id, idx) => {
    combined.set(id, {
      text: vectorResults.documents[0][idx],
      metadata: vectorResults.metadatas[0][idx],
      distance: vectorResults.distances[0][idx],
      source: 'vector',
    });
  });

  keywordResults.forEach(result => {
    const id = result.id;
    if (combined.has(id)) {
      combined.get(id).source = 'hybrid';
    } else {
      combined.set(id, {
        ...result,
        source: 'keyword',
      });
    }
  });

  // Sort by combined score (vector distance + keyword relevance)
  return Array.from(combined.values())
    .sort((a, b) => {
      if (a.source === 'hybrid' && b.source !== 'hybrid') return -1;
      if (b.source === 'hybrid' && a.source !== 'hybrid') return 1;
      return (a.distance || 1) - (b.distance || 1);
    })
    .slice(0, topK);
}

module.exports = {
  EmbeddingStore,
  createEmbeddingStore,
  batchAddChunks,
  ragQuery,
  hybridSearch,
};
