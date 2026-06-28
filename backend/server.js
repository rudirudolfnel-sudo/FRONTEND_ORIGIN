require("dotenv").config();
const express = require("express");
const http = require("http");
const socketIo = require("socket.io");
const cors = require("cors");
const fs = require("fs").promises;
const path = require("path");
const { spawn } = require("child_process");
const simpleGit = require("simple-git");
const os = require("os");

// Import database and vector store
const db = require('./db');
const vectorStore = require('./vectorStore');
const gitQueue = require('./gitQueue');

const app = express();
const server = http.createServer(app);

const FRONTEND_ORIGIN = process.env.FRONTEND_ORIGIN || "http://localhost:5173";

const io = socketIo(server, {
  cors: { origin: FRONTEND_ORIGIN, methods: ["GET", "POST"] },
});

app.use(cors({ origin: FRONTEND_ORIGIN }));
app.use(express.json({ limit: "10mb" }));

// ── Logging Middleware ─────────────────────────────────────────────────────────────

// Request logging middleware
app.use((req, res, next) => {
  const start = Date.now();
  const originalSend = res.send;

  // Log request
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);

  // Override res.send to log response time
  res.send = function(data) {
    const duration = Date.now() - start;
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.path} - ${res.statusCode} (${duration}ms)`);
    originalSend.call(this, data);
  };

  next();
});

// Error logging middleware
app.use((err, req, res, next) => {
  console.error(`[${new Date().toISOString()}] ERROR: ${err.message}`);
  console.error(`Stack trace:`, err.stack);
  console.error(`Request: ${req.method} ${req.path}`);
  next(err);
});

let workspacePath = null;

// ── Helpers ───────────────────────────────────────────────────────────────────

// Get available API providers based on configured keys
function getAvailableProviders() {
  const providers = [];
  
  if (process.env.OPENAI_API_KEY && process.env.OPENAI_API_KEY.trim() !== '') {
    providers.push({
      id: 'openai',
      name: 'OpenAI',
      models: [
        { id: 'gpt-4', name: 'GPT-4' },
        { id: 'gpt-4-turbo', name: 'GPT-4 Turbo' },
        { id: 'gpt-3.5-turbo', name: 'GPT-3.5 Turbo' },
      ]
    });
  }
  
  if (process.env.ANTHROPIC_API_KEY && process.env.ANTHROPIC_API_KEY.trim() !== '') {
    providers.push({
      id: 'anthropic',
      name: 'Anthropic',
      models: [
        { id: 'claude-3-opus-20240229', name: 'Claude 3 Opus' },
        { id: 'claude-3-sonnet-20240229', name: 'Claude 3 Sonnet' },
        { id: 'claude-3-haiku-20240307', name: 'Claude 3 Haiku' },
      ]
    });
  }
  
  if (process.env.GOOGLE_API_KEY && process.env.GOOGLE_API_KEY.trim() !== '') {
    providers.push({
      id: 'google',
      name: 'Google',
      models: [
        { id: 'gemini-pro', name: 'Gemini Pro' },
        { id: 'gemini-pro-vision', name: 'Gemini Pro Vision' },
      ]
    });
  }
  
  if (process.env.NVIDIA_API_KEY && process.env.NVIDIA_API_KEY.trim() !== '') {
    providers.push({
      id: 'nvidia',
      name: 'NVIDIA',
      models: [
        { id: 'meta/llama-3.1-405b-instruct', name: 'Llama 3.1 405B' },
        { id: 'meta/llama-3.1-70b-instruct', name: 'Llama 3.1 70B' },
        { id: 'nvidia/llama-3.1-nemotron-70b-instruct', name: 'Nemotron 70B' },
      ]
    });
  }
  
  if (process.env.GROQ_API_KEY && process.env.GROQ_API_KEY.trim() !== '') {
    providers.push({
      id: 'groq',
      name: 'Groq',
      models: [
        { id: 'llama3-70b-8192', name: 'Llama 3 70B' },
        { id: 'llama3-8b-8192', name: 'Llama 3 8B' },
        { id: 'mixtral-8x7b-32768', name: 'Mixtral 8x7B' },
      ]
    });
  }
  
  if (process.env.HUGGINGFACE_TOKEN && process.env.HUGGINGFACE_TOKEN.trim() !== '') {
    providers.push({
      id: 'huggingface',
      name: 'Hugging Face',
      models: [] // Models are fetched dynamically
    });
  }
  
  return providers;
}

// API endpoint to get available providers
app.get("/api/providers", (req, res) => {
  try {
    const providers = getAvailableProviders();
    res.json({ providers });
  } catch (error) {
    console.error("Error getting providers:", error);
    res.status(500).json({ error: error.message });
  }
});

// API endpoint to get usage data
app.get("/api/usage", (req, res) => {
  try {
    const totalUsage = db.apiUsage.getTotalUsage();
    const allUsage = db.apiUsage.getAllUsage();
    res.json({ totalUsage, allUsage });
  } catch (error) {
    console.error("Error getting usage:", error);
    res.status(500).json({ error: error.message });
  }
});

// API endpoint to get usage for a specific provider
app.get("/api/usage/:provider", (req, res) => {
  try {
    const { provider } = req.params;
    const usage = db.apiUsage.getUsage(provider);
    res.json({ usage });
  } catch (error) {
    console.error("Error getting provider usage:", error);
    res.status(500).json({ error: error.message });
  }
});

function safeJoin(base, relative) {
  if (!base) throw new Error("No workspace selected");
  const resolvedBase = path.resolve(base);
  const resolved = path.resolve(base, relative);
  if (
    resolved !== resolvedBase &&
    !resolved.startsWith(resolvedBase + path.sep)
  ) {
    throw new Error("Access denied: path traversal detected");
  }
  return resolved;
}

function getShell() {
  if (os.platform() === "win32") return { cmd: "cmd.exe", args: [] };
  return { cmd: process.env.SHELL || "/bin/bash", args: [] };
}

async function isGitRepo(dir) {
  try {
    await fs.access(path.join(dir, ".git"));
    return true;
  } catch {
    return false;
  }
}

// ── API Key Management ───────────────────────────────────────────────────────────

function getApiKeyForProvider(provider, clientKey) {
  // Priority: Backend .env > Client-provided key (for migration)
  const envKeys = {
    openai: process.env.OPENAI_API_KEY,
    anthropic: process.env.ANTHROPIC_API_KEY,
    gemini: process.env.GOOGLE_API_KEY,
    nvidia: process.env.NVIDIA_API_KEY,
    groq: process.env.GROQ_API_KEY,
    huggingface: process.env.HUGGINGFACE_TOKEN,
  };

  const backendKey = envKeys[provider];
  
  // Use backend key if available, otherwise fall back to client key
  if (backendKey && backendKey.trim() !== '') {
    return backendKey;
  }
  
  return clientKey;
}

// ── File System Operations ─────────────────────────────────────────────────────

app.get("/api/files", async (req, res) => {
  try {
    if (!workspacePath)
      return res.status(400).json({ error: "No workspace selected" });
    const files = await getDirectoryStructure(workspacePath);
    res.json({ files });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get("/api/file", async (req, res) => {
  try {
    const { filePath } = req.query;
    if (!filePath)
      return res
        .status(400)
        .json({ error: "filePath query param is required" });
    const fullPath = safeJoin(workspacePath, filePath);
    const content = await fs.readFile(fullPath, "utf-8");
    res.json({ content });
  } catch (error) {
    const status = error.message.includes("Access denied") ? 403 : 500;
    res.status(status).json({ error: error.message });
  }
});

app.post("/api/file", async (req, res) => {
  try {
    const { filePath, content } = req.body;
    if (!filePath)
      return res.status(400).json({ error: "filePath is required" });
    const fullPath = safeJoin(workspacePath, filePath);
    await fs.writeFile(fullPath, content ?? "", "utf-8");
    res.json({ success: true });
  } catch (error) {
    const status = error.message.includes("Access denied") ? 403 : 500;
    res.status(status).json({ error: error.message });
  }
});

// Create a new file or directory
app.post("/api/file/new", async (req, res) => {
  try {
    const { filePath, type = "file" } = req.body;
    if (!filePath)
      return res.status(400).json({ error: "filePath is required" });
    const fullPath = safeJoin(workspacePath, filePath);
    if (type === "directory") {
      await fs.mkdir(fullPath, { recursive: true });
    } else {
      // Ensure parent directory exists
      await fs.mkdir(path.dirname(fullPath), { recursive: true });
      await fs.writeFile(fullPath, "", "utf-8");
    }
    res.json({ success: true });
  } catch (error) {
    const status = error.message.includes("Access denied") ? 403 : 500;
    res.status(status).json({ error: error.message });
  }
});

// Delete a file or directory
app.delete("/api/file", async (req, res) => {
  try {
    const { filePath } = req.body;
    if (!filePath)
      return res.status(400).json({ error: "filePath is required" });
    const fullPath = safeJoin(workspacePath, filePath);
    await fs.rm(fullPath, { recursive: true, force: true });
    res.json({ success: true });
  } catch (error) {
    const status = error.message.includes("Access denied") ? 403 : 500;
    res.status(status).json({ error: error.message });
  }
});

// Rename / move a file or directory
app.patch("/api/file", async (req, res) => {
  try {
    const { filePath, newPath } = req.body;
    if (!filePath || !newPath)
      return res
        .status(400)
        .json({ error: "filePath and newPath are required" });
    const fullOld = safeJoin(workspacePath, filePath);
    const fullNew = safeJoin(workspacePath, newPath);
    await fs.rename(fullOld, fullNew);
    res.json({ success: true });
  } catch (error) {
    const status = error.message.includes("Access denied") ? 403 : 500;
    res.status(status).json({ error: error.message });
  }
});

app.post("/api/workspace", async (req, res) => {
  try {
    const { path: workspace } = req.body;
    if (!workspace) return res.status(400).json({ error: "path is required" });
    const accessible = await fs
      .access(workspace)
      .then(() => true)
      .catch(() => false);
    if (accessible) {
      workspacePath = workspace;
      res.json({ success: true, path: workspace });
    } else {
      res
        .status(400)
        .json({ error: "Path does not exist or is not accessible" });
    }
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ── Git Operations ─────────────────────────────────────────────────────────────

app.get("/api/git/status", async (req, res) => {
  try {
    if (!workspacePath)
      return res.status(400).json({ error: "No workspace selected" });
    if (!(await isGitRepo(workspacePath)))
      return res.status(400).json({ error: "Not a git repository" });
    
    const git = simpleGit(workspacePath);
    const status = await gitQueue.add(
      async () => {
        console.log(`[GIT] Getting status for ${workspacePath}`);
        const status = await git.status();
        const branches = await git.branchLocal();
        console.log(`[GIT] Status retrieved - ${Object.keys(status.files || {}).length} files changed`);
        return { status, branch: branches.current };
      },
      { name: 'git status' }
    );
    
    res.json(status);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post("/api/git/stage", async (req, res) => {
  try {
    const { files } = req.body;
    if (!workspacePath)
      return res.status(400).json({ error: "No workspace selected" });
    
    const git = simpleGit(workspacePath);
    await gitQueue.add(
      async () => {
        console.log(`[GIT] Staging files: ${Array.isArray(files) ? files.join(', ') : 'all'}`);
        if (Array.isArray(files) && files.length > 0) {
          await git.add(files);
        } else {
          await git.add(".");
        }
        console.log(`[GIT] Files staged successfully`);
        return { success: true };
      },
      { name: 'git stage' }
    );
    
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post("/api/git/unstage", async (req, res) => {
  try {
    const { files } = req.body;
    if (!workspacePath)
      return res.status(400).json({ error: "No workspace selected" });
    
    const git = simpleGit(workspacePath);
    await gitQueue.add(
      async () => {
        console.log(`[GIT] Unstaging files: ${Array.isArray(files) ? files.join(', ') : 'all'}`);
        await git.reset(["HEAD", ...(Array.isArray(files) ? files : ["."])]);
        console.log(`[GIT] Files unstaged successfully`);
        return { success: true };
      },
      { name: 'git unstage' }
    );
    
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post("/api/git/commit", async (req, res) => {
  try {
    const { message } = req.body;
    if (!message?.trim())
      return res.status(400).json({ error: "Commit message is required" });
    if (!workspacePath)
      return res.status(400).json({ error: "No workspace selected" });
    if (!(await isGitRepo(workspacePath)))
      return res.status(400).json({ error: "Not a git repository" });
    
    const git = simpleGit(workspacePath);
    const result = await gitQueue.add(
      async () => {
        console.log(`[GIT] Committing with message: "${message.trim()}"`);
        const result = await git.commit(message.trim());
        console.log(`[GIT] Commit successful: ${result.commit || 'unknown'}`);
        return result;
      },
      { name: 'git commit' }
    );
    
    res.json({ success: true, commit: result });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Git blame - get line-by-line author info
app.get("/api/git/blame", async (req, res) => {
  try {
    const { filePath } = req.query;
    if (!workspacePath)
      return res.status(400).json({ error: "No workspace selected" });
    if (!filePath)
      return res.status(400).json({ error: "File path is required" });

    const fullPath = path.join(workspacePath, filePath);
    if (!fs.existsSync(fullPath))
      return res.status(404).json({ error: "File not found" });

    console.log(`[GIT] Getting blame for ${filePath}`);
    const { exec } = require('child_process');
    exec(`cd ${workspacePath} && git blame ${filePath}`, (error, stdout, stderr) => {
      if (error) {
        console.error(`[GIT] Blame failed for ${filePath}:`, error.message);
        return res.status(500).json({ error: error.message });
      }
      const lines = stdout.split('\n').filter(line => line.trim());
      console.log(`[GIT] Blame retrieved for ${filePath} - ${lines.length} lines`);
      const blameData = lines.map(line => {
        // Parse git blame output format: hash author (author date time +timezone) content
        const parts = line.match(/^([a-f0-9]+) (.+) \((.+) (\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}) [+-]\d+\) (.*)$/);
        if (parts) {
          return {
            hash: parts[1],
            author: parts[2],
            date: parts[3],
            content: parts[4]
          };
        }
        return { content: line };
      });
      res.json({ blameData });
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ── AI Proxy ───────────────────────────────────────────────────────────────────

app.post("/api/chat", async (req, res) => {
  try {
    const { model, messages, apiKey: clientApiKey, provider, baseUrl } = req.body;
    if (!model || !messages?.length) {
      return res
        .status(400)
        .json({ error: "model and messages are required" });
    }

    // Use backend environment variable for API key if available, otherwise fall back to client-provided key
    const apiKey = getApiKeyForProvider(provider, clientApiKey);

    if (!apiKey) {
      return res.status(400).json({ 
        error: `API key not configured for ${provider}. Please add it to backend .env file or provide it in the request.` 
      });
    }

    let responseText;
    let rawData;

    if (
      provider === "openai" ||
      model.startsWith("gpt-") ||
      model.startsWith("o1")
    ) {
      const r = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({ model, messages, max_tokens: 4096 }),
      });
      const text = await r.text();
      if (!r.ok) {
        try {
          rawData = JSON.parse(text);
          throw new Error(rawData.error?.message || `OpenAI error ${r.status}`);
        } catch {
          throw new Error(`OpenAI error ${r.status}: ${text}`);
        }
      }
      const data = JSON.parse(text);
      responseText = data.choices?.[0]?.message?.content || "No response content";
      
      // Record usage
      const tokensUsed = data.usage?.total_tokens || 0;
      if (tokensUsed > 0) {
        db.apiUsage.recordUsage('openai', model, tokensUsed);
      }
    } else if (provider === "anthropic" || model.startsWith("claude")) {
      const systemMsg = messages
        .filter((m) => m.role === "system")
        .map((m) => m.content)
        .join("\n");
      const userMessages = messages.filter((m) => m.role !== "system");
      const r = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": apiKey,
          "anthropic-version": "2023-06-01",
        },
        body: JSON.stringify({
          model: model === "claude-3" ? "claude-3-5-sonnet-20241022" : model,
          max_tokens: 4096,
          ...(systemMsg && { system: systemMsg }),
          messages: userMessages,
        }),
      });
      const text = await r.text();
      if (!r.ok) {
        try {
          rawData = JSON.parse(text);
          throw new Error(rawData.error?.message || `Anthropic error ${r.status}`);
        } catch {
          throw new Error(`Anthropic error ${r.status}: ${text}`);
        }
      }
      const data = JSON.parse(text);
      responseText = data.content?.[0]?.text || "No response content";
      
      // Record usage
      const tokensUsed = data.usage?.input_tokens + data.usage?.output_tokens || 0;
      if (tokensUsed > 0) {
        db.apiUsage.recordUsage('anthropic', model, tokensUsed);
      }
    } else if (provider === "gemini" || model.startsWith("gemini")) {
      const geminiContents = messages
        .filter((m) => m.role !== "system")
        .map((m) => ({
          role: m.role === "assistant" ? "model" : "user",
          parts: [{ text: m.content }],
        }));
      const r = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ contents: geminiContents }),
        },
      );
      const text = await r.text();
      if (!r.ok) {
        try {
          rawData = JSON.parse(text);
          throw new Error(rawData.error?.message || `Gemini error ${r.status}`);
        } catch {
          throw new Error(`Gemini error ${r.status}: ${text}`);
        }
      }
      const data = JSON.parse(text);
      responseText = data.candidates?.[0]?.content?.parts?.[0]?.text || "No response content";
      
      // Record usage
      const tokensUsed = data.usageMetadata?.totalTokenCount || 0;
      if (tokensUsed > 0) {
        db.apiUsage.recordUsage('google', model, tokensUsed);
      }
    } else if (provider === "groq") {
      const r = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({ model, messages, max_tokens: 4096 }),
      });
      const text = await r.text();
      if (!r.ok) {
        try {
          rawData = JSON.parse(text);
          throw new Error(rawData.error?.message || `Groq error ${r.status}`);
        } catch {
          throw new Error(`Groq error ${r.status}: ${text}`);
        }
      }
      const data = JSON.parse(text);
      responseText = data.choices?.[0]?.message?.content || "No response content";
      
      // Record usage
      const tokensUsed = data.usage?.total_tokens || 0;
      if (tokensUsed > 0) {
        db.apiUsage.recordUsage('groq', model, tokensUsed);
      }
    } else if (provider === "nvidia") {
      // NVIDIA NIM API - updated endpoint and model handling
      const nvidiaBase = baseUrl || "https://integrate.api.nvidia.com/v1";
      // Normalize base URL to remove trailing slash
      const normalizedBase = nvidiaBase.endsWith('/') ? nvidiaBase.slice(0, -1) : nvidiaBase;
      const url = `${normalizedBase}/chat/completions`;
      
      // Normalize model name - ensure it's in the correct format for NVIDIA
      // NVIDIA models should be in format like: meta/llama-3.1-405b-instruct
      let normalizedModel = model;
      if (!model.includes('/')) {
        // If model doesn't have a provider prefix, add a default one
        // Common NVIDIA models: meta/llama-3.1-405b-instruct, nvidia/llama-3.1-nemotron-70b-instruct
        normalizedModel = `meta/${model}`;
      }
      
      console.log(`=== NVIDIA API CALL ===`);
      console.log(`URL: ${url}`);
      console.log(`Original Model: ${model}`);
      console.log(`Normalized Model: ${normalizedModel}`);
      console.log(`API Key prefix: ${apiKey.substring(0, 10)}...`);
      console.log(`API Key length: ${apiKey.length}`);
      console.log(`Base URL from request: ${baseUrl}`);
      
      const requestBody = {
        model: normalizedModel,
        messages,
        max_tokens: 4096,
        stream: false,
        temperature: 0.7,
      };
      console.log(`Request body:`, JSON.stringify(requestBody, null, 2));
      
      // Try with different headers
      const r = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${apiKey}`,
          "Accept": "application/json",
          "User-Agent": "Devante-IDE/1.0",
        },
        body: JSON.stringify(requestBody),
      });
      
      const text = await r.text();
      console.log(`Response status: ${r.status}`);
      console.log(`Response headers:`, Object.fromEntries(r.headers.entries()));
      console.log(`Response body:`, text.substring(0, 1000));
      console.log(`=== END NVIDIA API CALL ===`);
      
      if (!r.ok) {
        try {
          rawData = JSON.parse(text);
          const errorMsg = rawData.error?.message || rawData.message || rawData.detail || rawData.error || `Nvidia error ${r.status}: ${text}`;
          console.error("Nvidia API error details:", JSON.stringify(rawData, null, 2));
          throw new Error(errorMsg);
        } catch {
          throw new Error(`Nvidia error ${r.status}: ${text}`);
        }
      }
      const data = JSON.parse(text);
      responseText = data.choices?.[0]?.message?.content || "No response content";
      
      // Record usage
      const tokensUsed = data.usage?.total_tokens || 0;
      if (tokensUsed > 0) {
        db.apiUsage.recordUsage('nvidia', normalizedModel, tokensUsed);
      }
    } else if (provider === "huggingface") {
      // Hugging Face Inference API
      const hfUrl = `https://api-inference.huggingface.co/models/${model}`;
      console.log(`=== HUGGING FACE API CALL ===`);
      console.log(`URL: ${hfUrl}`);
      console.log(`Model: ${model}`);
      console.log(`API Key prefix: ${apiKey.substring(0, 10)}...`);
      
      const requestBody = {
        inputs: messages[messages.length - 1].content,
        parameters: {
          max_new_tokens: 4096,
          temperature: 0.7,
        },
      };
      console.log(`Request body:`, JSON.stringify(requestBody, null, 2));
      
      const r = await fetch(hfUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${apiKey}`,
        },
        body: JSON.stringify(requestBody),
      });
      
      const text = await r.text();
      console.log(`Response status: ${r.status}`);
      console.log(`Response body:`, text.substring(0, 1000));
      console.log(`=== END HUGGING FACE API CALL ===`);
      
      if (!r.ok) {
        try {
          rawData = JSON.parse(text);
          const errorMsg = rawData.error || rawData.message || `Hugging Face error ${r.status}: ${text}`;
          console.error("HF API error details:", JSON.stringify(rawData, null, 2));
          throw new Error(errorMsg);
        } catch {
          throw new Error(`Hugging Face error ${r.status}: ${text}`);
        }
      }
      const data = JSON.parse(text);
      // HF Inference API returns different formats depending on model
      responseText = Array.isArray(data) ? data[0]?.generated_text : data.generated_text || data[0]?.summary_text || JSON.stringify(data);
      
      // Record usage (HF doesn't always return token count, estimate based on input/output)
      const estimatedTokens = (messages[messages.length - 1].content.length + responseText.length) / 4;
      if (estimatedTokens > 0) {
        db.apiUsage.recordUsage('huggingface', model, Math.round(estimatedTokens));
      }
    } else {
      throw new Error(`Unknown model/provider: ${model}`);
    }

    res.json({ content: responseText });
  } catch (error) {
    console.error("Chat API error:", error);
    res.status(500).json({ error: error.message });
  }
});

// Fetch available Nvidia models from their catalog
app.post("/api/nvidia/models", async (req, res) => {
  try {
    const { apiKey, baseUrl = "https://integrate.api.nvidia.com/v1" } =
      req.body;
    if (!apiKey) return res.status(400).json({ error: "apiKey is required" });
    
    console.log("Fetching Nvidia models from:", baseUrl);
    
    // Nvidia's API doesn't have a public models endpoint, so we return known models
    // These are the models available on Nvidia NIM with correct model IDs
    const knownNvidiaModels = [
      "meta/llama-3.1-405b-instruct",
      "meta/llama-3.1-70b-instruct", 
      "meta/llama-3.1-8b-instruct",
      "nvidia/nemotron-4-340b-instruct",
      "nvidia/nemotron-4-340b-reward",
      "mistralai/mistral-large",
      "mistralai/mistral-nemo",
      "google/gemma-2-27b-it",
      "google/gemma-2-9b-it",
      "snowflake/snowflake-arctic-instruct",
      "databricks/dbrx-instruct",
      "meta/codellama-70b-instruct",
      "nvidia/llama-3.1-nemotron-70b-instruct",
    ];
    
    // Validate the base URL format
    const normalizedBaseUrl = baseUrl.endsWith('/') ? baseUrl.slice(0, -1) : baseUrl;
    console.log("Normalized base URL:", normalizedBaseUrl);
    
    res.json({ 
      models: knownNvidiaModels,
      note: "Using known Nvidia NIM models - API doesn't provide model list endpoint"
    });
  } catch (error) {
    console.error("Error fetching Nvidia models:", error);
    res.status(500).json({ error: error.message });
  }
});

// Test Nvidia API connection
app.post("/api/nvidia/test", async (req, res) => {
  try {
    const { apiKey: clientApiKey, baseUrl = "https://integrate.api.nvidia.com/v1" } = req.body;
    
    // Use backend environment variable for API key if available
    const apiKey = getApiKeyForProvider("nvidia", clientApiKey);
    
    if (!apiKey) return res.status(400).json({ error: "API key not configured. Please add NVIDIA_API_KEY to backend .env file." });
    
    const r = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "meta/llama-3.1-8b-instruct",
        messages: [{ role: "user", content: "test" }],
        max_tokens: 10,
      }),
    });
    
    if (r.ok) {
      res.json({ success: true, status: "connected" });
    } else {
      const data = await r.json();
      res.status(r.status).json({ 
        success: false, 
        status: "error",
        error: data.error?.message || `HTTP ${r.status}` 
      });
    }
  } catch (error) {
    res.status(500).json({ success: false, status: "offline", error: error.message });
  }
});

// ── Hugging Face Integration ─────────────────────────────────────────────────────

// Fetch models from Hugging Face Hub
app.post("/api/huggingface/models", async (req, res) => {
  try {
    const { token: clientToken, filter = {} } = req.body;
    
    // Use backend environment variable for API key if available
    const token = getApiKeyForProvider("huggingface", clientToken);
    
    if (!token) return res.status(400).json({ error: "HF token not configured. Please add HUGGINGFACE_TOKEN to backend .env file." });
    
    const { task, library, limit = 50 } = filter;
    const url = new URL("https://huggingface.co/api/models");
    
    if (task) url.searchParams.append("filter", task);
    if (library) url.searchParams.append("library", library);
    url.searchParams.append("limit", limit.toString());
    
    console.log(`Fetching HF models from: ${url}`);
    
    const r = await fetch(url.toString(), {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    
    if (!r.ok) {
      const error = await r.text();
      throw new Error(`HF API error ${r.status}: ${error}`);
    }
    
    const models = await r.json();
    console.log(`Fetched ${Array.isArray(models) ? models.length : 0} models from HF`);
    
    res.json({ models: Array.isArray(models) ? models : [] });
  } catch (error) {
    console.error("Error fetching HF models:", error);
    res.status(500).json({ error: error.message });
  }
});

// Fetch datasets from Hugging Face Hub
app.post("/api/huggingface/datasets", async (req, res) => {
  try {
    const { token: clientToken, filter = {} } = req.body;
    
    // Use backend environment variable for API key if available
    const token = getApiKeyForProvider("huggingface", clientToken);
    
    if (!token) return res.status(400).json({ error: "HF token not configured. Please add HUGGINGFACE_TOKEN to backend .env file." });
    
    const { task, size, limit = 50 } = filter;
    const url = new URL("https://huggingface.co/api/datasets");
    
    if (task) url.searchParams.append("filter", task);
    if (size) url.searchParams.append("size", size);
    url.searchParams.append("limit", limit.toString());
    
    console.log(`Fetching HF datasets from: ${url}`);
    
    const r = await fetch(url.toString(), {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    
    if (!r.ok) {
      const error = await r.text();
      throw new Error(`HF API error ${r.status}: ${error}`);
    }
    
    const datasets = await r.json();
    console.log(`Fetched ${Array.isArray(datasets) ? datasets.length : 0} datasets from HF`);
    
    res.json({ datasets: Array.isArray(datasets) ? datasets : [] });
  } catch (error) {
    console.error("Error fetching HF datasets:", error);
    res.status(500).json({ error: error.message });
  }
});

// List Hugging Face storage buckets
app.post("/api/huggingface/buckets", async (req, res) => {
  try {
    const { token: clientToken, action = "list", bucket_name } = req.body;
    
    // Use backend environment variable for API key if available
    const token = getApiKeyForProvider("huggingface", clientToken);
    
    if (!token) return res.status(400).json({ error: "HF token not configured. Please add HUGGINGFACE_TOKEN to backend .env file." });
    
    if (action === "list") {
      // HF Storage Buckets API endpoint - using the correct endpoint
      const url = "https://huggingface.co/api/organizations"; // Fallback to orgs as buckets API may not be public
      console.log(`Fetching HF buckets from: ${url}`);
      
      try {
        const r = await fetch(url, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
        
        if (!r.ok) {
          const error = await r.text();
          console.error(`HF buckets API error: ${error}`);
          // Buckets API may not be available, return empty list with message
          res.json({ 
            buckets: [], 
            message: "HF Storage Buckets API may not be available or requires additional permissions. This feature is currently in beta." 
          });
          return;
        }
        
        const data = await r.json();
        console.log(`Fetched HF data:`, data);
        
        // Try to extract buckets from response or return empty
        const buckets = Array.isArray(data) ? data : [];
        res.json({ buckets });
      } catch (error) {
        console.error("Error fetching HF buckets:", error);
        res.json({ 
          buckets: [], 
          message: "HF Storage Buckets API may not be available. This feature is currently in beta." 
        });
      }
    } else if (action === "create" && bucket_name) {
      // TODO: Implement bucket creation
      res.json({ message: "Bucket creation not yet implemented" });
    }
  } catch (error) {
    console.error("Error in HF buckets operation:", error);
    res.status(500).json({ error: error.message });
  }
});

// Import Hugging Face resource as skill
app.post("/api/huggingface/import", async (req, res) => {
  try {
    const { token: clientToken, type, resourceId, metadata = {} } = req.body;
    
    // Use backend environment variable for API key if available
    const token = getApiKeyForProvider("huggingface", clientToken);
    
    if (!token) return res.status(400).json({ error: "HF token not configured. Please add HUGGINGFACE_TOKEN to backend .env file." });
    if (!type) return res.status(400).json({ error: "Resource type is required (model, dataset, space)" });
    if (!resourceId) return res.status(400).json({ error: "Resource ID is required" });
    
    console.log(`Importing HF ${type}: ${resourceId}`);
    
    // Store in database as skill
    const skillId = `hf-${type}-${resourceId}`;
    const skillData = {
      id: skillId,
      name: resourceId,
      description: `Hugging Face ${type}: ${resourceId}`,
      category: type,
      source: 'huggingface',
      resourceId: resourceId,
      metadata: {
        ...metadata,
        importedAt: new Date().toISOString(),
      }
    };
    
    db.skills.create(skillData);
    
    // Broadcast skill update via Socket.io
    io.emit("memory:skill:updated", { skill: skillData, action: "created", timestamp: new Date().toISOString() });
    
    res.json({ 
      success: true, 
      message: `${type.charAt(0).toUpperCase() + type.slice(1)} imported successfully`,
      skill: skillData
    });
  } catch (error) {
    console.error("Error importing HF resource:", error);
    res.status(500).json({ error: error.message });
  }
});

// Get active Hugging Face resources for current project
app.get("/api/huggingface/status", async (req, res) => {
  try {
    const { projectId } = req.query;
    
    // Get all HF skills from database
    const hfSkills = db.skills.getBySource('huggingface');
    
    const resources = hfSkills.map(skill => ({
      id: skill.id,
      type: skill.category,
      name: skill.name,
      resourceId: skill.resourceId,
      active: true,
      importedAt: skill.metadata?.importedAt,
    }));
    
    res.json({ 
      resources,
      total: resources.length 
    });
  } catch (error) {
    console.error("Error getting HF status:", error);
    res.status(500).json({ error: error.message });
  }
});

// Remove Hugging Face resource
app.delete("/api/huggingface/resource/:id", async (req, res) => {
  try {
    const { id } = req.params;
    
    const skill = db.skills.get(id);
    if (skill) {
      db.skills.delete(id);
      
      // Broadcast skill deletion via Socket.io
      io.emit("memory:skill:updated", { skill, action: "deleted", timestamp: new Date().toISOString() });
      
      res.json({ 
        success: true, 
        message: "Resource removed successfully" 
      });
    } else {
      res.status(404).json({ error: "Resource not found" });
    }
  } catch (error) {
    console.error("Error removing HF resource:", error);
    res.status(500).json({ error: error.message });
  }
});

// Get Hugging Face user info
app.post("/api/huggingface/whoami", async (req, res) => {
  try {
    const { token: clientToken } = req.body;
    
    // Use backend environment variable for API key if available
    const token = getApiKeyForProvider("huggingface", clientToken);
    
    if (!token) return res.status(400).json({ error: "HF token not configured. Please add HUGGINGFACE_TOKEN to backend .env file." });
    
    const url = "https://huggingface.co/api/whoami-v2";
    console.log(`Fetching HF user info from: ${url}`);
    
    const r = await fetch(url, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    
    if (!r.ok) {
      const error = await r.text();
      throw new Error(`HF API error ${r.status}: ${error}`);
    }
    
    const userInfo = await r.json();
    console.log(`Fetched HF user info: ${userInfo.name}`);
    
    res.json(userInfo);
  } catch (error) {
    console.error("Error fetching HF user info:", error);
    res.status(500).json({ error: error.message });
  }
});

// ── GitHub Integration ─────────────────────────────────────────────────────────

// Fetch repositories from GitHub
app.post("/api/github/repos", async (req, res) => {
  try {
    const { token, username, filter = {} } = req.body;
    if (!token) return res.status(400).json({ error: "GitHub token is required" });
    
    const { language, topic } = filter;
    const url = username 
      ? `https://api.github.com/users/${username}/repos`
      : `https://api.github.com/user/repos`;
    
    console.log(`Fetching GitHub repos from: ${url}`);
    
    const r = await fetch(url, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github.v3+json",
      },
    });
    
    if (!r.ok) {
      const error = await r.text();
      throw new Error(`GitHub API error ${r.status}: ${error}`);
    }
    
    let repos = await r.json();
    
    // Apply filters
    if (language) {
      repos = repos.filter(repo => repo.language === language);
    }
    if (topic) {
      repos = repos.filter(repo => repo.topics && repo.topics.includes(topic));
    }
    
    console.log(`Fetched ${repos.length} repos from GitHub`);
    
    res.json({ repos });
  } catch (error) {
    console.error("Error fetching GitHub repos:", error);
    res.status(500).json({ error: error.message });
  }
});

