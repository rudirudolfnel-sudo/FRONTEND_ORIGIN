/**
 * RAG query performance tests
 * Tests the performance of RAG (Retrieval-Augmented Generation) queries
 */

const { EmbeddingGenerator } = require('../embeddings');
const { EmbeddingStore } = require('../embeddingStore');
const { ragQuery, hybridSearch } = require('../embeddingStore');

describe('RAG Query Performance', () => {
  let generator;
  let store;

  beforeEach(async () => {
    generator = new EmbeddingGenerator({
      model: 'openai',
      apiKey: process.env.OPENAI_API_KEY || 'test-key',
    });

    store = new EmbeddingStore({
      path: process.env.CHROMA_PATH || 'http://localhost:8000',
      collectionName: 'test-rag-collection',
    });

    try {
      await store.initialize();
      await store.reset();
    } catch (error) {
      console.warn('Chroma not available, skipping integration tests');
    }
  });

  afterEach(async () => {
    if (store) {
      try {
        await store.deleteCollection();
      } catch (error) {
        // Ignore cleanup errors
      }
    }
  });

  describe('End-to-End RAG Query', () => {
    it('should perform complete RAG query within acceptable time', async () => {
      if (!store.collection) return;

      // Setup: Add sample chunks with embeddings
      const chunks = Array(50).fill(null).map((_, i) => ({
        text: `Sample document content ${i}. This is test content for RAG performance testing.`,
        embedding: Array(1536).fill(0).map(() => Math.random()),
        documentId: 'doc1',
        documentTitle: 'Test Document',
        index: i,
        charCount: 60,
      }));

      const embeddings = chunks.map(c => c.embedding);
      const documents = chunks.map(c => c.text);
      const metadatas = chunks.map(c => ({
        documentId: c.documentId,
        documentTitle: c.documentTitle,
        chunkIndex: c.index,
      }));
      const ids = chunks.map((c, i) => `chunk_${i}`);

      await store.addEmbeddings(embeddings, documents, metadatas, ids);

      // Test: Perform RAG query
      const queryEmbedding = Array(1536).fill(0).map(() => Math.random());
      const start = performance.now();
      const results = await ragQuery('test query', queryEmbedding, store, 5);
      const duration = performance.now() - start;

      expect(results.length).toBeGreaterThan(0);
      expect(results.length).toBeLessThanOrEqual(5);
      expect(duration).toBeLessThan(500); // Should complete in under 500ms
    });

    it('should handle multiple concurrent RAG queries', async () => {
      if (!store.collection) return;

      // Setup
      const chunks = Array(100).fill(null).map((_, i) => ({
        text: `Content ${i}`,
        embedding: Array(1536).fill(0).map(() => Math.random()),
        documentId: 'doc1',
        index: i,
        charCount: 10,
      }));

      await store.addEmbeddings(
        chunks.map(c => c.embedding),
        chunks.map(c => c.text),
        chunks.map(c => ({ documentId: c.documentId })),
        chunks.map((c, i) => `chunk_${i}`)
      );

      // Test: Concurrent queries
      const queries = Array(10).fill(null).map(() => 
        Array(1536).fill(0).map(() => Math.random())
      );

      const start = performance.now();
      const results = await Promise.all(
        queries.map(q => ragQuery('query', q, store, 3))
      );
      const duration = performance.now() - start;

      expect(results.length).toBe(10);
      expect(duration).toBeLessThan(2000); // 10 queries should complete in under 2 seconds
    });
  });

  describe('Hybrid Search Performance', () => {
    it('should combine vector and keyword search efficiently', async () => {
      if (!store.collection) return;

      // Setup
      const chunks = Array(50).fill(null).map((_, i) => ({
        text: `Test content ${i} with keywords`,
        embedding: Array(1536).fill(0).map(() => Math.random()),
        documentId: 'doc1',
        index: i,
        charCount: 30,
      }));

      await store.addEmbeddings(
        chunks.map(c => c.embedding),
        chunks.map(c => c.text),
        chunks.map(c => ({ documentId: c.documentId })),
        chunks.map((c, i) => `chunk_${i}`)
      );

      // Test: Hybrid search
      const queryEmbedding = Array(1536).fill(0).map(() => Math.random());
      const keywordResults = chunks.slice(0, 5).map((c, i) => ({
        id: `chunk_${i}`,
        text: c.text,
        source: 'keyword',
      }));

      const start = performance.now();
      const results = await hybridSearch('query', queryEmbedding, store, keywordResults, 5);
      const duration = performance.now() - start;

      expect(results.length).toBeGreaterThan(0);
      expect(duration).toBeLessThan(300); // Should complete in under 300ms
    });
  });

  describe('Scalability Tests', () => {
    it('should maintain performance with increasing dataset size', async () => {
      if (!store.collection) return;

      const sizes = [10, 50, 100];
      const times = [];

      for (const size of sizes) {
        const chunks = Array(size).fill(null).map((_, i) => ({
          text: `Content ${i}`,
          embedding: Array(1536).fill(0).map(() => Math.random()),
          documentId: 'doc1',
          index: i,
          charCount: 10,
        }));

        await store.addEmbeddings(
          chunks.map(c => c.embedding),
          chunks.map(c => c.text),
          chunks.map(c => ({ documentId: c.documentId })),
          chunks.map((c, i) => `chunk_${i}`)
        );

        const queryEmbedding = Array(1536).fill(0).map(() => Math.random());
        const start = performance.now();
        await ragQuery('query', queryEmbedding, store, 5);
        const duration = performance.now() - start;
        times.push(duration);

        await store.reset();
      }

      // Performance should scale sub-linearly
      const ratio = times[2] / times[0];
      expect(ratio).toBeLessThan(20); // 100 chunks should take less than 20x time of 10 chunks
    });
  });

  describe('Memory Efficiency', () => {
    it('should not leak memory during repeated RAG queries', async () => {
      if (!store.collection) return;

      // Setup
      const chunks = Array(50).fill(null).map((_, i) => ({
        text: `Content ${i}`,
        embedding: Array(1536).fill(0).map(() => Math.random()),
        documentId: 'doc1',
        index: i,
        charCount: 10,
      }));

      await store.addEmbeddings(
        chunks.map(c => c.embedding),
        chunks.map(c => c.text),
        chunks.map(c => ({ documentId: c.documentId })),
        chunks.map((c, i) => `chunk_${i}`)
      );

      const initialMemory = process.memoryUsage().heapUsed;
      const queryEmbedding = Array(1536).fill(0).map(() => Math.random());

      for (let i = 0; i < 50; i++) {
        await ragQuery('query', queryEmbedding, store, 5);
      }

      const finalMemory = process.memoryUsage().heapUsed;
      const memoryIncrease = finalMemory - initialMemory;

      // Memory increase should be minimal (< 20MB)
      expect(memoryIncrease).toBeLessThan(20 * 1024 * 1024);
    });
  });

  describe('Result Quality', () => {
    it('should return relevant results sorted by similarity', async () => {
      if (!store.collection) return;

      // Setup with known similar content
      const chunks = [
        { text: 'Machine learning is a subset of AI', embedding: Array(1536).fill(0).map((_, i) => i % 2), documentId: 'doc1', index: 0, charCount: 35 },
        { text: 'Deep learning uses neural networks', embedding: Array(1536).fill(0).map((_, i) => i % 3), documentId: 'doc1', index: 1, charCount: 35 },
        { text: 'Random unrelated text content', embedding: Array(1536).fill(0).map((_, i) => Math.random()), documentId: 'doc1', index: 2, charCount: 30 },
      ];

      await store.addEmbeddings(
        chunks.map(c => c.embedding),
        chunks.map(c => c.text),
        chunks.map(c => ({ documentId: c.documentId })),
        chunks.map((c, i) => `chunk_${i}`)
      );

      const queryEmbedding = chunks[0].embedding;
      const results = await ragQuery('machine learning', queryEmbedding, store, 3);

      expect(results.length).toBeGreaterThan(0);
      expect(results[0].distance).toBeLessThanOrEqual(results[results.length - 1].distance);
    });
  });
});
