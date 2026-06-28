# Skills Schema Design

## Overview
Skills are normalized knowledge bundles that can be ingested from various sources (files, GitHub repos, Hugging Face datasets, URLs) and used by AI agents for context and task resolution.

---

## Core Skill Schema

```typescript
interface Skill {
  // Identity
  id: string;                    // UUID
  title: string;                 // Human-readable title
  description: string;           // Brief description
  category: SkillCategory;       // Primary category
  
  // Source information
  source: SkillSource;           // Where the skill came from
  source_url: string;            // Original URL/path
  source_metadata: Record<string, any>;  // Source-specific metadata
  
  // Content organization
  chunks: SkillChunk[];          // Normalized content chunks
  tags: string[];                // User-defined tags
  language: string;              // Primary language (en, js, py, etc.)
  
  // Usage metadata
  usage_count: number;           // How many times used
  last_used_at: string;          // ISO-8601 timestamp
  enabled: boolean;             // Whether skill is active
  
  // Agent targeting
  agent_types: AgentType[];      // Which agents can use this skill
  
  // Timestamps
  created_at: string;            // ISO-8601
  updated_at: string;            // ISO-8601
}

type SkillCategory = 
  | 'coding'           // Code patterns, libraries, frameworks
  | 'documentation'    // Docs, guides, tutorials
  | 'testing'          // Test patterns, testing frameworks
  | 'deployment'       // Deployment configs, CI/CD
  | 'architecture'     // Architecture patterns, design
  | 'security'         // Security best practices
  | 'performance'      // Performance optimization
  | 'other';

type SkillSource = 
  | 'file'             // Local file upload
  | 'github'           // GitHub repository
  | 'huggingface'      // Hugging Face dataset/model
  | 'url'              // Remote URL
  | 'bucket'           // Hugging Face storage bucket
  | 'manual';          // Manually created

type AgentType = 
  | 'planner'          // Planning agent
  | 'coder'            // Code generation agent
  | 'reviewer'         // Code review agent
  | 'all';             // All agents
```

---

## Skill Chunk Schema

```typescript
interface SkillChunk {
  // Identity
  id: string;                    // UUID
  skill_id: string;              // Parent skill ID
  
  // Content
  content: string;               // Chunk text content
  content_type: ChunkType;       // Type of content
  
  // Embedding for semantic search
  embedding: number[];           // Vector embedding
  embedding_model: string;       // Model used for embedding
  
  // Location metadata
  source_location: {
    file_path?: string;          // Original file path
    line_start?: number;         // Start line
    line_end?: number;           // End line
    url?: string;                // Original URL
  };
  
  // Content metadata
  metadata: {
    language?: string;           // Programming language
    is_code: boolean;            // Whether chunk contains code
    code_language?: string;      // Specific code language
    heading?: string;            // Section heading if applicable
    tags?: string[];             // Chunk-specific tags
  };
  
  // Usage
  usage_count: number;           // How many times referenced
  
  // Timestamps
  created_at: string;
  updated_at: string;
}

type ChunkType = 
  | 'text'             // Plain text
  | 'code'             // Code snippet
  | 'markdown'         // Markdown content
  | 'json'             // JSON data
  | 'yaml'             // YAML data
  | 'config'           // Configuration file
  | 'other';
```

---

## Normalization Rules

### File Upload Normalization
1. **Detect file type** by extension
2. **Parse content** based on type:
   - Markdown: Split by headers (`##`, `###`)
   - Code: Split by functions/classes (using AST or regex)
   - JSON/YAML: Split by top-level keys
   - Plain text: Split by paragraphs
3. **Extract metadata**:
   - Language from extension
   - Headings from markdown
   - Function/class names from code
4. **Generate embeddings** for each chunk

### GitHub Repo Normalization
1. **Clone or fetch** repository
2. **Filter files** by:
   - Default: `docs/`, `examples/`, `scripts/`, `playbooks/`
   - User-specified paths
   - Exclude: `node_modules/`, `dist/`, `build/`, `.git/`
3. **Process each file** using file normalization
4. **Add repo metadata**:
   - Repo name, description
   - Stars, forks count
   - Primary language
   - Last commit date

### Hugging Face Dataset Normalization
1. **Fetch dataset** using HF Hub API
2. **Load data** based on format:
   - CSV: Split by rows
   - JSON: Split by records
   - Parquet: Split by rows
   - Text: Split by paragraphs