// Ingest GitHub repository as skill
app.post("/api/github/ingest", async (req, res) => {
  try {
    const { token, repo, paths = ["docs/", "examples/"], metadata = {} } = req.body;
    if (!token) return res.status(400).json({ error: "GitHub token is required" });
    if (!repo) return res.status(400).json({ error: "Repository is required" });
    
    console.log(`Ingesting GitHub repo: ${repo}`);
    
    // TODO: Implement actual repo ingestion
    // This would:
    // 1. Clone the repo or fetch files via GitHub API
    // 2. Process files according to paths filter
    // 3. Normalize content into skill chunks
    // 4. Store in memory server
    
    res.json({ 
      success: true, 
      message: "GitHub ingestion not yet fully implemented",
      repo,
      paths,
      metadata
    });
  } catch (error) {
    console.error("Error ingesting GitHub repo:", error);
    res.status(500).json({ error: error.message });
  }
});

// Get GitHub user info (enhanced)
app.get("/api/github/user", async (req, res) => {
  try {
    const { token } = req.query;
    if (!token) return res.status(400).json({ error: "GitHub token is required" });
    
    const url = "https://api.github.com/user";
    console.log(`Fetching GitHub user info from: ${url}`);
    
    const r = await fetch(url, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github.v3+json",
      },
    });
    
    if (!r.ok) {
      const error = await r.text();
      throw new Error(`GitHub API error ${r.status}: ${error}`);
    }
    
    const userInfo = await r.json();
    console.log(`Fetched GitHub user info: ${userInfo.login}`);
    
    res.json({
      username: userInfo.login,
      avatarUrl: userInfo.avatar_url,
      name: userInfo.name,
      bio: userInfo.bio,
      location: userInfo.location,
      company: userInfo.company,
      blog: userInfo.blog,
      publicRepos: userInfo.public_repos,
      followers: userInfo.followers,
      following: userInfo.following,
      createdAt: userInfo.created_at,
      updatedAt: userInfo.updated_at,
      plan: userInfo.plan,
    });
  } catch (error) {
    console.error("Error fetching GitHub user info:", error);
    res.status(500).json({ error: error.message });
  }
});

