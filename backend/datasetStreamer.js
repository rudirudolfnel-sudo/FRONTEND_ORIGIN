/**
 * Hugging Face dataset streaming endpoint
 * Streams dataset data from Hugging Face Hub
 */

const { HfInference } = require('@huggingface/inference');

class DatasetStreamer {
  constructor(options = {}) {
    this.hf = new HfInference(options.apiKey || process.env.HUGGINGFACE_API_KEY);
    this.chunkSize = options.chunkSize || 1000;
  }

  /**
   * Stream dataset from Hugging Face Hub
   @param {string} datasetId - Dataset ID on Hugging Face
   @param {Object} options - Streaming options
   @param {Function} onData - Callback for each chunk
   @param {Function} onProgress - Progress callback
   @returns {Promise<void>}
   */
  async streamDataset(datasetId, options = {}, onData, onProgress) {
    const {
      split = 'train',
      config = null,
      limit = null,
      fields = null,
    } = options;

    try {
      // Fetch dataset info first
      const datasetInfo = await this.hf.datasetInfo({ datasetId });
      const totalRows = datasetInfo.splits?.find(s => s.split === split)?.num_examples || 0;
      
      let processed = 0;
      const limitToUse = limit || totalRows;

      // Stream the dataset
      const dataset = await this.hf.dataset({
        datasetId,
        split,
        config,
      });

      for (const row of dataset) {
        if (processed >= limitToUse) break;

        // Filter fields if specified
        const data = fields 
          ? Object.fromEntries(
              Object.entries(row).filter(([key]) => fields.includes(key))
            )
          : row;

        // Send data chunk
        if (onData) {
          onData({
            data,
            index: processed,
            total: limitToUse,
          });
        }

        processed++;

        // Report progress
        if (onProgress && processed % 10 === 0) {
          onProgress({
            processed,
            total: limitToUse,
            progress: (processed / limitToUse) * 100,
          });
        }
      }

      // Final progress update
      if (onProgress) {
        onProgress({
          processed,
          total: limitToUse,
          progress: 100,
        });
      }
    } catch (error) {
      throw new Error(`Failed to stream dataset: ${error.message}`);
    }
  }

  /**
   * Stream dataset as Server-Sent Events
   @param {Object} req - Express request
   @param {Object} res - Express response
   @returns {void}
   */
  streamAsSSE(req, res) {
    const { datasetId, split, config, limit, fields } = req.query;

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    const sendEvent = (event, data) => {
      res.write(`event: ${event}\n`);
      res.write(`data: ${JSON.stringify(data)}\n\n`);
    };

    this.streamDataset(
      datasetId,
      { split, config, limit: limit ? parseInt(limit) : null, fields: fields ? fields.split(',') : null },
      (chunk) => {
        sendEvent('data', chunk);
      },
      (progress) => {
        sendEvent('progress', progress);
      }
    )
      .then(() => {
        sendEvent('complete', { message: 'Dataset streaming complete' });
        res.end();
      })
      .catch((error) => {
        sendEvent('error', { message: error.message });
        res.end();
      });

    // Handle client disconnect
    req.on('close', () => {
      res.end();
    });
  }

  /**
   * Get dataset information
   @param {string} datasetId - Dataset ID
   @returns {Promise<Object>} Dataset information
   */
  async getDatasetInfo(datasetId) {
    try {
      const info = await this.hf.datasetInfo({ datasetId });
      return {
        id: datasetId,
        tags: info.tags,
        cardData: info.cardData,
        siblings: info.siblings,
        splits: info.splits,
      };
    } catch (error) {
      throw new Error(`Failed to get dataset info: ${error.message}`);
    }
  }

  /**
   * Search for datasets
   @param {string} query - Search query
   @param {number} limit - Result limit
   @returns {Promise<Array>} Search results
   */
  async searchDatasets(query, limit = 10) {
    try {
      const results = await this.hf.searchDatasets({
        q: query,
        limit,
      });
      return results.map(r => ({
        id: r.id,
        author: r.author,
        downloads: r.downloads,
        likes: r.likes,
        tags: r.tags,
      }));
    } catch (error) {
      throw new Error(`Failed to search datasets: ${error.message}`);
    }
  }
}

/**
 * Express middleware for dataset streaming
 * @param {DatasetStreamer} streamer - Dataset streamer instance
 * @returns {Function} Express middleware
 */
function createDatasetStreamingMiddleware(streamer) {
  return (req, res, next) => {
    if (req.path === '/api/datasets/stream') {
      streamer.streamAsSSE(req, res);
    } else {
      next();
    }
  };
}

/**
 * Setup dataset streaming routes
 * @param {Object} app - Express app
 * @param {DatasetStreamer} streamer - Dataset streamer instance
 * @returns {void}
 */
function setupDatasetRoutes(app, streamer) {
  // Stream dataset endpoint
  app.get('/api/datasets/stream', (req, res) => {
    streamer.streamAsSSE(req, res);
  });

  // Dataset info endpoint
  app.get('/api/datasets/info', async (req, res) => {
    try {
      const { datasetId } = req.query;
      if (!datasetId) {
        return res.status(400).json({ error: 'datasetId is required' });
      }

      const info = await streamer.getDatasetInfo(datasetId);
      res.json(info);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  // Search datasets endpoint
  app.get('/api/datasets/search', async (req, res) => {
    try {
      const { q, limit } = req.query;
      if (!q) {
        return res.status(400).json({ error: 'Search query is required' });
      }

      const results = await streamer.searchDatasets(q, limit ? parseInt(limit) : 10);
      res.json(results);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });
}

module.exports = {
  DatasetStreamer,
  createDatasetStreamingMiddleware,
  setupDatasetRoutes,
};
