/**
 * Embedding generation pipeline
 * Generates embeddings for text chunks using various embedding models
 */

class EmbeddingGenerator {
  constructor(options = {}) {
    this.model = options.model || 'openai';
    this.apiKey = options.apiKey || process.env.OPENAI_API_KEY;
    this.modelName = options.modelName || 'text-embedding-ada-002';
    this.batchSize = options.batchSize || 100;
    this.dimensions = options.dimensions || 1536;
    this.timeout = options.timeout || 30000;
  }

  /**
   * Generate embedding for a single text
   @param {string} text - Text to embed
   @returns {Promise<Array>} Embedding vector
   */
  async generateEmbedding(text) {
    if (!text || text.trim().length === 0) {
      throw new Error('Cannot generate embedding for empty text');
    }

    switch (this.model) {
      case 'openai':
        return this.generateOpenAIEmbedding(text);
      case 'anthropic':
        return this.generateAnthropicEmbedding(text);
      case 'huggingface':
        return this.generateHuggingFaceEmbedding(text);
      case 'local':
        return this.generateLocalEmbedding(text);
      default:
        throw new Error(`Unsupported embedding model: ${this.model}`);
    }
  }

  /**
   * Generate embeddings using OpenAI API
   @param {string} text - Text to embed
   @returns {Promise<Array>} Embedding vector
   */
  async generateOpenAIEmbedding(text) {
    const response = await fetch('https://api.openai.com/v1/embeddings', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({
        model: this.modelName,
        input: text,
      }),
      signal: AbortSignal.timeout(this.timeout),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(`OpenAI API error: ${error.error?.message || response.statusText}`);
    }

    const data = await response.json();
    return data.data[0].embedding;
  }

  /**
   * Generate embeddings using Anthropic API
   @param {string} text - Text to embed
   @returns {Promise<Array>} Embedding vector
   */
  async generateAnthropicEmbedding(text) {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': this.apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: this.modelName,
        max_tokens: 0,
        messages: [{ role: 'user', content: text }],
      }),
      signal: AbortSignal.timeout(this.timeout),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(`Anthropic API error: ${error.error?.message || response.statusText}`);
    }

    // Note: Anthropic doesn't have a dedicated embeddings endpoint
    // This is a placeholder - actual implementation would need to use a different approach
    throw new Error('Anthropic embeddings not directly supported - use a different model');
  }

  /**
   * Generate embeddings using Hugging Face API
   @param {string} text - Text to embed
   @returns {Promise<Array>} Embedding vector
   */
  async generateHuggingFaceEmbedding(text) {
    const response = await fetch(`https://api-inference.huggingface.co/models/${this.modelName}`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        inputs: text,
        options: {
          wait_for_model: true,
        },
      }),
      signal: AbortSignal.timeout(this.timeout),
    });

    if (!response.ok) {
      throw new Error(`Hugging Face API error: ${response.statusText}`);
    }

    const data = await response.json();
    
    // Handle different response formats from HF
    if (Array.isArray(data)) {
      return data[0];
    } else if (data.embeddings) {
      return data.embeddings;
    } else {
      return data;
    }
  }

  /**
   * Generate embeddings using a local model (placeholder)
   @param {string} text - Text to embed
   @returns {Promise<Array>} Embedding vector
   */
  async generateLocalEmbedding(text) {
    // Placeholder for local embedding generation
    // This would typically use a library like @xenova/transformers
    throw new Error('Local embeddings not implemented - requires additional dependencies');
  }

  /**
   * Generate embeddings for multiple texts in batch
   @param {Array<string>} texts - Array of texts to embed
   @returns {Promise<Array<Array>>} Array of embedding vectors
   */
  async generateBatchEmbeddings(texts) {
    const embeddings = [];
    
    for (let i = 0; i < texts.length; i += this.batchSize) {
      const batch = texts.slice(i, i + this.batchSize);
      const batchEmbeddings = await Promise.all(
        batch.map(text => this.generateEmbedding(text))
      );
      embeddings.push(...batchEmbeddings);
    }

    return embeddings;
  }

  /**
   * Generate embeddings for chunks with progress tracking
   @param {Array} chunks - Array of chunks with text
   @param {Function} onProgress - Progress callback
   @returns {Promise<Array>} Chunks with embeddings
   */
  async generateChunkEmbeddings(chunks, onProgress) {
    const results = [];
    const total = chunks.length;

    for (let i = 0; i < chunks.length; i++) {
      try {
        const embedding = await this.generateEmbedding(chunks[i].text);
        results.push({
          ...chunks[i],
          embedding,
          embeddingModel: this.model,
          embeddingDimensions: embedding.length,
        });

        if (onProgress) {
          onProgress({
            processed: i + 1,
            total,
            progress: ((i + 1) / total) * 100,
          });
        }
      } catch (error) {
        console.error(`Failed to generate embedding for chunk ${i}:`, error);
        results.push({
          ...chunks[i],
          embedding: null,
          error: error.message,
        });
      }
    }

    return results;
  }

  /**
   * Calculate similarity between two embeddings
   @param {Array} embedding1 - First embedding
   @param {Array} embedding2 - Second embedding
   @returns {number} Similarity score (cosine similarity)
   */
  static cosineSimilarity(embedding1, embedding2) {
    if (embedding1.length !== embedding2.length) {
      throw new Error('Embeddings must have the same dimensions');
    }

    let dotProduct = 0;
    let norm1 = 0;
    let norm2 = 0;

    for (let i = 0; i < embedding1.length; i++) {
      dotProduct += embedding1[i] * embedding2[i];
      norm1 += embedding1[i] * embedding1[i];
      norm2 += embedding2[i] * embedding2[i];
    }

    return dotProduct / (Math.sqrt(norm1) * Math.sqrt(norm2));
  }

  /**
   * Find most similar chunks to a query embedding
   @param {Array} queryEmbedding - Query embedding
   @param {Array} chunks - Chunks with embeddings
   @param {number} topK - Number of results to return
   @returns {Array} Most similar chunks with scores
   */
  static findSimilar(queryEmbedding, chunks, topK = 5) {
    const similarities = chunks
      .filter(chunk => chunk.embedding)
      .map(chunk => ({
        ...chunk,
        similarity: EmbeddingGenerator.cosineSimilarity(queryEmbedding, chunk.embedding),
      }))
      .sort((a, b) => b.similarity - a.similarity)
      .slice(0, topK);

    return similarities;
  }
}

