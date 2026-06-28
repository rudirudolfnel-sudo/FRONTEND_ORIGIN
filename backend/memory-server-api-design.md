# Memory Server API Design

## Overview
The Memory Server provides persistent storage and retrieval of:
- Workspace memory (file summaries, decisions, context)
- User preferences and profiles
- Skill embeddings and knowledge
- RAG indexes for project files

## Base URL
`http://localhost:3002/api/memory`

## Authentication
- Bearer token from IDE settings
- Token stored in localStorage as `memory-server-token`

---

## Endpoints

### Memory Operations

#### POST /memory/store
Store a memory item with optional embedding.

**Request:**
```json
{
  "type": "workspace_summary" | "file_summary" | "decision" | "user_preference",
  "key": "unique_identifier",
  "content": "text content",
  "metadata": {
    "file_path": "optional",
    "tags": ["tag1", "tag2"],
    "timestamp": "ISO-8601"
  },
  "embedding": "optional_vector_array"
}
```

**Response:**
```json
{
  "success": true,
  "id": "memory_id"
}
```

#### GET /memory/retrieve
Retrieve memory by key or search by type/tags.

**Query Params:**
- `key`: exact key match
- `type`: filter by type
- `tags`: comma-separated tags
- `query`: semantic search query (requires embedding)

**Response:**
```json
{
  "items": [
    {
      "id": "memory_id",
      "type": "workspace_summary",
      "key": "unique_identifier",
      "content": "text content",
      "metadata": {},
      "created_at": "ISO-8601"
    }
  ]
}
```

#### DELETE /memory/{id}
Delete a memory item.

---

### Embedding Operations

#### POST /embeddings/generate
Generate embedding for text.

**Request:**
```json
{
  "text": "text to embed",
  "model": "text-embedding-3-small"
}
```

**Response:**
```json
{
  "embedding": [0.1, 0.2, ...],
  "dimensions": 1536
}
```

#### POST /embeddings/search
Semantic search across stored memories.

**Request:**
```json
{
  "query": "search query",
  "type": "optional_type_filter",
  "limit": 10,
  "threshold": 0.7
}
```

**Response:**
```json
{
  "results": [
    {
      "id": "memory_id",
      "content": "matched content",
      "similarity": 0.95,
      "metadata": {}
    }
  ]
}
```

---

### Skills Operations

#### POST /skills/ingest
Ingest a skill from various sources.

**Request:**
```json
{
  "source": "file" | "github" | "huggingface" | "url",
  "source_data": {
    "path": "local_file_path" | "https://github.com/..." | "hf://datasets/..." | "https://...",
    "token": "optional_auth_token"
  },
  "metadata": {
    "title": "Skill Title",
    "description": "Description",
    "tags": ["tag1", "tag2"],
    "category": "coding" | "documentation" | "testing"
  }
}
```

**Response:**
```json
{
  "success": true,
  "skill_id": "skill_id",
  "chunks_processed": 15
}
```

#### GET /skills/list
List all skills with filters.

**Query Params:**
- `category`: filter by category
- `tags`: filter by tags
- `source`: filter by source type

**Response:**
```json
{
  "skills": [
    {
      "id": "skill_id",
      "title": "Skill Title",
      "description": "Description",
      "category": "coding",
      "tags": ["tag1", "tag2"],
      "source": "github",
      "source_url": "https://github.com/...",
      "created_at": "ISO-8601",
      "chunks_count": 15
    }
  ]
}
```

#### GET /skills/{id}
Get skill details with chunks.

**Response:**
```json
{
  "id": "skill_id",
  "title": "Skill Title",
  "description": "Description",
  "category": "coding",
  "tags": ["tag1", "tag2"],
  "source": "github",
  "source_url": "https://github.com/...",
  "chunks": [
    {
      "id": "chunk_id",
      "content": "chunk content",
      "embedding": [0.1, 0.2, ...],
      "metadata": {}
    }
  ]
}
```

#### POST /skills/resolve
Resolve relevant skills for a task.

**Request:**
```json
{
  "task": "user task description",
  "limit": 5,
  "threshold": 0.7
}
```

**Response:**
```json
{
  "relevant_skills": [
    {
      "skill_id": "skill_id",
      "title": "Skill Title",
      "relevance": 0.92,
      "matching_chunks": [
        {
          "chunk_id": "chunk_id",
          "content": "relevant content"
        }
      ]
    }
  ]
}
```

#### DELETE /skills/{id}
Delete a skill.

---

### RAG Operations

#### POST /rag/index
Index project files for RAG.

