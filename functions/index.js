const functions = require('firebase-functions');
const express = require('express');
const cors = require('cors');
const admin = require('firebase-admin');

// Initialize Firebase Admin
admin.initializeApp();

const app = express();
app.use(cors({ origin: true }));
app.use(express.json({ limit: '10mb' }));

// Import backend modules
const db = require('../backend/db');
const vectorStore = require('../backend/vectorStore');
const gitQueue = require('../backend/gitQueue');

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// File operations
app.get('/api/files', async (req, res) => {
  try {
    const { path } = req.query;
    const files = await db.getFiles(path || '/');
    res.json({ files });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/file/content', async (req, res) => {
  try {
    const { path } = req.query;
    const content = await db.getFileContent(path);
    res.json({ content });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/file/save', async (req, res) => {
  try {
    const { path, content } = req.body;
    await db.saveFile(path, content);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// AI Chat
app.post('/api/chat', async (req, res) => {
  try {
    const { message, provider, model, context } = req.body;
    // Import chat handler from backend
    const { handleChat } = require('../backend/chatHandler');
    const response = await handleChat(message, provider, model, context);
    res.json({ response });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Git operations
app.post('/api/git/status', async (req, res) => {
  try {
    const { path } = req.body;
    const git = require('simple-git')(path);
    const status = await git.status();
    res.json({ status });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Memory Server
app.get('/api/memory', async (req, res) => {
  try {
    const memories = await db.getAllMemories();
    res.json({ memories });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/memory', async (req, res) => {
  try {
    const { content, metadata } = req.body;
    const memory = await db.createMemory(content, metadata);
    res.json({ memory });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// NVIDIA API
app.post('/api/nvidia/models', async (req, res) => {
  try {
    const { apiKey, baseUrl } = req.body;
    const response = await fetch(`${baseUrl}/models`, {
      headers: { 'Authorization': `Bearer ${apiKey}` }
    });
    const data = await response.json();
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/nvidia/test', async (req, res) => {
  try {
    const { apiKey, baseUrl } = req.body;
    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: 'meta/llama-3.1-405b-instruct',
        messages: [{ role: 'user', content: 'test' }],
        max_tokens: 1
      })
    });
    const success = response.ok;
    res.json({ success });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Hugging Face API
app.post('/api/huggingface/models', async (req, res) => {
  try {
    const { token, filter } = req.body;
    const response = await fetch('https://huggingface.co/api/models', {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    const data = await response.json();
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GitHub API
app.post('/api/github/whoami', async (req, res) => {
  try {
    const { token } = req.body;
    const response = await fetch('https://api.github.com/user', {
      headers: { 'Authorization': `token ${token}` }
    });
    const data = await response.json();
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/github/repos', async (req, res) => {
  try {
    const { token, username } = req.body;
    const response = await fetch(`https://api.github.com/users/${username}/repos`, {
      headers: { 'Authorization': `token ${token}` }
    });
    const data = await response.json();
    res.json({ repos: data });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Export as Firebase Function
exports.api = functions.https.onRequest(app);