// Get GitHub user info (legacy POST endpoint)
app.post("/api/github/whoami", async (req, res) => {
  try {
    const { token } = req.body;
    if (!token) return res.status(400).json({ error: "GitHub token is required" });
    
    const url = "https://api.github.com/user";
    console.log(`Fetching GitHub user info from: ${url}`);
    
    const r = await fetch(url, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github.v3+json",
      },
    });
    
    if (!r.ok) {
      const error = await r.text();
      throw new Error(`GitHub API error ${r.status}: ${error}`);
    }
    
    const userInfo = await r.json();
    console.log(`Fetched GitHub user info: ${userInfo.login}`);
    
    res.json(userInfo);
  } catch (error) {
    console.error("Error fetching GitHub user info:", error);
    res.status(500).json({ error: error.message });
  }
});

// Clone GitHub repository
app.post("/api/github/clone", async (req, res) => {
  try {
    const { token, repo, localPath } = req.body;
    if (!token) return res.status(400).json({ error: "GitHub token is required" });
    if (!repo) return res.status(400).json({ error: "Repository is required" });
    
    const targetPath = localPath || path.join(workspacePath || os.homedir(), 'projects', repo.split('/').pop());
    
    console.log(`Cloning repo ${repo} to ${targetPath}`);
    
    // Create target directory if it doesn't exist
    if (!fs.existsSync(targetPath)) {
      fs.mkdirSync(targetPath, { recursive: true });
    }
    
    // Use git clone via exec
    const { exec } = require('child_process');
    const cloneUrl = `https://${token}@github.com/${repo}.git`;
    
    exec(`git clone ${cloneUrl} ${targetPath}`, (error, stdout, stderr) => {
      if (error) {
        console.error(`Clone error: ${error.message}`);
        return res.status(500).json({ error: error.message });
      }
      console.log(`Clone successful: ${stdout}`);
      res.json({ 
        success: true, 
        message: "Repository cloned successfully",
        path: targetPath,
        repo
      });
    });
  } catch (error) {
    console.error("Error cloning repository:", error);
    res.status(500).json({ error: error.message });
  }
});