/**
 * Create an embedding generator with custom options
 * @param {Object} options - Generator options
 * @returns {EmbeddingGenerator} Generator instance
 */
function createEmbeddingGenerator(options) {
  return new EmbeddingGenerator(options);
}

/**
 * Generate embeddings for a dataset
 * @param {Array} chunks - Chunks to embed
 * @param {Object} options - Embedding options
 * @param {Function} onProgress - Progress callback
 * @returns {Promise<Array>} Chunks with embeddings
 */
async function generateDatasetEmbeddings(chunks, options = {}, onProgress) {
  const generator = new EmbeddingGenerator(options);
  return generator.generateChunkEmbeddings(chunks, onProgress);
}

/**
 * Validate embedding dimensions
 * @param {Array} embedding - Embedding to validate
 * @param {number} expectedDimensions - Expected dimensions
 * @returns {boolean} Whether embedding is valid
 */
function validateEmbedding(embedding, expectedDimensions) {
  if (!Array.isArray(embedding)) {
    return false;
  }

  if (expectedDimensions && embedding.length !== expectedDimensions) {
    return false;
  }

  // Check for NaN or Infinity values
  for (const value of embedding) {
    if (typeof value !== 'number' || !isFinite(value)) {
      return false;
    }
  }

  return true;
}

/**
 * Normalize embedding vector
 * @param {Array} embedding - Embedding to normalize
 * @returns {Array} Normalized embedding
 */
function normalizeEmbedding(embedding) {
  let norm = 0;
  for (const value of embedding) {
    norm += value * value;
  }
  norm = Math.sqrt(norm);

  if (norm === 0) {
    return embedding;
  }

  return embedding.map(value => value / norm);
}

module.exports = {
  EmbeddingGenerator,
  createEmbeddingGenerator,
  generateDatasetEmbeddings,
  validateEmbedding,
  normalizeEmbedding,
};
