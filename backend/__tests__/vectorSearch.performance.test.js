/**
 * Vector search performance tests
 * Tests the performance of vector similarity search operations
 */

const { EmbeddingGenerator } = require('../embeddings');

describe('Vector Search Performance', () => {
  let generator;

  beforeEach(() => {
    generator = new EmbeddingGenerator({
      model: 'openai',
      apiKey: process.env.OPENAI_API_KEY || 'test-key',
    });
  });

  describe('Cosine Similarity Calculation', () => {
    it('should calculate similarity quickly for small vectors', () => {
      const embedding1 = Array(1536).fill(0).map(() => Math.random());
      const embedding2 = Array(1536).fill(0).map(() => Math.random());

      const start = performance.now();
      const similarity = EmbeddingGenerator.cosineSimilarity(embedding1, embedding2);
      const duration = performance.now() - start;

      expect(similarity).toBeGreaterThanOrEqual(-1);
      expect(similarity).toBeLessThanOrEqual(1);
      expect(duration).toBeLessThan(10); // Should complete in under 10ms
    });

    it('should handle batch similarity calculations efficiently', () => {
      const queryEmbedding = Array(1536).fill(0).map(() => Math.random());
      const chunks = Array(100).fill(null).map(() => ({
        embedding: Array(1536).fill(0).map(() => Math.random()),
      }));

      const start = performance.now();
      const results = EmbeddingGenerator.findSimilar(queryEmbedding, chunks, 10);
      const duration = performance.now() - start;

      expect(results.length).toBe(10);
      expect(duration).toBeLessThan(100); // Should complete in under 100ms for 100 chunks
    });

    it('should scale linearly with number of chunks', () => {
      const queryEmbedding = Array(1536).fill(0).map(() => Math.random());
      const sizes = [10, 50, 100, 500];
      const times = [];

      sizes.forEach(size => {
        const chunks = Array(size).fill(null).map(() => ({
          embedding: Array(1536).fill(0).map(() => Math.random()),
        }));

        const start = performance.now();
        EmbeddingGenerator.findSimilar(queryEmbedding, chunks, 5);
        const duration = performance.now() - start;
        times.push(duration);
      });

      // Check that time scales roughly linearly
      const ratio = times[3] / times[0];
      expect(ratio).toBeLessThan(60); // 500 chunks should take less than 60x time of 10 chunks
    });
  });

  describe('Memory Usage', () => {
    it('should not leak memory during repeated searches', () => {
      const queryEmbedding = Array(1536).fill(0).map(() => Math.random());
      const chunks = Array(100).fill(null).map(() => ({
        embedding: Array(1536).fill(0).map(() => Math.random()),
      }));

      const initialMemory = process.memoryUsage().heapUsed;

      for (let i = 0; i < 100; i++) {
        EmbeddingGenerator.findSimilar(queryEmbedding, chunks, 5);
      }

      const finalMemory = process.memoryUsage().heapUsed;
      const memoryIncrease = finalMemory - initialMemory;

      // Memory increase should be minimal (< 10MB)
      expect(memoryIncrease).toBeLessThan(10 * 1024 * 1024);
    });
  });

  describe('Edge Cases', () => {
    it('should handle identical vectors', () => {
      const embedding = Array(1536).fill(0).map(() => Math.random());
      const similarity = EmbeddingGenerator.cosineSimilarity(embedding, embedding);

      expect(similarity).toBeCloseTo(1, 10);
    });

    it('should handle orthogonal vectors', () => {
      const embedding1 = Array(1536).fill(0);
      embedding1[0] = 1;
      const embedding2 = Array(1536).fill(0);
      embedding2[1] = 1;

      const similarity = EmbeddingGenerator.cosineSimilarity(embedding1, embedding2);
      expect(similarity).toBeCloseTo(0, 10);
    });

    it('should handle opposite vectors', () => {
      const embedding1 = Array(1536).fill(0).map(() => Math.random());
      const embedding2 = embedding1.map(v => -v);

      const similarity = EmbeddingGenerator.cosineSimilarity(embedding1, embedding2);
      expect(similarity).toBeCloseTo(-1, 10);
    });
  });
});
