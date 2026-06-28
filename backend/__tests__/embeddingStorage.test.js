/**
 * Embedding storage/retrieval tests
 * Tests the storage and retrieval of embeddings in SQLite and Chroma
 */

const { ChunkStorage } = require('../chunkStorage');
const { EmbeddingStore } = require('../embeddingStore');

describe('Embedding Storage/Retrieval', () => {
  describe('SQLite Chunk Storage', () => {
    let storage;

    beforeEach(async () => {
      storage = new ChunkStorage({ dbPath: ':memory:' });
      await storage.initialize();
    });

    afterEach(async () => {
      if (storage) {
        await storage.close();
      }
    });

    it('should store and retrieve a chunk', async () => {
      const chunk = {
        text: 'Test chunk content',
        documentId: 'doc1',
        documentTitle: 'Test Document',
        index: 0,
        charCount: 19,
      };

      const chunkId = storage.insertChunk(chunk);
      expect(chunkId).toBeGreaterThan(0);

      const retrieved = storage.getChunk(chunkId);
      expect(retrieved).toBeDefined();
      expect(retrieved.text).toBe(chunk.text);
      expect(retrieved.documentId).toBe(chunk.documentId);
    });

    it('should store and retrieve embeddings', async () => {
      const chunkId = storage.insertChunk({
        text: 'Test chunk',
        documentId: 'doc1',
        index: 0,
        charCount: 10,
      });

      const embedding = Array(1536).fill(0).map(() => Math.random());
      const embeddingId = storage.insertEmbedding(chunkId, embedding, 'test-model');

      expect(embeddingId).toBeGreaterThan(0);

      const retrieved = storage.getEmbedding(chunkId);
      expect(retrieved).toBeDefined();
      expect(retrieved.length).toBe(1536);
      expect(retrieved[0]).toBeCloseTo(embedding[0], 10);
    });

    it('should batch insert chunks efficiently', async () => {
      const chunks = Array(100).fill(null).map((_, i) => ({
        text: `Chunk ${i}`,
        documentId: 'doc1',
        index: i,
        charCount: 8,
      }));

      const start = performance.now();
      const ids = storage.insertChunksBatch(chunks);
      const duration = performance.now() - start;

      expect(ids.length).toBe(100);
      expect(duration).toBeLessThan(1000); // Should complete in under 1 second
    });

    it('should retrieve chunks by document', async () => {
      const chunks = [
        { text: 'Chunk 1', documentId: 'doc1', index: 0, charCount: 7 },
        { text: 'Chunk 2', documentId: 'doc1', index: 1, charCount: 7 },
        { text: 'Chunk 3', documentId: 'doc2', index: 0, charCount: 7 },
      ];

      chunks.forEach(chunk => storage.insertChunk(chunk));

      const doc1Chunks = storage.getChunksByDocument('doc1');
      expect(doc1Chunks.length).toBe(2);
    });

    it('should store and retrieve metadata', async () => {
      const chunkId = storage.insertChunk({
        text: 'Test chunk',
        documentId: 'doc1',
        index: 0,
        charCount: 10,
      });

      storage.insertMetadata(chunkId, 'author', 'test-user');
      storage.insertMetadata(chunkId, 'created', '2024-01-01');

      const metadata = storage.getMetadata(chunkId);
      expect(metadata.author).toBe('test-user');
      expect(metadata.created).toBe('2024-01-01');
    });

    it('should get chunk with embedding and metadata', async () => {
      const chunkId = storage.insertChunk({
        text: 'Test chunk',
        documentId: 'doc1',
        index: 0,
        charCount: 10,
      });

      const embedding = Array(1536).fill(0).map(() => Math.random());
      storage.insertEmbedding(chunkId, embedding, 'test-model');
      storage.insertMetadata(chunkId, 'key', 'value');

      const complete = storage.getChunkWithEmbedding(chunkId);
      expect(complete.text).toBe('Test chunk');
      expect(complete.embedding).toBeDefined();
      expect(complete.metadata).toBeDefined();
      expect(complete.metadata.key).toBe('value');
    });

    it('should delete chunks', async () => {
      const chunkId = storage.insertChunk({
        text: 'Test chunk',
        documentId: 'doc1',
        index: 0,
        charCount: 10,
      });

      storage.deleteChunk(chunkId);
      const retrieved = storage.getChunk(chunkId);
      expect(retrieved).toBeNull();
    });

    it('should provide statistics', async () => {
      for (let i = 0; i < 10; i++) {
        const chunkId = storage.insertChunk({
          text: `Chunk ${i}`,
          documentId: 'doc1',
          index: i,
          charCount: 8,
        });
        storage.insertEmbedding(chunkId, Array(1536).fill(0), 'test-model');
      }

      const stats = storage.getStats();
      expect(stats.totalChunks).toBe(10);
      expect(stats.totalEmbeddings).toBe(10);
    });
  });

  describe('Chroma Embedding Store', () => {
    let store;

    beforeEach(async () => {
      store = new EmbeddingStore({
        path: process.env.CHROMA_PATH || 'http://localhost:8000',
        collectionName: 'test-collection',
      });

      try {
        await store.initialize();
        await store.reset();
      } catch (error) {
        // Chroma might not be running, skip tests
        console.warn('Chroma not available, skipping tests');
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

    it('should add and query embeddings', async () => {
      if (!store.collection) return;

      const embeddings = [
        Array(1536).fill(0).map(() => Math.random()),
        Array(1536).fill(0).map(() => Math.random()),
      ];
      const documents = ['Document 1', 'Document 2'];
      const metadatas = [{ id: '1' }, { id: '2' }];
      const ids = ['doc1', 'doc2'];

      await store.addEmbeddings(embeddings, documents, metadatas, ids);

      const results = await store.queryEmbeddings(embeddings[0], 2);
      expect(results.documents[0].length).toBeGreaterThan(0);
    });

    it('should get collection count', async () => {
      if (!store.collection) return;

      const embeddings = [Array(1536).fill(0).map(() => Math.random())];
      const documents = ['Document 1'];
      const metadatas = [{ id: '1' }];
      const ids = ['doc1'];

      await store.addEmbeddings(embeddings, documents, metadatas, ids);

      const count = await store.getCount();
      expect(count).toBe(1);
    });
  });
});
