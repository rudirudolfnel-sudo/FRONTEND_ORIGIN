const initSqlJs = require('sql.js');
const path = require('path');
const fs = require('fs');

// Database file path
const DB_DIR = path.join(__dirname, '..', 'data');
const DB_PATH = path.join(DB_DIR, 'devante.db');

// Ensure data directory exists
if (!fs.existsSync(DB_DIR)) {
  fs.mkdirSync(DB_DIR, { recursive: true });
}

// Initialize SQLite database with sql.js
let db = null;
let SQL = null;

async function initializeDatabase() {
  SQL = await initSqlJs();
  
  // Load existing database or create new one
  if (fs.existsSync(DB_PATH)) {
    const buffer = fs.readFileSync(DB_PATH);
    db = new SQL.Database(buffer);
    console.log('Database loaded from file');
  } else {
    db = new SQL.Database();
    console.log('New database created');
  }

  // Create tables
  db.run(`
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY,
      workspace_path TEXT NOT NULL,
      metadata TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS session_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      session_id TEXT NOT NULL,
      event_type TEXT NOT NULL,
      event_data TEXT NOT NULL,
      timestamp TEXT NOT NULL,
      FOREIGN KEY (session_id) REFERENCES sessions(id) ON DELETE CASCADE
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS skills (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT,
      category TEXT,
      tags TEXT,
      source TEXT,
      resource_id TEXT,
      metadata TEXT,
      chunks TEXT,
      enabled INTEGER DEFAULT 1,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS projects (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      path TEXT NOT NULL,
      git_remote TEXT,
      github_repo TEXT,
      hf_resources TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS api_usage (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      provider TEXT NOT NULL,
      model TEXT NOT NULL,
      tokens_used INTEGER DEFAULT 0,
      requests_count INTEGER DEFAULT 0,
      last_used TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      UNIQUE(provider, model)
    )
  `);

  console.log('Database initialized successfully');
}

function saveDatabase() {
  if (!db) return;
  const data = db.export();
  const buffer = Buffer.from(data);
  fs.writeFileSync(DB_PATH, buffer);
  console.log('Database saved to disk');
}

// Settings operations
const settingsOps = {
  get: (key) => {
    const stmt = db.prepare('SELECT value FROM settings WHERE key = ?');
    const row = stmt.get(key);
    return row ? JSON.parse(row.value) : null;
  },
  set: (key, value) => {
    const stmt = db.prepare(`
      INSERT OR REPLACE INTO settings (key, value, updated_at)
      VALUES (?, ?, ?)
    `);
    stmt.run(key, JSON.stringify(value), new Date().toISOString());
    saveDatabase();
  },
  delete: (key) => {
    const stmt = db.prepare('DELETE FROM settings WHERE key = ?');
    stmt.run(key);
    saveDatabase();
  },
  getAll: () => {
    const stmt = db.prepare('SELECT key, value FROM settings');
    const rows = stmt.all();
    const result = {};
    for (const row of rows) {
      result[row.key] = JSON.parse(row.value);
    }
    return result;
  }
};

// Sessions operations
const sessionsOps = {
  create: (id, workspacePath, metadata = {}) => {
    const stmt = db.prepare(`
      INSERT INTO sessions (id, workspace_path, metadata, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?)
    `);
    stmt.run(id, workspacePath, JSON.stringify(metadata), new Date().toISOString(), new Date().toISOString());
    saveDatabase();
  },
  get: (id) => {
    const stmt = db.prepare('SELECT * FROM sessions WHERE id = ?');
    const row = stmt.get(id);
    if (!row) return null;
    return {
      ...row,
      metadata: JSON.parse(row.metadata || '{}')
    };
  },
  getAll: () => {
    const stmt = db.prepare('SELECT * FROM sessions ORDER BY created_at DESC');
    const rows = stmt.all();
    return rows.map(row => ({
      ...row,
      metadata: JSON.parse(row.metadata || '{}')
    }));
  },
  update: (id, updates) => {
    const fields = [];
    const values = [];
    
    if (updates.metadata !== undefined) {
      fields.push('metadata = ?');
      values.push(JSON.stringify(updates.metadata));
    }
    
    fields.push('updated_at = ?');
    values.push(new Date().toISOString());
    values.push(id);
    
    const stmt = db.prepare(`UPDATE sessions SET ${fields.join(', ')} WHERE id = ?`);
    stmt.run(...values);
    saveDatabase();
  },
  delete: (id) => {
    const stmt = db.prepare('DELETE FROM sessions WHERE id = ?');
    stmt.run(id);
    saveDatabase();
  }
};