3. **Extract metadata**:
   - Dataset card info
   - Features/schema
   - Tags from Hub
4. **Handle large datasets**:
   - Limit to first N rows (configurable)
   - Sample if too large

### URL Normalization
1. **Fetch content** from URL
2. **Detect content type** from headers
3. **Parse based on type** (HTML, Markdown, plain text)
4. **Extract main content**:
   - HTML: Remove scripts, styles, nav
   - Markdown: Parse as-is
5. **Clean and normalize** text

---

## Skill Ingestion Pipeline

```
Source → Fetch → Parse → Chunk → Embed → Store
```

### Step 1: Source Validation
- Validate URL/path format
- Check authentication (tokens)
- Verify access permissions

### Step 2: Content Fetching
- Download content from source
- Handle rate limits
- Cache temporarily

### Step 3: Content Parsing
- Detect content type
- Parse into structured format
- Extract metadata

### Step 4: Chunking
- Apply chunking strategy based on type
- Respect chunk size limits (default: 1000 tokens)
- Maintain context overlap (default: 100 tokens)

### Step 5: Embedding Generation
- Generate embeddings for each chunk
- Use configured embedding model
- Store vectors in vector DB

### Step 6: Storage
- Store skill metadata in DB
- Store chunks with embeddings
- Index for search
- Update skill registry

---

## Skill Resolution

### Query Processing
1. **Parse user task** to extract intent
2. **Generate query embedding**
3. **Search skill chunks** by similarity
4. **Rank results** by:
   - Semantic similarity
   - Skill category relevance
   - Usage history
   - User preferences

### Context Assembly
1. **Select top N chunks** (default: 5)
2. **Group by skill** to avoid redundancy
3. **Format for agent prompt**:
   - Include skill title and source
   - Provide relevant chunks
   - Add citation references

### Response Format
```typescript
interface SkillResolutionResult {
  task: string;
  relevant_skills: ResolvedSkill[];
  total_chunks_used: number;
  confidence: number;
}

interface ResolvedSkill {
  skill: Skill;
  relevance_score: number;
  matching_chunks: SkillChunk[];
  citation: string;
}
```

---

## Skill Management Operations

### Create Skill
```typescript
POST /api/skills
{
  source: 'github',
  source_url: 'https://github.com/user/repo',
  metadata: {
    title: 'React Best Practices',
    description: 'Common React patterns',
    category: 'coding',
    tags: ['react', 'javascript', 'frontend']
  }
}
```

### Update Skill
```typescript
PATCH /api/skills/{id}
{
  title: 'Updated Title',
  tags: ['new', 'tags'],
  enabled: true
}
```

### Delete Skill
```typescript
DELETE /api/skills/{id}
```

### List Skills
```typescript
GET /api/skills?category=coding&tags=react&enabled=true
```

### Search Skills
```typescript
POST /api/skills/search
{
  query: 'how to use useEffect',
  limit: 10,
  threshold: 0.7
}
```

---

## Skill Quality Metrics

### Relevance Score
- Semantic similarity to query
- Category match
- Tag overlap
- Usage history

### Freshness Score
- Last updated timestamp
- Source repo activity (for GitHub)
- Version recency

### Completeness Score
- Number of chunks
- Coverage of topic
- Metadata completeness

### Usage Score
- Frequency of use
- User ratings (if implemented)
- Agent feedback

---

## Skill Conflict Resolution

When multiple skills match a query:
1. **Deduplicate** by content similarity
2. **Prioritize** by:
   - Higher relevance score
   - More recent updates
   - Higher usage count
   - User preferences
3. **Limit** results to avoid context overflow
4. **Provide citations** for transparency

---

## Skill Versioning

### Version Strategy
- **Auto-increment** on content update
- **Manual versioning** for major changes
- **Keep history** of previous versions
- **Rollback capability**

### Version Metadata
```typescript
interface SkillVersion {
  skill_id: string;
  version: number;
  chunks_hash: string;          // Hash of all chunks
  created_at: string;
  created_by: string;           // User or system
  change_description: string;
}
```

---

## Skill Export/Import

### Export Format
```json
{
  "skill": { /* Skill object */ },
  "chunks": [ /* SkillChunk objects */ ],
  "version": 1,
  "exported_at": "ISO-8601"
}
```

### Import Validation
- Validate schema
- Check for conflicts
- Merge or replace options
- Preserve version history
