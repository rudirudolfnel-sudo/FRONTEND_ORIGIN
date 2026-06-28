// Memory Server Client
// Handles communication with the Memory Server for memory operations, embeddings, and skills

const MEMORY_SERVER_URL = process.env.MEMORY_SERVER_URL || 'http://localhost:3002/api/memory';

class MemoryServerClient {
  constructor(baseUrl = MEMORY_SERVER_URL) {
    this.baseUrl = baseUrl;
    this.token = this.getToken();
  }

  getToken() {
    try {
      const settings = JSON.parse(localStorage.getItem('devante-settings') || '{}');
      return settings.memoryServer?.token || '';
    } catch {
      return '';
    }
  }

  setToken(token) {
    try {
      const settings = JSON.parse(localStorage.getItem('devante-settings') || '{}');
      settings.memoryServer = settings.memoryServer || {};
      settings.memoryServer.token = token;
      localStorage.setItem('devante-settings', JSON.stringify(settings));
      this.token = token;
    } catch (e) {
      console.error('Failed to save Memory Server token:', e);
    }
  }

  async request(endpoint, options = {}) {
    const url = `${this.baseUrl}${endpoint}`;
    const headers = {
      'Content-Type': 'application/json',
      ...options.headers,
    };

    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }

    try {
      const response = await fetch(url, {
        ...options,
        headers,
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || `HTTP ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error(`Memory Server request failed: ${endpoint}`, error);
      throw error;
    }
  }

  // ─── Memory Operations ─────────────────────────────────────────────────────

  async storeMemory(type, key, content, metadata = {}) {
    return this.request('/memory/store', {
      method: 'POST',
      body: JSON.stringify({
        type,
        key,
        content,
        metadata: {
          ...metadata,
          timestamp: new Date().toISOString(),
        },
      }),
    });
  }

  async retrieveMemory(options = {}) {
    const params = new URLSearchParams();
    if (options.key) params.append('key', options.key);
    if (options.type) params.append('type', options.type);
    if (options.tags) params.append('tags', options.tags.join(','));
    if (options.query) params.append('query', options.query);

    return this.request(`/memory/retrieve?${params.toString()}`);
  }

  async deleteMemory(id) {
    return this.request(`/memory/${id}`, {
      method: 'DELETE',
    });
  }

  // ─── Embedding Operations ───────────────────────────────────────────────────

  async generateEmbedding(text, model = 'text-embedding-3-small') {
    return this.request('/embeddings/generate', {
      method: 'POST',
      body: JSON.stringify({ text, model }),
    });
  }

  async searchEmbeddings(query, options = {}) {
    return this.request('/embeddings/search', {
      method: 'POST',
      body: JSON.stringify({
        query,
        type: options.type,
        limit: options.limit || 10,
        threshold: options.threshold || 0.7,
      }),
    });
  }

  // ─── Skills Operations ─────────────────────────────────────────────────────

  async ingestSkill(source, sourceData, metadata = {}) {
    return this.request('/skills/ingest', {
      method: 'POST',
      body: JSON.stringify({
        source,
        source_data: sourceData,
        metadata,
      }),
    });
  }

  async listSkills(options = {}) {
    const params = new URLSearchParams();
    if (options.category) params.append('category', options.category);
    if (options.tags) params.append('tags', options.tags.join(','));
    if (options.source) params.append('source', options.source);

    return this.request(`/skills/list?${params.toString()}`);
  }

  async getSkill(id) {
    return this.request(`/skills/${id}`);
  }

  async resolveSkills(task, options = {}) {
    return this.request('/skills/resolve', {
      method: 'POST',
      body: JSON.stringify({
        task,
        limit: options.limit || 5,
        threshold: options.threshold || 0.7,
      }),
    });
  }

  async deleteSkill(id) {
    return this.request(`/skills/${id}`, {
      method: 'DELETE',
    });
  }

  // ─── RAG Operations ────────────────────────────────────────────────────────

  async indexRAG(workspacePath, options = {}) {
    return this.request('/rag/index', {
      method: 'POST',
      body: JSON.stringify({
        workspace_path: workspacePath,
        file_patterns: options.filePatterns || ['*.js', '*.jsx', '*.ts', '*.tsx', '*.md'],
        exclude_patterns: options.excludePatterns || ['node_modules/**', 'dist/**'],
      }),
    });
  }

  async queryRAG(query, options = {}) {
    return this.request('/rag/query', {
      method: 'POST',
      body: JSON.stringify({
        query,
        limit: options.limit || 10,
        file_filter: options.fileFilter,
      }),
    });
  }

  async clearRAG() {
    return this.request('/rag/clear', {
      method: 'DELETE',
    });
  }

  // ─── Hugging Face Integration ──────────────────────────────────────────────

  async fetchHFModels(token, filter = {}) {
    return this.request('/integrations/huggingface/models', {
      method: 'POST',
      body: JSON.stringify({ token, filter }),
    });
  }

  async fetchHFDatasets(token, filter = {}) {
    return this.request('/integrations/huggingface/datasets', {
      method: 'POST',
      body: JSON.stringify({ token, filter }),
    });
  }

  async listHFBuckets(token) {
    return this.request('/integrations/huggingface/buckets', {
      method: 'POST',
      body: JSON.stringify({ token, action: 'list' }),
    });
  }

  // ─── GitHub Integration ────────────────────────────────────────────────────

  async fetchGitHubRepos(token, options = {}) {
    return this.request('/integrations/github/repos', {
      method: 'POST',
      body: JSON.stringify({
        token,
        username: options.username,
        filter: options.filter,
      }),
    });
  }

  async ingestGitHubRepo(token, repo, options = {}) {
    return this.request('/integrations/github/ingest', {
      method: 'POST',
      body: JSON.stringify({
        token,
        repo,
        paths: options.paths || ['docs/', 'examples/'],
        metadata: options.metadata,
      }),
    });
  }

  // ─── Health Check ─────────────────────────────────────────────────────────

  async healthCheck() {
    try {
      const response = await fetch(`${this.baseUrl}/health`);
      return response.ok;
    } catch {
      return false;
    }
  }
}

// Singleton instance
const memoryServerClient = new MemoryServerClient();

export default memoryServerClient;