// Session events operations
const sessionEventsOps = {
  add: (sessionId, eventType, eventData) => {
    const stmt = db.prepare(`
      INSERT INTO session_events (session_id, event_type, event_data, timestamp)
      VALUES (?, ?, ?, ?)
    `);
    stmt.run(sessionId, eventType, JSON.stringify(eventData), new Date().toISOString());
    saveDatabase();
  },
  get: (sessionId) => {
    const stmt = db.prepare('SELECT * FROM session_events WHERE session_id = ? ORDER BY timestamp ASC');
    const rows = stmt.all(sessionId);
    return rows.map(row => ({
      ...row,
      eventData: JSON.parse(row.eventData)
    }));
  },
  delete: (sessionId) => {
    const stmt = db.prepare('DELETE FROM session_events WHERE session_id = ?');
    stmt.run(sessionId);
    saveDatabase();
  }
};

// Skills operations
const skillsOps = {
  create: (skill) => {
    const stmt = db.prepare(`
      INSERT INTO skills (id, name, description, category, tags, source, resource_id, metadata, chunks, enabled, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    stmt.run(
      skill.id,
      skill.name,
      skill.description || null,
      skill.category || null,
      skill.tags ? JSON.stringify(skill.tags) : null,
      skill.source || null,
      skill.resourceId || null,
      JSON.stringify(skill.metadata || {}),
      skill.chunks ? JSON.stringify(skill.chunks) : null,
      skill.enabled !== undefined ? (skill.enabled ? 1 : 0) : 1,
      skill.metadata?.createdAt || new Date().toISOString(),
      new Date().toISOString()
    );
    saveDatabase();
  },
  get: (id) => {
    const stmt = db.prepare('SELECT * FROM skills WHERE id = ?');
    const row = stmt.get(id);
    if (!row) return null;
    return {
      id: row.id,
      name: row.name,
      description: row.description,
      category: row.category,
      tags: row.tags ? JSON.parse(row.tags) : [],
      source: row.source,
      resourceId: row.resource_id,
      metadata: JSON.parse(row.metadata),
      chunks: row.chunks ? JSON.parse(row.chunks) : [],
      enabled: row.enabled === 1,
      createdAt: row.created_at,
      updatedAt: row.updated_at
    };
  },
  getAll: () => {
    const stmt = db.prepare('SELECT * FROM skills ORDER BY created_at DESC');
    const rows = stmt.all();
    return rows.map(row => ({
      id: row.id,
      name: row.name,
      description: row.description,
      category: row.category,
      tags: row.tags ? JSON.parse(row.tags) : [],
      source: row.source,
      resourceId: row.resource_id,
      metadata: JSON.parse(row.metadata),
      chunks: row.chunks ? JSON.parse(row.chunks) : [],
      enabled: row.enabled === 1,
      createdAt: row.created_at,
      updatedAt: row.updated_at
    }));
  },
  update: (id, updates) => {
    const fields = [];
    const values = [];
    
    if (updates.name !== undefined) {
      fields.push('name = ?');
      values.push(updates.name);
    }
    if (updates.description !== undefined) {
      fields.push('description = ?');
      values.push(updates.description);
    }
    if (updates.category !== undefined) {
      fields.push('category = ?');
      values.push(updates.category);
    }
    if (updates.tags !== undefined) {
      fields.push('tags = ?');
      values.push(JSON.stringify(updates.tags));
    }
    if (updates.metadata !== undefined) {
      fields.push('metadata = ?');
      values.push(JSON.stringify(updates.metadata));
    }
    if (updates.chunks !== undefined) {
      fields.push('chunks = ?');
      values.push(JSON.stringify(updates.chunks));
    }
    if (updates.enabled !== undefined) {
      fields.push('enabled = ?');
      values.push(updates.enabled ? 1 : 0);
    }
    
    fields.push('updated_at = ?');
    values.push(new Date().toISOString());
    values.push(id);
    
    const stmt = db.prepare(`UPDATE skills SET ${fields.join(', ')} WHERE id = ?`);
    stmt.run(...values);
    saveDatabase();
  },
  delete: (id) => {
    const stmt = db.prepare('DELETE FROM skills WHERE id = ?');
    stmt.run(id);
    saveDatabase();
  },
  getBySource: (source) => {
    const stmt = db.prepare('SELECT * FROM skills WHERE source = ? ORDER BY created_at DESC');
    const rows = stmt.all(source);
    return rows.map(row => ({
      id: row.id,
      name: row.name,
      description: row.description,
      category: row.category,
      tags: row.tags ? JSON.parse(row.tags) : [],
      source: row.source,
      resourceId: row.resource_id,
      metadata: JSON.parse(row.metadata),
      chunks: row.chunks ? JSON.parse(row.chunks) : [],
      enabled: row.enabled === 1,
      createdAt: row.created_at,
      updatedAt: row.updated_at
    }));
  }
};

// Projects operations
const projectsOps = {
  create: (project) => {
    const stmt = db.prepare(`
      INSERT INTO projects (id, name, path, git_remote, github_repo, hf_resources, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    stmt.run(
      project.id,
      project.name,
      project.path,
      project.gitRemote || null,
      project.githubRepo || null,
      project.hfResources ? JSON.stringify(project.hfResources) : null,
      project.createdAt || new Date().toISOString(),
      new Date().toISOString()
    );
    saveDatabase();
  },
  get: (id) => {
    const stmt = db.prepare('SELECT * FROM projects WHERE id = ?');
    const row = stmt.get(id);
    if (!row) return null;
    return {
      ...row,
      hfResources: row.hf_resources ? JSON.parse(row.hf_resources) : []
    };
  },
  getAll: () => {
    const stmt = db.prepare('SELECT * FROM projects ORDER BY created_at DESC');
    const rows = stmt.all();
    return rows.map(row => ({
      ...row,
      hfResources: row.hf_resources ? JSON.parse(row.hf_resources) : []
    }));
  },
  update: (id, updates) => {
    const fields = [];
    const values = [];
    
    if (updates.name !== undefined) {
      fields.push('name = ?');
      values.push(updates.name);
    }
    if (updates.path !== undefined) {
      fields.push('path = ?');
      values.push(updates.path);
    }
    if (updates.gitRemote !== undefined) {
      fields.push('git_remote = ?');
      values.push(updates.gitRemote);
    }
    if (updates.githubRepo !== undefined) {
      fields.push('github_repo = ?');
      values.push(updates.githubRepo);
    }
    if (updates.hfResources !== undefined) {
      fields.push('hf_resources = ?');
      values.push(JSON.stringify(updates.hfResources));
    }
    
    fields.push('updated_at = ?');
    values.push(new Date().toISOString());
    values.push(id);
    
    const stmt = db.prepare(`UPDATE projects SET ${fields.join(', ')} WHERE id = ?`);
    stmt.run(...values);
    saveDatabase();
  },
  delete: (id) => {
    const stmt = db.prepare('DELETE FROM projects WHERE id = ?');
    stmt.run(id);
    saveDatabase();
  }
};

// API Usage operations
const apiUsageOps = {
  recordUsage: (provider, model, tokensUsed) => {
    const now = new Date().toISOString();
    const stmt = db.prepare(`
      INSERT INTO api_usage (provider, model, tokens_used, requests_count, last_used, created_at, updated_at)
      VALUES (?, ?, 1, 1, ?, ?, ?)
      ON CONFLICT(provider, model) DO UPDATE SET
        tokens_used = tokens_used + ?,
        requests_count = requests_count + 1,
        last_used = excluded.last_used,
        updated_at = excluded.updated_at
    `);
    stmt.run(provider, model, now, now, now, tokensUsed);
    saveDatabase();
  },
  getUsage: (provider) => {
    const stmt = db.prepare('SELECT * FROM api_usage WHERE provider = ? ORDER BY last_used DESC');
    const rows = stmt.all(provider);
    return rows.map(row => ({
      provider: row.provider,
      model: row.model,
      tokensUsed: row.tokens_used,
      requestsCount: row.requests_count,
      lastUsed: row.last_used,
      createdAt: row.created_at,
      updatedAt: row.updated_at
    }));
  },
  getAllUsage: () => {
    const stmt = db.prepare('SELECT * FROM api_usage ORDER BY last_used DESC');
    const rows = stmt.all();
    return rows.map(row => ({
      provider: row.provider,
      model: row.model,
      tokensUsed: row.tokens_used,
      requestsCount: row.requests_count,
      lastUsed: row.last_used,
      createdAt: row.created_at,
      updatedAt: row.updated_at
    }));
  },
  getTotalUsage: () => {
    const stmt = db.prepare('SELECT provider, SUM(tokens_used) as total_tokens, SUM(requests_count) as total_requests FROM api_usage GROUP BY provider');
    const rows = stmt.all();
    return rows.map(row => ({
      provider: row.provider,
      totalTokens: row.total_tokens,
      totalRequests: row.total_requests
    }));
  }
};

// Initialize database on module load
let dbInitialized = false;
let dbInitPromise = null;

function getDbInitPromise() {
  if (!dbInitPromise) {
    dbInitPromise = initializeDatabase().then(() => {
      dbInitialized = true;
      return db;
    });
  }
  return dbInitPromise;
}

// Auto-initialize
getDbInitPromise();

// Export a promise that resolves when db is ready
const dbReady = getDbInitPromise();

module.exports = {
  db,
  settings: settingsOps,
  sessions: sessionsOps,
  sessionEvents: sessionEventsOps,
  skills: skillsOps,
  projects: projectsOps,
  apiUsage: apiUsageOps,
  initializeDatabase,
  getDbInitPromise,
  dbReady
};