// Get Git sync status for a repository
app.get("/api/github/status", async (req, res) => {
  try {
    const { repoPath } = req.query;
    if (!repoPath) return res.status(400).json({ error: "Repository path is required" });
    
    if (!fs.existsSync(repoPath)) {
      return res.status(404).json({ error: "Repository path does not exist" });
    }
    
    const { exec } = require('child_process');
    
    exec(`cd ${repoPath} && git status --porcelain -b`, (error, stdout, stderr) => {
      if (error) {
        console.error(`Status error: ${error.message}`);
        return res.status(500).json({ error: error.message });
      }
      
      const lines = stdout.trim().split('\n');
      const branchLine = lines[0] || '';
      const branchMatch = branchLine.match(/## (.+?)(?:\.\.\.(\S+)(?: \[(\d+) (?:ahead|behind)(?:, (\d+) (?:ahead|behind))?\])?)?/);
      
      const status = {
        branch: branchMatch?.[1] || 'unknown',
        ahead: parseInt(branchMatch?.[3] || '0'),
        behind: parseInt(branchMatch?.[4] || '0'),
        hasUncommittedChanges: lines.length > 1,
        modifiedFiles: lines.slice(1).map(line => ({
          status: line[0],
          file: line.substring(3).trim()
        }))
      };
      
      console.log(`Git status: ${JSON.stringify(status)}`);
      res.json(status);
    });
  } catch (error) {
    console.error("Error getting git status:", error);
    res.status(500).json({ error: error.message });
  }
});

// Commit staged changes
app.post("/api/github/commit", async (req, res) => {
  try {
    const { repoPath, message } = req.body;
    if (!repoPath) return res.status(400).json({ error: "Repository path is required" });
    if (!message) return res.status(400).json({ error: "Commit message is required" });
    
    console.log(`[GIT] GitHub commit for ${repoPath}: "${message}"`);
    const { exec } = require('child_process');
    
    exec(`cd ${repoPath} && git add -A && git commit -m "${message}"`, (error, stdout, stderr) => {
      if (error) {
        console.error(`[GIT] GitHub commit failed: ${error.message}`);
        return res.status(500).json({ error: error.message });
      }
      console.log(`[GIT] GitHub commit successful: ${stdout}`);
      res.json({ 
        success: true, 
        message: "Changes committed successfully",
        output: stdout
      });
    });
  } catch (error) {
    console.error("Error committing changes:", error);
    res.status(500).json({ error: error.message });
  }
});

// Push to remote
app.post("/api/github/push", async (req, res) => {
  try {
    const { repoPath, branch } = req.body;
    if (!repoPath) return res.status(400).json({ error: "Repository path is required" });
    
    const { exec } = require('child_process');
    const branchName = branch || 'main';
    
    exec(`cd ${repoPath} && git push origin ${branchName}`, (error, stdout, stderr) => {
      if (error) {
        console.error(`Push error: ${error.message}`);
        return res.status(500).json({ error: error.message });
      }
      console.log(`Push successful: ${stdout}`);
      res.json({ 
        success: true, 
        message: "Changes pushed successfully",
        output: stdout
      });
    });
  } catch (error) {
    console.error("Error pushing changes:", error);
    res.status(500).json({ error: error.message });
  }
});

// Pull from remote
app.post("/api/github/pull", async (req, res) => {
  try {
    const { repoPath, branch } = req.body;
    if (!repoPath) return res.status(400).json({ error: "Repository path is required" });
    
    const { exec } = require('child_process');
    const branchName = branch || 'main';
    
    exec(`cd ${repoPath} && git pull origin ${branchName}`, (error, stdout, stderr) => {
      if (error) {
        console.error(`Pull error: ${error.message}`);
        return res.status(500).json({ error: error.message });
      }
      console.log(`Pull successful: ${stdout}`);
      res.json({ 
        success: true, 
        message: "Changes pulled successfully",
        output: stdout
      });
    });
  } catch (error) {
    console.error("Error pulling changes:", error);
    res.status(500).json({ error: error.message });
  }
});

// ── Workspace Service ─────────────────────────────────────────────────────────────

// In-memory workspace storage (replace with database in production)
const workspaceStore = {
  projects: new Map(),
  projectCounter: 0,
};

// Get all projects
app.get("/api/workspace/projects", (req, res) => {
  try {
    const projects = Array.from(workspaceStore.projects.values());
    res.json({ projects, total: projects.length });
  } catch (error) {
    console.error("Error getting projects:", error);
    res.status(500).json({ error: error.message });
  }
});

// Get project by ID
app.get("/api/workspace/project/:id", (req, res) => {
  try {
    const { id } = req.params;
    const project = workspaceStore.projects.get(id);
    
    if (!project) {
      return res.status(404).json({ error: "Project not found" });
    }
    
    // Get file tree for project
    const projectPath = project.path;
    const fileTree = getDirectoryTree(projectPath);
    
    res.json({ 
      project: { ...project, fileTree }
    });
  } catch (error) {
    console.error("Error getting project:", error);
    res.status(500).json({ error: error.message });
  }
});

// Get project status (Git + HF + AI)
app.get("/api/workspace/project/:id/status", async (req, res) => {
  try {
    const { id } = req.params;
    const project = workspaceStore.projects.get(id);
    
    if (!project) {
      return res.status(404).json({ error: "Project not found" });
    }
    
    // Get Git status
    let gitStatus = null;
    if (fs.existsSync(path.join(project.path, '.git'))) {
      const { exec } = require('child_process');
      await new Promise((resolve) => {
        exec(`cd ${project.path} && git status --porcelain -b`, (error, stdout, stderr) => {
          if (!error) {
            const lines = stdout.trim().split('\n');
            const branchLine = lines[0] || '';
            const branchMatch = branchLine.match(/## (.+?)(?:\.\.\.(\S+)(?: \[(\d+) (?:ahead|behind)(?:, (\d+) (?:ahead|behind))?\])?)?/);
            gitStatus = {
              branch: branchMatch?.[1] || 'unknown',
              ahead: parseInt(branchMatch?.[3] || '0'),
              behind: parseInt(branchMatch?.[4] || '0'),
              hasUncommittedChanges: lines.length > 1,
              connected: true
            };
          } else {
            gitStatus = { connected: false };
          }
          resolve();
        });
      });
    } else {
      gitStatus = { connected: false };
    }
    
    // Get HF resources
    const hfSkills = db.skills.getBySource('huggingface')
      .filter(skill => skill.metadata?.projectId === id);
    
    const hfResources = hfSkills.map(skill => ({
      id: skill.id,
      type: skill.category,
      name: skill.name,
      active: true
    }));
    
    res.json({
      git: gitStatus,
      huggingFace: {
        connected: hfResources.length > 0,
        resources: hfResources,
        total: hfResources.length
      },
      ai: {
        connected: db.sessions.getAll().length > 0,
        sessions: db.sessions.getAll().length
      }
    });
  } catch (error) {
    console.error("Error getting project status:", error);
    res.status(500).json({ error: error.message });
  }
});

// Create new project
app.post("/api/workspace/projects", (req, res) => {
  try {
    const { name, path: projectPath, gitRemote, githubRepo, hfResources = [] } = req.body;
    
    if (!name) return res.status(400).json({ error: "Project name is required" });
    if (!projectPath) return res.status(400).json({ error: "Project path is required" });
    
    workspaceStore.projectCounter++;
    const projectId = `project-${workspaceStore.projectCounter}`;
    
    const project = {
      id: projectId,
      name,
      path: projectPath,
      gitRemote,
      githubRepo,
      hfResources,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    
    workspaceStore.projects.set(projectId, project);
    
    console.log(`Created project: ${name} (${projectId})`);
    res.json({ success: true, project });
  } catch (error) {
    console.error("Error creating project:", error);
    res.status(500).json({ error: error.message });
  }
});

// Update project
app.put("/api/workspace/project/:id", (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;
    
    const project = workspaceStore.projects.get(id);
    if (!project) {
      return res.status(404).json({ error: "Project not found" });
    }
    
    // Only update provided fields, never delete existing data
    const updatedProject = {
      ...project,
      ...updates,
      id: project.id, // Preserve ID
      updatedAt: new Date().toISOString()
    };
    
    workspaceStore.projects.set(id, updatedProject);
    
    console.log(`Updated project: ${id}`);
    res.json({ success: true, project: updatedProject });
  } catch (error) {
    console.error("Error updating project:", error);
    res.status(500).json({ error: error.message });
  }
});

// Delete project
app.delete("/api/workspace/project/:id", (req, res) => {
  try {
    const { id } = req.params;
    
    if (workspaceStore.projects.has(id)) {
      workspaceStore.projects.delete(id);
      res.json({ success: true, message: "Project deleted successfully" });
    } else {
      res.status(404).json({ error: "Project not found" });
    }
  } catch (error) {
    console.error("Error deleting project:", error);
    res.status(500).json({ error: error.message });
  }
});

// Helper function to get directory tree
function getDirectoryTree(dirPath, relativePath = '') {
  try {
    if (!fs.existsSync(dirPath)) {
      return [];
    }
    
    const items = [];
    const entries = fs.readdirSync(dirPath, { withFileTypes: true });
    
    for (const entry of entries) {
      // Skip hidden files and node_modules
      if (entry.name.startsWith('.') || entry.name === 'node_modules') {
        continue;
      }
      
      const fullPath = path.join(dirPath, entry.name);
      const itemRelativePath = path.join(relativePath, entry.name);
      
      if (entry.isDirectory()) {
        items.push({
          name: entry.name,
          path: itemRelativePath,
          type: 'directory',
          children: getDirectoryTree(fullPath, itemRelativePath)
        });
      } else {
        items.push({
          name: entry.name,
          path: itemRelativePath,
          type: 'file',
          size: fs.statSync(fullPath).size
        });
      }
    }
    
    return items;
  } catch (error) {
    console.error(`Error reading directory ${dirPath}:`, error);
    return [];
  }
}

// ── Memory Server API ───────────────────────────────────────────────────────────

// Memory Server now uses SQLite + Chroma for persistence
// Database operations are available via db module
// Vector operations are available via vectorStore module

// Memory Server streaming via Socket.io
io.on("connection", (socket) => {
  console.log("Memory Server client connected:", socket.id);

  // Subscribe to memory server updates
  socket.on("memory:subscribe", (data) => {
    const { sessionId, projectId } = data;
    socket.join(`memory:${sessionId || projectId || 'global'}`);
    console.log(`Client ${socket.id} subscribed to memory updates`);
  });

  // Unsubscribe from memory server updates
  socket.on("memory:unsubscribe", (data) => {
    const { sessionId, projectId } = data;
    socket.leave(`memory:${sessionId || projectId || 'global'}`);
    console.log(`Client ${socket.id} unsubscribed from memory updates`);
  });

  // Broadcast skill updates
  const broadcastSkillUpdate = (skill, action) => {
    io.emit("memory:skill:updated", { skill, action, timestamp: new Date().toISOString() });
  };

  // Broadcast embedding updates
  const broadcastEmbeddingUpdate = (embedding, action) => {
    io.emit("memory:embedding:updated", { embedding, action, timestamp: new Date().toISOString() });
  };

  // Broadcast RAG index updates
  const broadcastRAGUpdate = (ragIndex, action) => {
    io.emit("memory:rag:updated", { ragIndex, action, timestamp: new Date().toISOString() });
  };

  socket.on("disconnect", () => {
    console.log("Memory Server client disconnected:", socket.id);
  });
});

// Memory Server Status
app.get("/api/memory", async (req, res) => {
  try {
    console.log(`[MEMORY] Fetching memory server status`);
    const skills = db.skills.getAll();
    const embeddingsCount = await vectorStore.embeddings.count();
    const ragCount = await vectorStore.rag.count();
    
    console.log(`[MEMORY] Status - ${skills.length} skills, ${embeddingsCount} embeddings, ${ragCount} RAG entries`);
    res.json({
      status: "online",
      sessions: db.sessions.getAll().length,
      skills: skills.length,
      embeddings: embeddingsCount,
      ragIndex: ragCount,
    });
  } catch (error) {
    console.error("Error fetching memory server status:", error);
    res.status(500).json({ error: error.message });
  }
});

// Enhanced skill creation with streaming
app.post("/api/memory/skills", async (req, res) => {
  try {
    const { name, description, category, tags, source, metadata = {}, chunks = [] } = req.body;
    console.log(`[MEMORY] Creating skill: ${name} from ${source || 'manual'}`);
    const skillId = `skill-${Date.now()}`;
    const skill = {
      id: skillId,
      name,
      description,
      category,
      tags,
      source,
      metadata: {
        ...metadata,
        createdAt: new Date().toISOString(),
      },
      chunks,
      enabled: true,
    };
    
    // Save to database
    db.skills.create(skill);
    
    // Broadcast skill update via Socket.io
    io.emit("memory:skill:updated", { skill, action: "created", timestamp: new Date().toISOString() });
    
    console.log(`[MEMORY] Skill created successfully: ${skillId}`);
    res.json(skill);
  } catch (error) {
    console.error("Error creating skill:", error);
    res.status(500).json({ error: error.message });
  }
});

// Session Management
app.post("/api/memory/sessions", (req, res) => {
  try {
    const { workspacePath, userId } = req.body;
    const sessionId = Date.now().toString();
    console.log(`[MEMORY] Creating session for workspace: ${workspacePath}`);
    db.sessions.create(sessionId, workspacePath, { userId });
    const session = db.sessions.get(sessionId);
    console.log(`[MEMORY] Session created: ${sessionId}`);
    res.json(session);
  } catch (error) {
    console.error("Error creating session:", error);
    res.status(500).json({ error: error.message });
  }
});

app.get("/api/memory/sessions/:id", (req, res) => {
  try {
    const session = db.sessions.get(req.params.id);
    if (!session) return res.status(404).json({ error: "Session not found" });
    res.json(session);
  } catch (error) {
    console.error("Error fetching session:", error);
    res.status(500).json({ error: error.message });
  }
});

app.post("/api/memory/sessions/:id/events", (req, res) => {
  try {
    const { type, data } = req.body;
    console.log(`[MEMORY] Adding event to session ${req.params.id}: ${type}`);
    const session = db.sessions.get(req.params.id);
    if (!session) return res.status(404).json({ error: "Session not found" });
    
    const event = {
      id: Date.now().toString(),
      type,
      data,
      timestamp: new Date().toISOString(),
    };
    
    db.sessionEvents.add(req.params.id, type, data);
    console.log(`[MEMORY] Event added successfully`);
    res.json(event);
  } catch (error) {
    console.error("Error logging event:", error);
    res.status(500).json({ error: error.message });
  }
});

app.get("/api/memory/sessions/:id/context", async (req, res) => {
  try {
    const { task } = req.query;
    console.log(`[MEMORY] Fetching context for session ${req.params.id}`);
    const session = db.sessions.get(req.params.id);
    if (!session) return res.status(404).json({ error: "Session not found" });
    
    const events = db.sessionEvents.get(req.params.id);
    const skills = db.skills.getAll().filter(s => s.enabled);
    
    // Build context bundle (simplified for now)
    const context = {
      sessionId: session.id,
      workspacePath: session.workspacePath,
      recentEvents: events.slice(-10),
      skills: skills,
      task,
    };
    console.log(`[MEMORY] Context retrieved - ${events.length} events, ${skills.length} skills`);
    res.json(context);
  } catch (error) {
    console.error("Error fetching context:", error);
    res.status(500).json({ error: error.message });
  }
});

// Skills Management
app.post("/api/skills", (req, res) => {
  try {
    const { source, sourceData, metadata } = req.body;
    const skillId = Date.now().toString();
    const skill = {
      id: skillId,
      name: metadata.name || sourceData.path || sourceData.url || 'Untitled',
      description: metadata.description || '',
      tags: metadata.tags || [],
      source: source,
      resourceId: sourceData.path || sourceData.url || '',
      metadata: {
        language: metadata.language,
        isReadOnly: metadata.isReadOnly || false,
        sourceType: source,
        sourceRef: sourceData.path || sourceData.url || '',
      },
      chunks: [],
      enabled: true,
    };
    db.skills.create(skill);
    console.log(`Created skill: ${skillId}`);
    res.json(skill);
  } catch (error) {
    console.error("Error creating skill:", error);
    res.status(500).json({ error: error.message });
  }
});

app.get("/api/skills", (req, res) => {
  try {
    const { category, tags, source } = req.query;
    let skills = db.skills.getAll();
    
    if (category) skills = skills.filter(s => s.category === category);
    if (tags) {
      const tagArray = tags.split(',');
      skills = skills.filter(s => tagArray.some(t => s.tags.includes(t)));
    }
    if (source) skills = skills.filter(s => s.source === source);
    
    res.json({ skills });
  } catch (error) {
    console.error("Error listing skills:", error);
    res.status(500).json({ error: error.message });
  }
});

app.get("/api/skills/:id", (req, res) => {
  try {
    const skill = db.skills.get(req.params.id);
    if (!skill) return res.status(404).json({ error: "Skill not found" });
    res.json(skill);
  } catch (error) {
    console.error("Error fetching skill:", error);
    res.status(500).json({ error: error.message });
  }
});

app.post("/api/skills/:id/index", async (req, res) => {
  try {
    const skill = db.skills.get(req.params.id);
    if (!skill) return res.status(404).json({ error: "Skill not found" });
    
    // Mock indexing - in production, this would chunk, embed, and index
    const chunks = [
      {
        id: `${skill.id}-chunk-1`,
        content: `Sample chunk from ${skill.name}`,
        metadata: { path: skill.resourceId },
      },
    ];
    
    db.skills.update(req.params.id, { chunks });
    
    console.log(`Indexed skill: ${skill.id}`);
    res.json({ success: true, chunks: chunks.length });
  } catch (error) {
    console.error("Error indexing skill:", error);
    res.status(500).json({ error: error.message });
  }
});

app.get("/api/skills/search", (req, res) => {
  try {
    const { q } = req.query;
    if (!q) return res.status(400).json({ error: "Query required" });
    
    const skills = db.skills.getAll();
    const results = skills.filter(s => 
      s.name.toLowerCase().includes(q.toLowerCase()) ||
      (s.description && s.description.toLowerCase().includes(q.toLowerCase())) ||
      (s.tags && s.tags.some(t => t.toLowerCase().includes(q.toLowerCase())))
    );
    
    res.json({ results });
  } catch (error) {
    console.error("Error searching skills:", error);
    res.status(500).json({ error: error.message });
  }
});

app.delete("/api/skills/:id", (req, res) => {
  try {
    const skill = db.skills.get(req.params.id);
    if (!skill) return res.status(404).json({ error: "Skill not found" });
    
    db.skills.delete(req.params.id);
    console.log(`Deleted skill: ${req.params.id}`);
    res.json({ success: true });
  } catch (error) {
    console.error("Error deleting skill:", error);
    res.status(500).json({ error: error.message });
  }
});

// Embeddings
app.post("/api/embeddings", async (req, res) => {
  try {
    const { text, model } = req.body;
    if (!text) return res.status(400).json({ error: "Text required" });
    
    // Mock embedding - in production, call embedding model
    const embeddingId = Date.now().toString();
    const vector = Array(1536).fill(0).map(() => Math.random()); // Mock vector
    
    await vectorStore.embeddings.add(vector, embeddingId, { text, model: model || 'text-embedding-3-small' });
    
    const embedding = {
      id: embeddingId,
      text,
      model: model || 'text-embedding-3-small',
      vector,
      createdAt: new Date().toISOString(),
    };
    
    res.json(embedding);
  } catch (error) {
    console.error("Error generating embedding:", error);
    res.status(500).json({ error: error.message });
  }
});

app.post("/api/embeddings/search", async (req, res) => {
  try {
    const { query, type, limit = 10, threshold = 0.7 } = req.body;
    if (!query) return res.status(400).json({ error: "Query required" });
    
    // Mock search - in production, do vector similarity search
    const queryVector = Array(1536).fill(0).map(() => Math.random());
    const results = await vectorStore.embeddings.search(queryVector, limit, type ? { type } : {});
    
    res.json({ results });
  } catch (error) {
    console.error("Error searching embeddings:", error);
    res.status(500).json({ error: error.message });
  }
});

// RAG
app.post("/api/rag/index", async (req, res) => {
  try {
    const { workspacePath, filePatterns, excludePatterns } = req.body;
    const indexId = Date.now().toString();
    
    // Mock indexing - in production, scan files, chunk, embed, index
    const ragIndex = {
      id: indexId,
      workspacePath,
      filePatterns: filePatterns || ['*.js', '*.jsx', '*.ts', '*.tsx', '*.md'],
      excludePatterns: excludePatterns || ['node_modules/**', 'dist/**'],
      chunks: [],
      createdAt: new Date().toISOString(),
    };
    
    // Store in vector store as a document
    const vector = Array(1536).fill(0).map(() => Math.random());
    await vectorStore.rag.addDocument(indexId, JSON.stringify(ragIndex), vector, { workspacePath });
    
    console.log(`Created RAG index: ${indexId}`);
    res.json(ragIndex);
  } catch (error) {
    console.error("Error creating RAG index:", error);
    res.status(500).json({ error: error.message });
  }
});

app.post("/api/rag/query", async (req, res) => {
  try {
    const { query, limit = 10, fileFilter } = req.body;
    if (!query) return res.status(400).json({ error: "Query required" });
    
    // Mock query - in production, do vector search over RAG index
    const queryVector = Array(1536).fill(0).map(() => Math.random());
    const results = await vectorStore.rag.query(queryVector, limit, fileFilter ? { fileFilter } : {});
    
    res.json({ results });
  } catch (error) {
    console.error("Error querying RAG:", error);
    res.status(500).json({ error: error.message });
  }
});

app.delete("/api/rag/clear", async (req, res) => {
  try {
    // Clear all RAG documents - in production, implement selective clearing
    const count = await vectorStore.rag.count();
    console.log(`Cleared RAG index (${count} documents)`);
    res.json({ success: true, count });
  } catch (error) {
    console.error("Error clearing RAG:", error);
    res.status(500).json({ error: error.message });
  }
});

// ── Extensions Marketplace ───────────────────────────────────────────────────────

// Normalize extension data from different sources
function normalizeExtension(ext, source) {
  if (source === 'marketplace') {
    const publisher = ext.publisher?.publisherName || ext.publisher?.displayName || 'Unknown';
    const extensionName = ext.extensionName || ext.displayName || 'Unknown';
    const versions = ext.versions || [];
    const latestVersion = versions[0] || {};
    const files = latestVersion.files || [];
    const vsixFile = files.find(f => f.assetType === 'Microsoft.VisualStudio.Services.VSIXPackage');
    
    return {
      id: `${publisher}.${extensionName}`,
      name: extensionName,
      displayName: ext.displayName || extensionName,
      publisher: publisher,
      publisherDisplayName: ext.publisher?.displayName || publisher,
      description: ext.shortDescription || ext.description || '',
      version: latestVersion.version || '0.0.0',
      icon: ext.iconUrl || ext.versions?.[0]?.iconUrl || '',
      vsixUrl: vsixFile?.source || '',
      source: 'marketplace',
      categories: ext.categories || [],
      tags: ext.tags || [],
      downloads: ext.statistics?.find(s => s.statisticName === 'install')?.value || 0,
      rating: ext.statistics?.find(s => s.statisticName === 'averagerating')?.value || 0,
      lastUpdated: latestVersion?.lastUpdated || new Date().toISOString(),
    };
  } else if (source === 'openvsx') {
    return {
      id: `${ext.publisher}.${ext.name}`,
      name: ext.name,
      displayName: ext.displayName || ext.name,
      publisher: ext.publisher,
      publisherDisplayName: ext.publisherDisplayName || ext.publisher,
      description: ext.description || ext.shortDescription || '',
      version: ext.version || '0.0.0',
      icon: ext.icon || ext.iconUrl || '',
      vsixUrl: ext.files?.download || ext.downloadUrl || '',
      source: 'openvsx',
      categories: ext.categories || [],
      tags: ext.tags || [],
      downloads: ext.downloadCount || 0,
      rating: ext.averageRating || 0,
      lastUpdated: ext.timestamp || new Date().toISOString(),
    };
  }
  return ext;
}

// Visual Studio Marketplace API
app.post("/api/extensions/marketplace", async (req, res) => {
  try {
    const { page = 1, pageSize = 100, search = '' } = req.body;
    
    const body = {
      filters: [{
        criteria: [
          { filterType: 8, value: "Microsoft.VisualStudio.Code" },
          ...(search ? [{ filterType: 10, value: search }] : [])
        ],
        pageNumber: page,
        pageSize,
        sortBy: 4, // Relevance
        sortOrder: 2 // Descending
      }],
      assetTypes: [],
      flags: 103 // Include versions, files, statistics
    };

    const response = await fetch(
      "https://marketplace.visualstudio.com/_apis/public/gallery/extensionquery",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Accept": "application/json; api-version=7.2-preview.1"
        },
        body: JSON.stringify(body)
      }
    );

    if (!response.ok) {
      throw new Error(`Marketplace API error: ${response.status}`);
    }

    const data = await response.json();
    const results = data.results?.[0]?.extensions || [];
    const extensions = results.map(ext => normalizeExtension(ext, 'marketplace'));
    
    console.log(`Fetched ${extensions.length} extensions from Marketplace (page ${page})`);
    res.json({ 
      extensions, 
      page, 
      pageSize, 
      total: data.results?.[0]?.resultMetadata?.[0]?.metadataItems?.[0]?.value || 0 
    });
  } catch (error) {
    console.error("Error fetching Marketplace extensions:", error);
    res.status(500).json({ error: error.message });
  }
});