**Request:**
```json
{
  "workspace_path": "/path/to/workspace",
  "file_patterns": ["*.js", "*.jsx", "*.ts", "*.tsx", "*.md"],
  "exclude_patterns": ["node_modules/**", "dist/**"]
}
```

**Response:**
```json
{
  "success": true,
  "files_indexed": 45,
  "chunks_created": 234
}
```

#### POST /rag/query
Query RAG index.

**Request:**
```json
{
  "query": "search query",
  "limit": 10,
  "file_filter": "optional_file_pattern"
}
```

**Response:**
```json
{
  "results": [
    {
      "file_path": "path/to/file.js",
      "content": "relevant code snippet",
      "line_start": 10,
      "line_end": 25,
      "similarity": 0.88
    }
  ]
}
```

#### DELETE /rag/clear
Clear RAG index for workspace.

---

### Hugging Face Integration

#### POST /integrations/huggingface/models
Fetch models from Hugging Face Hub.

**Request:**
```json
{
  "token": "hf_token",
  "filter": {
    "task": "text-generation" | "text-classification",
    "library": "transformers" | "diffusers",
    "limit": 50
  }
}
```

**Response:**
```json
{
  "models": [
    {
      "modelId": "meta-llama/Llama-2-7b-chat-hf",
      "author": "meta-llama",
      "downloads": 1234567,
      "likes": 456,
      "tags": ["text-generation", "transformers"],
      "pipeline_tag": "text-generation"
    }
  ]
}
```

#### POST /integrations/huggingface/datasets
Fetch datasets from Hugging Face Hub.

**Request:**
```json
{
  "token": "hf_token",
  "filter": {
    "task": "text-classification",
    "size": "small" | "medium" | "large",
    "limit": 50
  }
}
```

**Response:**
```json
{
  "datasets": [
    {
      "datasetId": "imdb",
      "author": "huggingface",
      "downloads": 789012,
      "likes": 123,
      "tags": ["text-classification"]
    }
  ]
}
```

#### POST /integrations/huggingface/buckets
List or manage Hugging Face storage buckets.

**Request:**
```json
{
  "token": "hf_token",
  "action": "list" | "create" | "delete",
  "bucket_name": "optional_bucket_name"
}
```

**Response:**
```json
{
  "buckets": [
    {
      "bucketId": "username/bucket-name",
      "created_at": "ISO-8601",
      "size_bytes": 123456789
    }
  ]
}
```

---

### GitHub Integration

#### POST /integrations/github/repos
Fetch repositories from GitHub.

**Request:**
```json
{
  "token": "github_token",
  "username": "optional_username",
  "filter": {
    "language": "javascript",
    "topic": "react"
  }
}
```

**Response:**
```json
{
  "repos": [
    {
      "name": "repo-name",
      "full_name": "username/repo-name",
      "description": "description",
      "language": "JavaScript",
      "stars": 123,
      "forks": 45
    }
  ]
}
```

#### POST /integrations/github/ingest
Ingest GitHub repo as skill.

**Request:**
```json
{
  "token": "github_token",
  "repo": "username/repo-name",
  "paths": ["docs/", "examples/"],
  "metadata": {
    "title": "Repo Title",
    "description": "Description"
  }
}
```

**Response:**
```json
{
  "success": true,
  "skill_id": "skill_id",
  "files_processed": 23
}
```

---

## Data Models

### Memory Item
```typescript
interface MemoryItem {
  id: string;
  type: 'workspace_summary' | 'file_summary' | 'decision' | 'user_preference';
  key: string;
  content: string;
  metadata: {
    file_path?: string;
    tags?: string[];
    timestamp: string;
    [key: string]: any;
  };
  embedding?: number[];
  created_at: string;
  updated_at: string;
}
```

### Skill
```typescript
interface Skill {
  id: string;
  title: string;
  description: string;
  category: 'coding' | 'documentation' | 'testing' | 'other';
  tags: string[];
  source: 'file' | 'github' | 'huggingface' | 'url';
  source_url: string;
  chunks: SkillChunk[];
  created_at: string;
  updated_at: string;
}

interface SkillChunk {
  id: string;
  content: string;
  embedding?: number[];
  metadata: {
    file_path?: string;
    line_start?: number;
    line_end?: number;
    [key: string]: any;
  };
}
```

### RAG Index
```typescript
interface RAGIndex {
  workspace_path: string;
  files: RAGFile[];
  created_at: string;
  updated_at: string;
}

interface RAGFile {
  file_path: string;
  chunks: RAGChunk[];
}

interface RAGChunk {
  id: string;
  content: string;
  embedding: number[];
  line_start: number;
  line_end: number;
}
```
