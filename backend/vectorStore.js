const { ChromaClient } = require('chromadb');

// Initialize ChromaDB client in ephemeral mode (in-memory)
// This works without requiring a separate ChromaDB server
const chromaClient = new ChromaClient();

// Collection names
const COLLECTIONS = {
  EMBEDDINGS: 'embeddings',
  RAG_INDEX: 'rag_index'
};

// Initialize collections
async function initializeCollections() {
  try {
    // Get or create embeddings collection
    let embeddingsCollection;
    try {
      embeddingsCollection = await chromaClient.getCollection({ name: COLLECTIONS.EMBEDDINGS });
      console.log('Embeddings collection loaded');
    } catch {
      embeddingsCollection = await chromaClient.createCollection({
        name: COLLECTIONS.EMBEDDINGS,
        metadata: { description: 'Document embeddings for RAG' }
      });
      console.log('Embeddings collection created');
    }

    // Get or create RAG index collection
    let ragCollection;
    try {
      ragCollection = await chromaClient.getCollection({ name: COLLECTIONS.RAG_INDEX });
      console.log('RAG index collection loaded');
    } catch {
      ragCollection = await chromaClient.createCollection({
        name: COLLECTIONS.RAG_INDEX,
        metadata: { description: 'RAG index for semantic search' }
      });
      console.log('RAG index collection created');
    }

    return { embeddingsCollection, ragCollection };
  } catch (error) {
    console.error('Error initializing ChromaDB collections:', error);
    throw error;
  }
}

// Embeddings operations
const embeddingsOps = {
  add: async (embedding, id, metadata = {}) => {
    try {
      const { embeddingsCollection } = await getCollections();
      
      await embeddingsCollection.add({
        ids: [id],
        embeddings: [embedding],
        metadatas: [{
          ...metadata,
          created_at: new Date().toISOString()
        }]
      });
      
      console.log(`Embedding added: ${id}`);
      return { success: true, id };
    } catch (error) {
      console.error('Error adding embedding:', error);
      throw error;
    }
  },

  get: async (id) => {
    try {
      const { embeddingsCollection } = await getCollections();
      
      const result = await embeddingsCollection.get({
        ids: [id]
      });
      
      if (result.ids.length === 0) return null;
      
      return {
        id: result.ids[0],
        embedding: result.embeddings[0],
        metadata: result.metadatas[0]
      };
    } catch (error) {
      console.error('Error getting embedding:', error);
      throw error;
    }
  },

  search: async (queryEmbedding, n = 5, where = {}) => {
    try {
      const { embeddingsCollection } = await getCollections();
      
      const results = await embeddingsCollection.query({
        queryEmbeddings: [queryEmbedding],
        nResults: n,
        where: Object.keys(where).length > 0 ? where : undefined
      });
      
      return results.ids[0].map((id, index) => ({
        id,
        distance: results.distances[0][index],
        metadata: results.metadatas[0][index]
      }));
    } catch (error) {
      console.error('Error searching embeddings:', error);
      throw error;
    }
  },

  delete: async (id) => {
    try {
      const { embeddingsCollection } = await getCollections();
      
      await embeddingsCollection.delete({
        ids: [id]
      });
      
      console.log(`Embedding deleted: ${id}`);
      return { success: true, id };
    } catch (error) {
      console.error('Error deleting embedding:', error);
      throw error;
    }
  },

  update: async (id, embedding, metadata = {}) => {
    try {
      const { embeddingsCollection } = await getCollections();
      
      await embeddingsCollection.update({
        ids: [id],
        embeddings: [embedding],
        metadatas: [{
          ...metadata,
          updated_at: new Date().toISOString()
        }]
      });
      
      console.log(`Embedding updated: ${id}`);
      return { success: true, id };
    } catch (error) {
      console.error('Error updating embedding:', error);
      throw error;
    }
  },

  count: async () => {
    try {
      const { embeddingsCollection } = await getCollections();
      
      const result = await embeddingsCollection.count();
      return result;
    } catch (error) {
      console.error('Error counting embeddings:', error);
      throw error;
    }
  }
};

// RAG index operations
const ragOps = {
  addDocument: async (documentId, text, embedding, metadata = {}) => {
    try {
      const { ragCollection } = await getCollections();
      
      await ragCollection.add({
        ids: [documentId],
        embeddings: [embedding],
        documents: [text],
        metadatas: [{
          ...metadata,
          created_at: new Date().toISOString()
        }]
      });
      
      console.log(`Document added to RAG index: ${documentId}`);
      return { success: true, id: documentId };
    } catch (error) {
      console.error('Error adding document to RAG index:', error);
      throw error;
    }
  },

  query: async (queryEmbedding, n = 5, where = {}) => {
    try {
      const { ragCollection } = await getCollections();
      
      const results = await ragCollection.query({
        queryEmbeddings: [queryEmbedding],
        nResults: n,
        where: Object.keys(where).length > 0 ? where : undefined
      });
      
      return results.ids[0].map((id, index) => ({
        id,
        text: results.documents[0][index],
        distance: results.distances[0][index],
        metadata: results.metadatas[0][index]
      }));
    } catch (error) {
      console.error('Error querying RAG index:', error);
      throw error;
    }
  },

  deleteDocument: async (documentId) => {
    try {
      const { ragCollection } = await getCollections();
      
      await ragCollection.delete({
        ids: [documentId]
      });
      
      console.log(`Document deleted from RAG index: ${documentId}`);
      return { success: true, id: documentId };
    } catch (error) {
      console.error('Error deleting document from RAG index:', error);
      throw error;
    }
  },

  updateDocument: async (documentId, text, embedding, metadata = {}) => {
    try {
      const { ragCollection } = await getCollections();
      
      await ragCollection.update({
        ids: [documentId],
        embeddings: [embedding],
        documents: [text],
        metadatas: [{
          ...metadata,
          updated_at: new Date().toISOString()
        }]
      });
      
      console.log(`Document updated in RAG index: ${documentId}`);
      return { success: true, id: documentId };
    } catch (error) {
      console.error('Error updating document in RAG index:', error);
      throw error;
    }
  },

  count: async () => {
    try {
      const { ragCollection } = await getCollections();
      
      const result = await ragCollection.count();
      return result;
    } catch (error) {
      console.error('Error counting RAG documents:', error);
      throw error;
    }
  }
};

// Cached collections
let collections = null;

async function getCollections() {
  if (!collections) {
    collections = await initializeCollections();
  }
  return collections;
}

// Initialize on module load
initializeCollections().catch(console.error);

module.exports = {
  embeddings: embeddingsOps,
  rag: ragOps,
  getCollections,
  COLLECTIONS
};