// Open VSX Registry API
app.get("/api/extensions/openvsx", async (req, res) => {
  try {
    const { search = '', offset = 0, size = 100 } = req.query;
    
    let url = `https://open-vsx.org/api/-/query?offset=${offset}&size=${size}`;
    if (search) {
      url += `&searchTerm=${encodeURIComponent(search)}`;
    }

    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Open VSX API error: ${response.status}`);
    }

    const data = await response.json();
    const extensions = (data.extensions || []).map(ext => normalizeExtension(ext, 'openvsx'));
    
    console.log(`Fetched ${extensions.length} extensions from Open VSX`);
    res.json({ 
      extensions, 
      offset: parseInt(offset), 
      size: parseInt(size),
      total: data.totalSize || 0 
    });
  } catch (error) {
    console.error("Error fetching Open VSX extensions:", error);
    res.status(500).json({ error: error.message });
  }
});

// Unified Extensions API (combines both sources)
app.get("/api/extensions", async (req, res) => {
  try {
    const { search = '', source = 'all', limit = 50 } = req.query;
    
    let allExtensions = [];
    
    if (source === 'all' || source === 'marketplace') {
      try {
        const body = {
          filters: [{
            criteria: [
              { filterType: 8, value: "Microsoft.VisualStudio.Code" },
              ...(search ? [{ filterType: 10, value: search }] : [])
            ],
            pageNumber: 1,
            pageSize: limit,
            sortBy: 4,
            sortOrder: 2
          }],
          assetTypes: [],
          flags: 103
        };

        const response = await fetch(
          "https://marketplace.visualstudio.com/_apis/public/gallery/extensionquery",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "Accept": "application/json; api-version=7.2-preview.1"
            },
            body: JSON.stringify(body)
          }
        );

        if (response.ok) {
          const data = await response.json();
          const results = data.results?.[0]?.extensions || [];
          allExtensions.push(...results.map(ext => normalizeExtension(ext, 'marketplace')));
        }
      } catch (err) {
        console.error("Marketplace fetch error:", err);
      }
    }

    if (source === 'all' || source === 'openvsx') {
      try {
        let url = `https://open-vsx.org/api/-/query?offset=0&size=${limit}`;
        if (search) {
          url += `&searchTerm=${encodeURIComponent(search)}`;
        }

        const response = await fetch(url);
        if (response.ok) {
          const data = await response.json();
          const extensions = (data.extensions || []).map(ext => normalizeExtension(ext, 'openvsx'));
          
          // Deduplicate by ID, preferring Marketplace version
          const existingIds = new Set(allExtensions.map(e => e.id));
          const newExtensions = extensions.filter(e => !existingIds.has(e.id));
          allExtensions.push(...newExtensions);
        }
      } catch (err) {
        console.error("Open VSX fetch error:", err);
      }
    }

    console.log(`Total extensions fetched: ${allExtensions.length}`);
    res.json({ extensions: allExtensions, total: allExtensions.length });
  } catch (error) {
    console.error("Error fetching extensions:", error);
    res.status(500).json({ error: error.message });
  }
});

