/**
 * Chunking utility for datasets
 * Splits text into manageable chunks with overlap for RAG systems
 */

class TextChunker {
  constructor(options = {}) {
    this.chunkSize = options.chunkSize || 1000;
    this.chunkOverlap = options.chunkOverlap || 200;
    this.separator = options.separator || '\n\n';
    this.keepSeparator = options.keepSeparator || false;
  }

  /**
   * Split text into chunks
  @param {string} text - Text to chunk
   @returns {Array} Array of chunks with metadata
   */
  chunk(text) {
    if (!text || text.length === 0) {
      return [];
    }

    const chunks = [];
    let currentIndex = 0;

    while (currentIndex < text.length) {
      const endIndex = Math.min(currentIndex + this.chunkSize, text.length);
      let chunk = text.slice(currentIndex, endIndex);

      // Try to split at separator for better semantic chunks
      if (this.separator && chunk.includes(this.separator)) {
        const lastSeparatorIndex = chunk.lastIndexOf(this.separator);
        if (lastSeparatorIndex > this.chunkSize * 0.5) {
          chunk = chunk.slice(0, lastSeparatorIndex + (this.keepSeparator ? this.separator.length : 0));
        }
      }

      chunks.push({
        text: chunk,
        index: chunks.length,
        startIndex: currentIndex,
        endIndex: currentIndex + chunk.length,
        charCount: chunk.length,
      });

      // Move to next chunk with overlap
      currentIndex += chunk.length - this.chunkOverlap;

      // Prevent infinite loop if chunk is too small
      if (chunk.length <= this.chunkOverlap) {
        currentIndex = endIndex;
      }
    }

    return chunks;
  }

  /**
   * Chunk text by paragraphs
   @param {string} text - Text to chunk
   @param {number} maxParagraphs - Maximum paragraphs per chunk
   @returns {Array} Array of chunks
   */
  chunkByParagraphs(text, maxParagraphs = 5) {
    const paragraphs = text.split(/\n\s*\n/);
    const chunks = [];

    for (let i = 0; i < paragraphs.length; i += maxParagraphs) {
      const chunkParagraphs = paragraphs.slice(i, i + maxParagraphs);
      const chunkText = chunkParagraphs.join('\n\n');
      
      chunks.push({
        text: chunkText,
        index: chunks.length,
        paragraphCount: chunkParagraphs.length,
        charCount: chunkText.length,
      });
    }

    return chunks;
  }

  /**
   * Chunk text by sentences
   @param {string} text - Text to chunk
   @param {number} maxSentences - Maximum sentences per chunk
   @returns {Array} Array of chunks
   */
  chunkBySentences(text, maxSentences = 10) {
    const sentences = text.match(/[^.!?]+[.!?]+/g) || [text];
    const chunks = [];

    for (let i = 0; i < sentences.length; i += maxSentences) {
      const chunkSentences = sentences.slice(i, i + maxSentences);
      const chunkText = chunkSentences.join(' ');
      
      chunks.push({
        text: chunkText,
        index: chunks.length,
        sentenceCount: chunkSentences.length,
        charCount: chunkText.length,
      });
    }

    return chunks;
  }

  /**
   * Chunk code by functions/classes
   @param {string} code - Code to chunk
   @param {string} language - Programming language
   @returns {Array} Array of chunks
   */
  chunkCode(code, language = 'javascript') {
    const chunks = [];
    const patterns = {
      javascript: /(?:function|class|const|let|var)\s+\w+/g,
      python: /(?:def|class)\s+\w+/g,
      typescript: /(?:function|class|interface|const|let|var)\s+\w+/g,
    };

    const pattern = patterns[language] || patterns.javascript;
    const matches = [...code.matchAll(pattern)];

    if (matches.length === 0) {
      return [{ text: code, index: 0, charCount: code.length }];
    }

    for (let i = 0; i < matches.length; i++) {
      const startIndex = matches[i].index;
      const endIndex = i < matches.length - 1 ? matches[i + 1].index : code.length;
      const chunk = code.slice(startIndex, endIndex).trim();

      if (chunk.length > 0) {
        chunks.push({
          text: chunk,
          index: chunks.length,
          type: matches[i][0].split(' ')[0],
          charCount: chunk.length,
        });
      }
    }

    return chunks;
  }
}

/**
 * Create a chunker with custom options
 * @param {Object} options - Chunker options
 * @returns {TextChunker} Chunker instance
 */
function createChunker(options) {
  return new TextChunker(options);
}

/**
 * Chunk a dataset of documents
 * @param {Array} documents - Array of documents with text content
 * @param {Object} options - Chunking options
 * @returns {Array} Array of flattened chunks with document metadata
 */
function chunkDataset(documents, options = {}) {
  const chunker = new TextChunker(options);
  const allChunks = [];

  documents.forEach((doc, docIndex) => {
    const chunks = chunker.chunk(doc.text || doc.content || '');
    
    chunks.forEach((chunk) => {
      allChunks.push({
        ...chunk,
        documentId: doc.id || docIndex,
        documentTitle: doc.title || doc.name,
        documentMetadata: doc.metadata || {},
      });
    });
  });

  return allChunks;
}

/**
 * Merge small chunks to optimize for embedding
 * @param {Array} chunks - Array of chunks
 * @param {number} minSize - Minimum chunk size
 * @returns {Array} Merged chunks
 */
function mergeSmallChunks(chunks, minSize = 200) {
  const merged = [];
  let currentChunk = null;

  for (const chunk of chunks) {
    if (!currentChunk) {
      currentChunk = { ...chunk };
      continue;
    }

    if (currentChunk.charCount < minSize) {
      currentChunk.text += '\n\n' + chunk.text;
      currentChunk.charCount += chunk.charCount;
      currentChunk.endIndex = chunk.endIndex;
    } else {
      merged.push(currentChunk);
      currentChunk = { ...chunk };
    }
  }

  if (currentChunk) {
    merged.push(currentChunk);
  }

  return merged;
}

/**
 * Calculate chunk statistics
 * @param {Array} chunks - Array of chunks
 * @returns {Object} Statistics object
 */
function getChunkStats(chunks) {
  if (chunks.length === 0) {
    return { count: 0, avgSize: 0, minSize: 0, maxSize: 0, totalChars: 0 };
  }

  const sizes = chunks.map(c => c.charCount);
  const totalChars = sizes.reduce((a, b) => a + b, 0);

  return {
    count: chunks.length,
    avgSize: Math.round(totalChars / chunks.length),
    minSize: Math.min(...sizes),
    maxSize: Math.max(...sizes),
    totalChars,
  };
}

module.exports = {
  TextChunker,
  createChunker,
  chunkDataset,
  mergeSmallChunks,
  getChunkStats,
};