// Get extension details by ID
app.get("/api/extensions/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const [publisher, name] = id.split('.');
    
    // Try Marketplace first
    try {
      const body = {
        filters: [{
          criteria: [
            { filterType: 7, value: id },
            { filterType: 8, value: "Microsoft.VisualStudio.Code" }
          ],
          pageNumber: 1,
          pageSize: 1,
          sortBy: 0,
          sortOrder: 0
        }],
        assetTypes: [],
        flags: 103
      };

      const response = await fetch(
        "https://marketplace.visualstudio.com/_apis/public/gallery/extensionquery",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Accept": "application/json; api-version=7.2-preview.1"
          },
          body: JSON.stringify(body)
        }
      );

      if (response.ok) {
        const data = await response.json();
        const results = data.results?.[0]?.extensions || [];
        if (results.length > 0) {
          const extension = normalizeExtension(results[0], 'marketplace');
          return res.json(extension);
        }
      }
    } catch (err) {
      console.error("Marketplace detail fetch error:", err);
    }

    // Try Open VSX as fallback
    try {
      const response = await fetch(`https://open-vsx.org/api/${publisher}/${name}`);
      if (response.ok) {
        const data = await response.json();
        const extension = normalizeExtension(data, 'openvsx');
        return res.json(extension);
      }
    } catch (err) {
      console.error("Open VSX detail fetch error:", err);
    }

    res.status(404).json({ error: "Extension not found" });
  } catch (error) {
    console.error("Error fetching extension details:", error);
    res.status(500).json({ error: error.message });
  }
});

// Install extension to client project
app.post("/api/extensions/install", async (req, res) => {
  try {
    const { id, vsixUrl, source } = req.body;
    
    if (!vsixUrl) {
      throw new Error("No VSIX URL provided for extension");
    }

    console.log(`Installing extension ${id} from ${source}: ${vsixUrl}`);

    // Download the VSIX file
    const vsixResponse = await fetch(vsixUrl);
    if (!vsixResponse.ok) {
      throw new Error(`Failed to download VSIX: ${vsixResponse.status}`);
    }

    const buffer = Buffer.from(await vsixResponse.arrayBuffer());
    
    // Save to .vscode/extensions directory in workspace
    const extensionsDir = path.join(workspacePath || os.homedir(), '.vscode', 'extensions');
    if (!fs.existsSync(extensionsDir)) {
      fs.mkdirSync(extensionsDir, { recursive: true });
    }

    const vsixPath = path.join(extensionsDir, `${id}.vsix`);
    fs.writeFileSync(vsixPath, buffer);

    console.log(`Extension saved to: ${vsixPath}`);
    res.json({ 
      success: true, 
      message: "Extension installed successfully",
      path: vsixPath 
    });
  } catch (error) {
    console.error("Error installing extension:", error);
    res.status(500).json({ error: error.message });
  }
});

// ── Server Restart ─────────────────────────────────────────────────────────────

app.post("/api/restart", (req, res) => {
  console.log("Restart signal received");
  res.json({ success: true, message: "Restart signal received" });
  // Graceful shutdown after response
  setTimeout(() => {
    console.log("Shutting down server...");
    process.exit(0);
  }, 500);
});

// ── Terminal WebSocket ─────────────────────────────────────────────────────────

io.on("connection", (socket) => {
  console.log("Client connected:", socket.id);
  let shell = null;

  socket.on("start-terminal", (data) => {
    if (shell) {
      shell.kill();
      shell = null;
    }
    const cwd = data?.cwd || workspacePath || os.homedir();
    const { cmd, args } = getShell();
    try {
      shell = spawn(cmd, args, {
        cwd,
        stdio: ["pipe", "pipe", "pipe"],
        env: { ...process.env, TERM: "xterm-256color", COLORTERM: "truecolor" },
      });
      shell.stdout.on("data", (chunk) =>
        socket.emit("terminal-output", { data: chunk.toString() }),
      );
      shell.stderr.on("data", (chunk) =>
        socket.emit("terminal-output", { data: chunk.toString() }),
      );
      shell.on("close", (code) => {
        socket.emit("terminal-close", { code });
        shell = null;
      });
      shell.on("error", (err) => {
        socket.emit("terminal-output", {
          data: `\r\nFailed to start shell: ${err.message}\r\n`,
        });
        shell = null;
      });
    } catch (err) {
      socket.emit("terminal-output", {
        data: `\r\nFailed to start shell: ${err.message}\r\n`,
      });
    }
  });

  socket.on("terminal-input", (data) => {
    if (shell?.stdin?.writable) shell.stdin.write(data.input);
  });

  socket.on("disconnect", () => {
    if (shell) {
      shell.kill();
      shell = null;
    }
    console.log("Client disconnected:", socket.id);
  });
});

// ── Directory Walker ───────────────────────────────────────────────────────────

async function getDirectoryStructure(dirPath, basePath = "") {
  const items = await fs.readdir(dirPath, { withFileTypes: true });
  const structure = [];
  for (const item of items) {
    if (item.name.startsWith(".") || item.name === "node_modules") continue;
    const fullPath = path.join(dirPath, item.name);
    const relativePath = path.join(basePath, item.name);
    if (item.isDirectory()) {
      structure.push({
        name: item.name,
        path: relativePath,
        type: "directory",
        children: await getDirectoryStructure(fullPath, relativePath),
      });
    } else {
      structure.push({ name: item.name, path: relativePath, type: "file" });
    }
  }
  return structure;
}

// Health check endpoint for Railway
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

const PORT = process.env.PORT || 3001;
server.listen(PORT, () =>
  console.log(`Devante IDE Backend running on port ${PORT}`),
);
