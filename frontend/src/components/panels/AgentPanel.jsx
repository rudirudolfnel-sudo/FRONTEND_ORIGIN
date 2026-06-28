import React, { useState } from 'react';
import { MessageSquare, ListChecks, ScrollText, Gauge, Upload, Copy, Trash2, Archive, GitCompare, Wand2, Code, Eye, Brain, Plus, Search, Trash } from 'lucide-react';
import ChatPanel from '../ChatPanel';

const TABS = [
  { id: 'chat',    label: 'Chat',    Icon: MessageSquare },
  { id: 'agent',   label: 'Plan',    Icon: ListChecks    },
  { id: 'code',    label: 'Code',    Icon: Code          },
  { id: 'skills',  label: 'Skills',  Icon: Brain         },
  { id: 'review',  label: 'Review',  Icon: Eye           },
  { id: 'logs',    label: 'Logs',    Icon: ScrollText    },
  { id: 'tokens',  label: 'Tokens',  Icon: Gauge         },
];

// ─── Agent Plan View ─────────────────────────────────────────────────────────

function AgentPlanView({ theme, tasks, setTasks, isRunning, onStateChange, setToolCallLogs, setTokenUsage, selectedModel, setSelectedModel }) {
  const [newTask, setNewTask] = useState('');
  const [showUploadMenu, setShowUploadMenu] = useState(false);
  const fileInputRef = React.useRef(null);

  // Dynamic model options
  const buildModelOptions = () => {
    const SETTINGS_KEY = "devante-settings";
    const getSettings = () => {
      try {
        const raw = localStorage.getItem(SETTINGS_KEY);
        return raw ? JSON.parse(raw) : {};
      } catch {
        return {};
      }
    };
    
    const settings = getSettings();
    const base = [
      { value: "gpt-4", label: "GPT-4" },
      { value: "gpt-3.5-turbo", label: "GPT-3.5 Turbo" },
      { value: "claude-3", label: "Claude 3.5 Sonnet" },
      { value: "gemini-pro", label: "Gemini Pro" },
    ];
    const nvidiaModels = (settings?.nvidia?.models || []).map((m) => ({
      value: m,
      label: `[Nvidia] ${m}`,
    }));
    const hfModels = (settings?.models?.activeModels || []).map((m) => ({
      value: m,
      label: `[HF] ${m}`,
    }));
    return [...base, ...nvidiaModels, ...hfModels];
  };

  const modelOptions = buildModelOptions();

  const handleAddTask = () => {
    if (!newTask.trim()) return;
    console.log('Adding task:', newTask.trim());
    setTasks(prev => [...prev, {
      id: Date.now(),
      title: newTask.trim(),
      status: 'pending',
      detail: '',
    }]);
    setNewTask('');
  };

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      setTasks(prev => [...prev, {
        id: Date.now(),
        title: `📎 ${file.name}`,
        status: 'pending',
        detail: `File uploaded: ${file.name} (${(file.size / 1024).toFixed(1)} KB)`,
      }]);
      setShowUploadMenu(false);
    }
  };

  const handleRunPlan = async () => {
    console.log('Run Plan clicked, tasks:', tasks.length);
    if (tasks.length === 0) {
      console.log('No tasks to run');
      return;
    }
    console.log('Starting plan execution...');
    onStateChange(true);
    
    const SETTINGS_KEY = "devante-settings";
    const getSettings = () => {
      try {
        const raw = localStorage.getItem(SETTINGS_KEY);
        return raw ? JSON.parse(raw) : {};
      } catch {
        return {};
      }
    };

    const settings = getSettings();
    const model = selectedModel || settings.modelPriorities?.planning || 'gpt-4';
    
    for (let i = 0; i < tasks.length; i++) {
      setTasks(prev => prev.map((t, idx) => idx === i ? { ...t, status: 'running' } : t));
      
      try {
        const provider = model.startsWith('claude') ? 'anthropic' : 
                         model.startsWith('gemini') ? 'gemini' : 
                         model.startsWith('llama') || model.includes('nvidia') || model.startsWith('meta/') || model.startsWith('nvidia/') || model.startsWith('mistralai/') || model.startsWith('google/') || model.startsWith('snowflake/') || model.startsWith('databricks/') ? 'nvidia' : 'openai';
        
        let apiKey;
        if (provider === 'nvidia') {
          apiKey = settings.nvidia?.apiKey || '';
        } else {
          apiKey = settings.apiKeys?.[provider] || '';
        }
        
        if (!apiKey) {
          throw new Error(`No API key configured for ${provider}. Please add it in Settings.`);
        }

        // Plan mode: Ask AI to reason about the task, not execute it
        const res = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            model,
            messages: [{ 
              role: 'user', 
              content: `You are a planning assistant. Analyze this task and provide a detailed plan/reasoning for how to accomplish it. Do NOT execute the task - only provide the planning and reasoning.\n\nTask: ${tasks[i].title}` 
            }],
            apiKey,
            provider,
          }),
        });
        
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Request failed');
        
        setToolCallLogs(prev => [...prev, {
          id: Date.now() + i,
          tool: 'agent.plan',
          input: tasks[i].title,
          output: data.content || 'Plan generated',
          timestamp: new Date().toISOString(),
          status: 'done',
        }]);
        
        setTokenUsage(prev => ({
          ...prev,
          used: Math.min(prev.used + 500, prev.limit),
        }));
        
        setTasks(prev => prev.map((t, idx) => idx === i ? { ...t, status: 'done', detail: data.content } : t));
      } catch (err) {
        setToolCallLogs(prev => [...prev, {
          id: Date.now() + i,
          tool: 'agent.plan',
          input: tasks[i].title,
          output: `Error: ${err.message}`,
          timestamp: new Date().toISOString(),
          status: 'error',
        }]);
        setTasks(prev => prev.map((t, idx) => idx === i ? { ...t, status: 'error', detail: err.message } : t));
      }
    }
    onStateChange(false);
  };

  const statusIcon  = s => s === 'done' ? '✓' : s === 'running' ? '◉' : s === 'error' ? '✕' : '○';
  const statusColor = s => s === 'done' ? theme.success : s === 'running' ? theme.accent : s === 'error' ? theme.error : theme.textFaint;

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column', padding: 12 }}>
      <p style={{ fontSize: 11, color: theme.textMuted, marginBottom: 10, marginTop: 0 }}>
        Define a sequence of tasks for the AI agent to plan and reason about.
      </p>

      {/* Model selector */}
      <div style={{ marginBottom: 10 }}>
        <label style={{ fontSize: 10, color: theme.textMuted, marginBottom: 4, display: 'block' }}>
          Model for Planning
        </label>
        <select
          value={selectedModel}
          onChange={(e) => setSelectedModel(e.target.value)}
          style={{
            width: '100%',
            background: theme.inputBg,
            color: theme.text,
            border: `1px solid ${theme.border}`,
            borderRadius: 6,
            padding: '6px 10px',
            fontSize: 12,
            outline: 'none',
          }}
        >
          {modelOptions.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      {/* Task list */}
      <div style={{ flex: 1, overflowY: 'auto', marginBottom: 10 }}>
        {tasks.length === 0 ? (
          <div style={{ textAlign: 'center', color: theme.textFaint, fontSize: 12, paddingTop: 30 }}>
            No tasks in the plan yet.<br />Add tasks below.
          </div>
        ) : (
          tasks.map((task) => (
            <div
              key={task.id}
              style={{
                display: 'flex', alignItems: 'flex-start', gap: 8, marginBottom: 8,
                padding: '8px 10px', background: theme.cardBg, borderRadius: 6,
                border: `1px solid ${theme.border}`,
              }}
            >
              <span style={{ fontSize: 14, color: statusColor(task.status), fontFamily: 'monospace', marginTop: 1 }}>
                {statusIcon(task.status)}
              </span>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 12, color: theme.text, lineHeight: 1.4 }}>{task.title}</div>
                {task.status === 'running' && (
                  <div style={{ fontSize: 10, color: theme.accent, marginTop: 3 }}>Running…</div>
                )}
              </div>
              <button
                onClick={() => setTasks(p => p.filter(t => t.id !== task.id))}
                style={{ color: theme.textFaint, background: 'transparent', border: 'none', cursor: 'pointer', fontSize: 14, lineHeight: 1 }}
              >
                ×
              </button>
            </div>
          ))
        )}
      </div>

      {/* Add task */}
      <div style={{ display: 'flex', gap: 6, marginBottom: 8 }}>
        <input
          value={newTask}
          onChange={e => setNewTask(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && handleAddTask()}
          placeholder="Add a task…"
          style={{
            flex: 1, background: theme.inputBg, border: `1px solid ${theme.border}`,
            borderRadius: 6, padding: '5px 10px', fontSize: 12, color: theme.text, outline: 'none',
          }}
        />
        <button
          onClick={handleAddTask}
          style={{
            padding: '5px 12px', background: theme.cardBg, border: `1px solid ${theme.border}`,
            borderRadius: 6, color: theme.text, cursor: 'pointer', fontSize: 12,
          }}
        >
          +
        </button>
        <div style={{ position: 'relative' }}>
          <button
            onClick={() => setShowUploadMenu(!showUploadMenu)}
            style={{
              padding: '5px 12px', background: theme.cardBg, border: `1px solid ${theme.border}`,
              borderRadius: 6, color: theme.text, cursor: 'pointer', fontSize: 12,
            }}
          >
            <Upload size={14} />
          </button>
          {showUploadMenu && (
            <div style={{
              position: 'absolute', top: '100%', right: 0, marginTop: 4,
              background: theme.cardBg, border: `1px solid ${theme.border}`,
              borderRadius: 6, padding: 8, minWidth: 150, zIndex: 10,
            }}>
              <button
                onClick={() => fileInputRef.current?.click()}
                style={{
                  width: '100%', padding: '6px 10px', background: 'transparent',
                  border: 'none', color: theme.text, cursor: 'pointer',
                  fontSize: 11, textAlign: 'left', display: 'flex',
                  alignItems: 'center', gap: 6,
                }}
              >
                <Upload size={12} /> Upload File
              </button>
              <input
                ref={fileInputRef}
                type="file"
                onChange={handleFileUpload}
                style={{ display: 'none' }}
              />
            </div>
          )}
        </div>
      </div>

      {/* Run / Clear */}
      <div style={{ display: 'flex', gap: 6 }}>
        <button
          onClick={handleRunPlan}
          disabled={isRunning || tasks.length === 0}
          style={{
            flex: 1, padding: '7px 12px',
            background: isRunning ? theme.border : theme.accent,
            border: 'none', borderRadius: 6,
            color: isRunning ? theme.textMuted : theme.textInverse,
            cursor: isRunning ? 'wait' : 'pointer',
            fontSize: 12, fontWeight: 600,
            boxShadow: isRunning ? 'none' : theme.glow,
          }}
        >
          {isRunning ? '⟳ Running…' : '▶ Run Plan'}
        </button>
        <button
          onClick={() => setTasks([])}
          disabled={isRunning}
          style={{
            padding: '7px 12px', background: theme.cardBg, border: `1px solid ${theme.border}`,
            borderRadius: 6, color: theme.textMuted, cursor: 'pointer', fontSize: 12,
          }}
        >
          Clear
        </button>
      </div>
    </div>
  );
}

// ─── Compare View ─────────────────────────────────────────────────────────────

function CompareView({ theme, currentFile, fileContent, onApplyCode }) {
  const [originalContent, setOriginalContent] = useState('');
  const [modifiedContent, setModifiedContent] = useState('');
  const [showDiff, setShowDiff] = useState(false);

  const handleCompare = () => {
    setOriginalContent(fileContent);
    setShowDiff(true);
  };

  const handleApply = () => {
    if (onApplyCode && modifiedContent) {
      onApplyCode(modifiedContent);
      setShowDiff(false);
    }
  };

  const handleDecline = () => {
    setModifiedContent('');
    setShowDiff(false);
  };

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column', padding: 12 }}>
      <p style={{ fontSize: 11, color: theme.textMuted, marginBottom: 10, marginTop: 0 }}>
        Compare file changes before applying them.
      </p>

      {!currentFile ? (
        <div style={{ textAlign: 'center', color: theme.textFaint, fontSize: 12, paddingTop: 30 }}>
          No file selected. Open a file to compare changes.
        </div>
      ) : (
        <>
          <div style={{ marginBottom: 10 }}>
            <div style={{ fontSize: 11, color: theme.text, marginBottom: 4 }}>
              Current File: {currentFile.name}
            </div>
          </div>

          {!showDiff ? (
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <textarea
                value={modifiedContent}
                onChange={(e) => setModifiedContent(e.target.value)}
                placeholder="Paste modified content here to compare..."
                style={{
                  flex: 1,
                  background: theme.inputBg,
                  color: theme.text,
                  border: `1px solid ${theme.border}`,
                  borderRadius: 6,
                  padding: 10,
                  fontSize: 12,
                  fontFamily: 'monospace',
                  resize: 'none',
                  outline: 'none',
                }}
              />
              <button
                onClick={handleCompare}
                disabled={!modifiedContent}
                style={{
                  padding: '8px 16px',
                  background: modifiedContent ? theme.accent : theme.border,
                  color: modifiedContent ? theme.textInverse : theme.textMuted,
                  border: 'none',
                  borderRadius: 6,
                  cursor: modifiedContent ? 'pointer' : 'not-allowed',
                  fontSize: 12,
                  fontWeight: 600,
                }}
              >
                Compare Changes
              </button>
            </div>
          ) : (
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ fontSize: 11, color: theme.textMuted, marginBottom: 4 }}>
                Original vs Modified
              </div>
              <div style={{ flex: 1, display: 'flex', gap: 10 }}>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 10, color: theme.textMuted, marginBottom: 4 }}>Original</div>
                  <div
                    style={{
                      height: '100%',
                      background: theme.cardBg,
                      border: `1px solid ${theme.border}`,
                      borderRadius: 6,
                      padding: 10,
                      fontSize: 11,
                      fontFamily: 'monospace',
                      color: theme.text,
                      overflow: 'auto',
                      whiteSpace: 'pre-wrap',
                    }}
                  >
                    {originalContent}
                  </div>
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 10, color: theme.textMuted, marginBottom: 4 }}>Modified</div>
                  <div
                    style={{
                      height: '100%',
                      background: theme.cardBg,
                      border: `1px solid ${theme.border}`,
                      borderRadius: 6,
                      padding: 10,
                      fontSize: 11,
                      fontFamily: 'monospace',
                      color: theme.text,
                      overflow: 'auto',
                      whiteSpace: 'pre-wrap',
                    }}
                  >
                    {modifiedContent}
                  </div>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  onClick={handleApply}
                  style={{
                    flex: 1,
                    padding: '8px 16px',
                    background: theme.success,
                    color: '#fff',
                    border: 'none',
                    borderRadius: 6,
                    cursor: 'pointer',
                    fontSize: 12,
                    fontWeight: 600,
                  }}
                >
                  ✓ Apply Changes
                </button>
                <button
                  onClick={handleDecline}
                  style={{
                    flex: 1,
                    padding: '8px 16px',
                    background: theme.error,
                    color: '#fff',
                    border: 'none',
                    borderRadius: 6,
                    cursor: 'pointer',
                    fontSize: 12,
                    fontWeight: 600,
                  }}
                >
                  ✕ Decline
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

// ─── Code View ───────────────────────────────────────────────────────────────

function CodeView({ theme, currentFile, fileContent, onApplyCode, setToolCallLogs, setTokenUsage, selectedModel, setSelectedModel }) {
  const [prompt, setPrompt] = useState('');
  const [generatedCode, setGeneratedCode] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [uploadedFile, setUploadedFile] = useState(null);
  const [uploadedContent, setUploadedContent] = useState('');
  const fileInputRef = React.useRef(null);

  // Dynamic model options
  const buildModelOptions = () => {
    const SETTINGS_KEY = "devante-settings";
    const getSettings = () => {
      try {
        const raw = localStorage.getItem(SETTINGS_KEY);
        return raw ? JSON.parse(raw) : {};
      } catch {
        return {};
      }
    };
    
    const settings = getSettings();
    const base = [
      { value: "gpt-4", label: "GPT-4" },
      { value: "gpt-3.5-turbo", label: "GPT-3.5 Turbo" },
      { value: "claude-3", label: "Claude 3.5 Sonnet" },
      { value: "gemini-pro", label: "Gemini Pro" },
    ];
    const nvidiaModels = (settings?.nvidia?.models || []).map((m) => ({
      value: m,
      label: `[Nvidia] ${m}`,
    }));
    const hfModels = (settings?.models?.activeModels || []).map((m) => ({
      value: m,
      label: `[HF] ${m}`,
    }));
    return [...base, ...nvidiaModels, ...hfModels];
  };

  const modelOptions = buildModelOptions();

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setUploadedFile(file);
        setUploadedContent(event.target.result);
      };
      reader.readAsText(file);
    }
  };

  const handleGenerate = async () => {
    if (!prompt.trim()) return;
    setIsLoading(true);
    
    const SETTINGS_KEY = "devante-settings";
    const getSettings = () => {
      try {
        const raw = localStorage.getItem(SETTINGS_KEY);
        return raw ? JSON.parse(raw) : {};
      } catch {
        return {};
      }
    };

    const settings = getSettings();
    const model = selectedModel;
    
    const provider = model.startsWith('claude') ? 'anthropic' : 
                     model.startsWith('gemini') ? 'gemini' : 
                     model.startsWith('llama') || model.includes('nvidia') || model.startsWith('meta/') || model.startsWith('nvidia/') || model.startsWith('mistralai/') || model.startsWith('google/') || model.startsWith('snowflake/') || model.startsWith('databricks/') ? 'nvidia' : 'openai';
    
    let apiKey;
    if (provider === 'nvidia') {
      apiKey = settings.nvidia?.apiKey || '';
    } else {
      apiKey = settings.apiKeys?.[provider] || '';
    }
    
    if (!apiKey) {
      setGeneratedCode(`Error: No API key configured for ${provider}. Please add it in Settings.`);
      setIsLoading(false);
      return;
    }

    try {
      const context = uploadedContent ? `Uploaded file: ${uploadedFile.name}\n\nContent:\n${uploadedContent}\n\n` : currentFile ? `Current file: ${currentFile.name}\n\nContent:\n${fileContent}\n\n` : '';
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model,
          messages: [{ 
            role: 'user', 
            content: `You are a code generation assistant. Generate code based on the request. Only output the code, no explanations.\n\n${context}Request: ${prompt}` 
          }],
          apiKey,
          provider,
        }),
      });
      
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Request failed');
      
      setGeneratedCode(data.content);
      
      setToolCallLogs(prev => [...prev, {
        id: Date.now(),
        tool: 'code.generate',
        input: prompt,
        output: data.content,
        timestamp: new Date().toISOString(),
        status: 'done',
      }]);
      
      setTokenUsage(prev => ({
        ...prev,
        used: Math.min(prev.used + 400, prev.limit),
      }));
    } catch (err) {
      setGeneratedCode(`Error: ${err.message}`);
    }
    
    setIsLoading(false);
  };

  const handleApply = () => {
    if (onApplyCode && generatedCode) {
      onApplyCode(generatedCode);
      setGeneratedCode('');
      setPrompt('');
    }
  };

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column', padding: 12 }}>
      <p style={{ fontSize: 11, color: theme.textMuted, marginBottom: 10, marginTop: 0 }}>
        Generate code based on your requirements.
      </p>

      {/* Model selector */}
      <div style={{ marginBottom: 10 }}>
        <label style={{ fontSize: 10, color: theme.textMuted, marginBottom: 4, display: 'block' }}>
          Model
        </label>
        <select
          value={selectedModel}
          onChange={(e) => setSelectedModel(e.target.value)}
          style={{
            width: '100%',
            background: theme.inputBg,
            color: theme.text,
            border: `1px solid ${theme.border}`,
            borderRadius: 6,
            padding: '6px 10px',
            fontSize: 12,
            outline: 'none',
          }}
        >
          {modelOptions.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      {/* File info and upload */}
      <div style={{ marginBottom: 10, display: 'flex', gap: 6, alignItems: 'center' }}>
        <div style={{ flex: 1, fontSize: 11, color: theme.text }}>
          File: {uploadedFile?.name || currentFile?.name || 'No file selected'}
        </div>
        <button
          onClick={() => fileInputRef.current?.click()}
          style={{
            padding: '4px 10px',
            background: theme.cardBg,
            border: `1px solid ${theme.border}`,
            borderRadius: 6,
            color: theme.text,
            cursor: 'pointer',
            fontSize: 11,
          }}
        >
          Upload
        </button>
        <input
          ref={fileInputRef}
          type="file"
          onChange={handleFileUpload}
          style={{ display: 'none' }}
        />
      </div>

      {/* Input */}
      <div style={{ marginBottom: 10 }}>
        <textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="Describe the code you want to generate..."
          disabled={isLoading}
          style={{
            width: '100%',
            height: 80,
            background: theme.inputBg,
            border: `1px solid ${theme.border}`,
            borderRadius: 6,
            padding: 10,
            fontSize: 12,
            color: theme.text,
            resize: 'none',
            outline: 'none',
          }}
        />
        <button
          onClick={handleGenerate}
          disabled={isLoading || !prompt.trim()}
          style={{
            marginTop: 6,
            width: '100%',
            padding: '8px 16px',
            background: isLoading || !prompt.trim() ? theme.border : theme.accent,
            color: isLoading || !prompt.trim() ? theme.textMuted : theme.textInverse,
            border: 'none',
            borderRadius: 6,
            cursor: isLoading || !prompt.trim() ? 'not-allowed' : 'pointer',
            fontSize: 12,
            fontWeight: 600,
          }}
        >
          {isLoading ? 'Generating...' : 'Generate Code'}
        </button>
      </div>

      {/* Generated code */}
      {generatedCode && (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div style={{ fontSize: 11, color: theme.textMuted }}>Generated Code</div>
          <textarea
            value={generatedCode}
            onChange={(e) => setGeneratedCode(e.target.value)}
            style={{
              flex: 1,
              background: theme.inputBg,
              border: `1px solid ${theme.border}`,
              borderRadius: 6,
              padding: 10,
              fontSize: 11,
              fontFamily: 'monospace',
              color: theme.text,
              resize: 'none',
              outline: 'none',
            }}
          />
          <button
            onClick={handleApply}
            style={{
              padding: '8px 16px',
              background: theme.success,
              color: '#fff',
              border: 'none',
              borderRadius: 6,
              cursor: 'pointer',
              fontSize: 12,
              fontWeight: 600,
            }}
          >
            ✓ Apply Code
          </button>
        </div>
      )}
    </div>
  );
}

// ─── Review View ─────────────────────────────────────────────────────────────

function ReviewView({ theme, currentFile, fileContent, setToolCallLogs, setTokenUsage, selectedModel, setSelectedModel }) {
  const [review, setReview] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [question, setQuestion] = useState('');
  const [responses, setResponses] = useState([]);
  const [uploadedFile, setUploadedFile] = useState(null);
  const [uploadedContent, setUploadedContent] = useState('');
  const fileInputRef = React.useRef(null);

  // Dynamic model options
  const buildModelOptions = () => {
    const SETTINGS_KEY = "devante-settings";
    const getSettings = () => {
      try {
        const raw = localStorage.getItem(SETTINGS_KEY);
        return raw ? JSON.parse(raw) : {};
      } catch {
        return {};
      }
    };
    
    const settings = getSettings();
    const base = [
      { value: "gpt-4", label: "GPT-4" },
      { value: "gpt-3.5-turbo", label: "GPT-3.5 Turbo" },
      { value: "claude-3", label: "Claude 3.5 Sonnet" },
      { value: "gemini-pro", label: "Gemini Pro" },
    ];
    const nvidiaModels = (settings?.nvidia?.models || []).map((m) => ({
      value: m,
      label: `[Nvidia] ${m}`,
    }));
    const hfModels = (settings?.models?.activeModels || []).map((m) => ({
      value: m,
      label: `[HF] ${m}`,
    }));
    return [...base, ...nvidiaModels, ...hfModels];
  };

  const modelOptions = buildModelOptions();

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setUploadedFile(file);
        setUploadedContent(event.target.result);
      };
      reader.readAsText(file);
    }
  };

  const handleReview = async () => {
    const contentToReview = uploadedContent || fileContent;
    if (!contentToReview) {
      setReview('Please open a file or upload a file to review.');
      return;
    }
    setIsLoading(true);
    
    const SETTINGS_KEY = "devante-settings";
    const getSettings = () => {
      try {
        const raw = localStorage.getItem(SETTINGS_KEY);
        return raw ? JSON.parse(raw) : {};
      } catch {
        return {};
      }
    };

    const settings = getSettings();
    const model = selectedModel;
    
    const provider = model.startsWith('claude') ? 'anthropic' : 
                     model.startsWith('gemini') ? 'gemini' : 
                     model.startsWith('llama') || model.includes('nvidia') || model.startsWith('meta/') || model.startsWith('nvidia/') || model.startsWith('mistralai/') || model.startsWith('google/') || model.startsWith('snowflake/') || model.startsWith('databricks/') ? 'nvidia' : 'openai';
    
    let apiKey;
    if (provider === 'nvidia') {
      apiKey = settings.nvidia?.apiKey || '';
    } else {
      apiKey = settings.apiKeys?.[provider] || '';
    }
    
    if (!apiKey) {
      setReview(`Error: No API key configured for ${provider}. Please add it in Settings.`);
      setIsLoading(false);
      return;
    }

    try {
      const fileName = uploadedFile?.name || currentFile?.name || 'Unknown file';
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model,
          messages: [{ 
            role: 'user', 
            content: `Review the following code file. Identify bugs, security issues, performance problems, and suggest improvements.\n\nFile: ${fileName}\n\nContent:\n${contentToReview}` 
          }],
          apiKey,
          provider,
        }),
      });
      
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Request failed');
      
      setReview(data.content);
      
      setToolCallLogs(prev => [...prev, {
        id: Date.now(),
        tool: 'review.code',
        input: fileName,
        output: data.content,
        timestamp: new Date().toISOString(),
        status: 'done',
      }]);
      
      setTokenUsage(prev => ({
        ...prev,
        used: Math.min(prev.used + 350, prev.limit),
      }));
    } catch (err) {
      setReview(`Error: ${err.message}`);
    }
    
    setIsLoading(false);
  };

  const handleAsk = async () => {
    if (!question.trim()) return;
    setIsLoading(true);
    
    const SETTINGS_KEY = "devante-settings";
    const getSettings = () => {
      try {
        const raw = localStorage.getItem(SETTINGS_KEY);
        return raw ? JSON.parse(raw) : {};
      } catch {
        return {};
      }
    };

    const settings = getSettings();
    const model = selectedModel;
    
    const provider = model.startsWith('claude') ? 'anthropic' : 
                     model.startsWith('gemini') ? 'gemini' : 
                     model.startsWith('llama') || model.includes('nvidia') || model.startsWith('meta/') || model.startsWith('nvidia/') || model.startsWith('mistralai/') || model.startsWith('google/') || model.startsWith('snowflake/') || model.startsWith('databricks/') ? 'nvidia' : 'openai';
    
    let apiKey;
    if (provider === 'nvidia') {
      apiKey = settings.nvidia?.apiKey || '';
    } else {
      apiKey = settings.apiKeys?.[provider] || '';
    }
    
    if (!apiKey) {
      setResponses(prev => [...prev, {
        id: Date.now(),
        question,
        answer: `Error: No API key configured for ${provider}. Please add it in Settings.`,
        timestamp: new Date().toISOString(),
      }]);
      setIsLoading(false);
      setQuestion('');
      return;
    }

    const contentToReview = uploadedContent || fileContent;
    const context = contentToReview ? `File: ${uploadedFile?.name || currentFile?.name || 'Unknown'}\n\nContent:\n${contentToReview}\n\n` : '';

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model,
          messages: [{ 
            role: 'user', 
            content: `${context}Question: ${question}` 
          }],
          apiKey,
          provider,
        }),
      });
      
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Request failed');
      
      setResponses(prev => [...prev, {
        id: Date.now(),
        question,
        answer: data.content,
        timestamp: new Date().toISOString(),
      }]);
      
      setToolCallLogs(prev => [...prev, {
        id: Date.now(),
        tool: 'review.chat',
        input: question,
        output: data.content,
        timestamp: new Date().toISOString(),
        status: 'done',
      }]);
      
      setTokenUsage(prev => ({
        ...prev,
        used: Math.min(prev.used + 200, prev.limit),
      }));
    } catch (err) {
      setResponses(prev => [...prev, {
        id: Date.now(),
        question,
        answer: `Error: ${err.message}`,
        timestamp: new Date().toISOString(),
      }]);
    }
    
    setIsLoading(false);
    setQuestion('');
  };

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column', padding: 12 }}>
      <p style={{ fontSize: 11, color: theme.textMuted, marginBottom: 10, marginTop: 0 }}>
        Review code and ask questions about it.
      </p>

      {/* Model selector */}
      <div style={{ marginBottom: 10 }}>
        <label style={{ fontSize: 10, color: theme.textMuted, marginBottom: 4, display: 'block' }}>
          Model
        </label>
        <select
          value={selectedModel}
          onChange={(e) => setSelectedModel(e.target.value)}
          style={{
            width: '100%',
            background: theme.inputBg,
            color: theme.text,
            border: `1px solid ${theme.border}`,
            borderRadius: 6,
            padding: '6px 10px',
            fontSize: 12,
            outline: 'none',
          }}
        >
          {modelOptions.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      {/* File info and upload */}
      <div style={{ marginBottom: 10, display: 'flex', gap: 6, alignItems: 'center' }}>
        <div style={{ flex: 1, fontSize: 11, color: theme.text }}>
          File: {uploadedFile?.name || currentFile?.name || 'No file selected'}
        </div>
        <button
          onClick={() => fileInputRef.current?.click()}
          style={{
            padding: '4px 10px',
            background: theme.cardBg,
            border: `1px solid ${theme.border}`,
            borderRadius: 6,
            color: theme.text,
            cursor: 'pointer',
            fontSize: 11,
          }}
        >
          Upload
        </button>
        <input
          ref={fileInputRef}
          type="file"
          onChange={handleFileUpload}
          style={{ display: 'none' }}
        />
      </div>

      {/* Review button */}
      <button
        onClick={handleReview}
        disabled={isLoading || (!currentFile && !uploadedFile)}
        style={{
          marginBottom: 10,
          padding: '8px 16px',
          background: isLoading || (!currentFile && !uploadedFile) ? theme.border : theme.accent,
          color: isLoading || (!currentFile && !uploadedFile) ? theme.textMuted : theme.textInverse,
          border: 'none',
          borderRadius: 6,
          cursor: isLoading || (!currentFile && !uploadedFile) ? 'not-allowed' : 'pointer',
          fontSize: 12,
          fontWeight: 600,
        }}
      >
        {isLoading ? 'Reviewing...' : 'Review Code'}
      </button>

      {/* Chat section */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        {/* Chat history */}
        <div style={{ flex: 1, overflowY: 'auto', marginBottom: 10 }}>
          {responses.length === 0 && !review ? (
            <div style={{ textAlign: 'center', color: theme.textFaint, fontSize: 12, paddingTop: 30 }}>
              No reviews yet. Upload a file or ask a question.
            </div>
          ) : (
            <>
              {review && (
                <div
                  style={{
                    marginBottom: 8,
                    padding: '8px 10px',
                    background: theme.cardBg,
                    borderRadius: 6,
                    border: `1px solid ${theme.border}`,
                  }}
                >
                  <div style={{ fontSize: 11, color: theme.textMuted, marginBottom: 4 }}>Code Review</div>
                  <div style={{ fontSize: 11, color: theme.text, whiteSpace: 'pre-wrap' }}>
                    {review}
                  </div>
                </div>
              )}
              {responses.map((r) => (
                <div
                  key={r.id}
                  style={{
                    marginBottom: 8,
                    padding: '8px 10px',
                    background: theme.cardBg,
                    borderRadius: 6,
                    border: `1px solid ${theme.border}`,
                  }}
                >
                  <div style={{ fontSize: 11, color: theme.textMuted, marginBottom: 4 }}>
                    Q: {r.question}
                  </div>
                  <div style={{ fontSize: 11, color: theme.text, whiteSpace: 'pre-wrap' }}>
                    {r.answer}
                  </div>
                  <div style={{ fontSize: 9, color: theme.textFaint, marginTop: 4 }}>
                    {new Date(r.timestamp).toLocaleTimeString()}
                  </div>
                </div>
              ))}
            </>
          )}
        </div>

        {/* Input */}
        <div style={{ display: 'flex', gap: 6 }}>
          <input
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleAsk()}
            placeholder="Ask a question about the code..."
            disabled={isLoading}
            style={{
              flex: 1,
              background: theme.inputBg,
              border: `1px solid ${theme.border}`,
              borderRadius: 6,
              padding: '6px 10px',
              fontSize: 12,
              color: theme.text,
              outline: 'none',
            }}
          />
          <button
            onClick={handleAsk}
            disabled={isLoading || !question.trim()}
            style={{
              padding: '6px 12px',
              background: isLoading || !question.trim() ? theme.border : theme.accent,
              color: isLoading || !question.trim() ? theme.textMuted : theme.textInverse,
              border: 'none',
              borderRadius: 6,
              cursor: isLoading || !question.trim() ? 'not-allowed' : 'pointer',
              fontSize: 12,
            }}
          >
            {isLoading ? '...' : 'Ask'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Tool Call Logs View ──────────────────────────────────────────────────────

function ToolCallLogsView({ theme, logs, chatHistory, setChatHistory }) {
  const handleCopy = (text) => {
    navigator.clipboard.writeText(text);
  };

  const handleDeleteLog = (id) => {
    setChatHistory(prev => prev.filter(log => log.id !== id));
  };

  const handleArchiveLog = (id) => {
    // Move to archived storage
    const logToArchive = chatHistory.find(l => l.id === id);
    if (logToArchive) {
      const archived = JSON.parse(localStorage.getItem('devante-archived-chats') || '[]');
      archived.push({ ...logToArchive, archivedAt: new Date().toISOString() });
      localStorage.setItem('devante-archived-chats', JSON.stringify(archived));
      setChatHistory(prev => prev.filter(log => log.id !== id));
    }
  };

  const allLogs = [
    ...chatHistory.map(log => ({ ...log, type: 'chat' })),
    ...logs.map(log => ({ ...log, type: 'tool' }))
  ].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

  return (
    <div style={{ height: '100%', overflowY: 'auto', padding: 8 }}>
      {allLogs.length === 0 ? (
        <div style={{ textAlign: 'center', color: theme.textFaint, fontSize: 12, paddingTop: 30 }}>
          No activity yet. Start chatting or run the agent to see logs.
        </div>
      ) : (
        allLogs.map(log => (
          <div
            key={log.id}
            style={{
              marginBottom: 8, padding: '8px 10px', background: theme.cardBg,
              borderRadius: 6, border: `1px solid ${theme.border}`,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
              <span
                style={{
                  fontSize: 10,
                  background: log.type === 'chat' ? theme.accentDim : 
                           log.status === 'done' ? theme.successBg : theme.errorBg,
                  color: log.type === 'chat' ? theme.accent :
                         log.status === 'done' ? theme.success : theme.error,
                  padding: '1px 6px', borderRadius: 8,
                }}
              >
                {log.type === 'chat' ? '💬 Chat' : 
                 log.status === 'done' ? '✓' : '✕'} {log.type === 'chat' ? '' : log.tool}
              </span>
              <span style={{ fontSize: 9, color: theme.textFaint, marginLeft: 'auto', fontFamily: 'monospace' }}>
                {new Date(log.timestamp).toLocaleTimeString()}
              </span>
              {log.type === 'chat' && (
                <div style={{ display: 'flex', gap: 4, marginLeft: 8 }}>
                  <button
                    onClick={() => handleCopy(log.content)}
                    style={{ 
                      background: 'transparent', border: 'none', cursor: 'pointer',
                      color: theme.textMuted, padding: 2 
                    }}
                    title="Copy"
                  >
                    <Copy size={10} />
                  </button>
                  <button
                    onClick={() => handleArchiveLog(log.id)}
                    style={{ 
                      background: 'transparent', border: 'none', cursor: 'pointer',
                      color: theme.textMuted, padding: 2 
                    }}
                    title="Archive"
                  >
                    <Archive size={10} />
                  </button>
                  <button
                    onClick={() => handleDeleteLog(log.id)}
                    style={{ 
                      background: 'transparent', border: 'none', cursor: 'pointer',
                      color: theme.error, padding: 2 
                    }}
                    title="Delete"
                  >
                    <Trash2 size={10} />
                  </button>
                </div>
              )}
            </div>
            {log.type === 'chat' ? (
              <div>
                <div style={{ fontSize: 11, color: theme.textMuted, marginBottom: 2 }}>
                  {log.role === 'user' ? '→ User:' : '← AI:'}
                </div>
                <div style={{ fontSize: 11, color: theme.text }}>{log.content}</div>
              </div>
            ) : (
              <>
                <div style={{ fontSize: 11, color: theme.textMuted, marginBottom: 2 }}>→ {log.input}</div>
                <div style={{ fontSize: 11, color: theme.text }}>{log.output}</div>
              </>
            )}
          </div>
        ))
      )}
    </div>
  );
}

// ─── Token Monitor View ───────────────────────────────────────────────────────

function TokenMonitorView({ theme, usage }) {
  const pct      = usage.limit > 0 ? Math.min((usage.used / usage.limit) * 100, 100) : 0;
  const barColor = pct > 85 ? theme.error : pct > 60 ? theme.warning : theme.success;

  const stats = [
    { label: 'Tokens Used',      value: usage.used.toLocaleString(),                    color: theme.text     },
    { label: 'Tokens Remaining', value: (usage.limit - usage.used).toLocaleString(),    color: theme.success  },
    { label: 'Estimated Cost',   value: `$${(usage.used * 0.00003).toFixed(4)}`,        color: theme.warning  },
    { label: 'Context Limit',    value: usage.limit.toLocaleString(),                   color: theme.textMuted },
  ];

  return (
    <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Progress bar */}
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
          <span style={{ fontSize: 12, color: theme.text, fontWeight: 600 }}>Context Window</span>
          <span style={{ fontSize: 11, fontFamily: 'monospace', color: theme.textMuted }}>
            {usage.used.toLocaleString()} / {usage.limit.toLocaleString()}
          </span>
        </div>
        <div style={{ height: 8, borderRadius: 4, background: theme.border, overflow: 'hidden' }}>
          <div
            style={{
              height: '100%', width: `${pct}%`, background: barColor,
              borderRadius: 4, boxShadow: `0 0 8px ${barColor}80`,
              transition: 'width 0.3s ease',
            }}
          />
        </div>
        <div style={{ marginTop: 4, fontSize: 10, color: theme.textFaint }}>{pct.toFixed(1)}% used</div>
      </div>

      {/* Stats */}
      {stats.map(s => (
        <div
          key={s.label}
          style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: `1px solid ${theme.border}` }}
        >
          <span style={{ fontSize: 12, color: theme.textMuted }}>{s.label}</span>
          <span style={{ fontSize: 12, fontFamily: 'monospace', color: s.color }}>{s.value}</span>
        </div>
      ))}

      {/* Note */}
      <div style={{ padding: 10, background: theme.cardBg, borderRadius: 8, border: `1px solid ${theme.border}` }}>
        <p style={{ fontSize: 11, color: theme.textMuted, margin: 0 }}>
          Token usage resets when you start a new conversation.
          Cost estimates based on GPT-4 pricing ($0.03/1K tokens).
        </p>
      </div>
    </div>
  );
}

// ─── Skills & Knowledge Panel ─────────────────────────────────────────────────

function SkillsPanel({ theme }) {
  const [activeTab, setActiveTab] = useState('skills'); // skills, models, datasets
  const [skills, setSkills] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploadType, setUploadType] = useState('file');
  const [uploadUrl, setUploadUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [hfResources, setHfResources] = useState({ models: [], datasets: [] });
  const [selectedHfResource, setSelectedHfResource] = useState('');
  const [modelStatus, setModelStatus] = useState({}); // Track online status of models

  // Load HF resources from settings
  React.useEffect(() => {
    try {
      const settings = JSON.parse(localStorage.getItem('devante-settings') || '{}');
      setHfResources({
        models: settings.huggingface?.models || [],
        datasets: settings.huggingface?.datasets || [],
      });
    } catch (e) {
      console.error('Failed to load HF resources:', e);
    }
  }, []);

  // Check model online status when HF integration is enabled
  React.useEffect(() => {
    const checkModelStatus = async () => {
      try {
        const settings = JSON.parse(localStorage.getItem('devante-settings') || '{}');
        if (!settings.huggingface?.enabled || !settings.huggingface?.token) return;

        const status = {};
        for (const model of hfResources.models.slice(0, 5)) { // Check first 5 models to avoid rate limiting
          const modelId = model.modelId || model.id || model;
          try {
            const res = await fetch(`https://api-inference.huggingface.co/models/${modelId}`, {
              method: 'HEAD',
              headers: { Authorization: `Bearer ${settings.huggingface.token}` },
            });
            status[modelId] = res.ok;
          } catch {
            status[modelId] = false;
          }
        }
        setModelStatus(status);
      } catch (e) {
        console.error('Failed to check model status:', e);
      }
    };

    if (hfResources.models.length > 0) {
      checkModelStatus();
    }
  }, [hfResources.models]);

  const filteredSkills = skills.filter(skill => 
    skill.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    skill.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
    skill.tags.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const filteredModels = hfResources.models.filter(model => {
    const modelId = model.modelId || model.id || model;
    return modelId.toLowerCase().includes(searchQuery.toLowerCase());
  });

  const filteredDatasets = hfResources.datasets.filter(dataset => {
    const datasetId = dataset.id || dataset;
    return datasetId.toLowerCase().includes(searchQuery.toLowerCase());
  });

  const handleUpload = async () => {
    const resourceToUse = selectedHfResource || uploadUrl;
    if (!resourceToUse && uploadType !== 'file') return;
    setUploading(true);
    try {
      // TODO: Implement actual skill ingestion via Memory Server
      const finalUrl = selectedHfResource ? `hf://datasets/${selectedHfResource}` : uploadUrl;
      console.log(`Uploading skill from ${uploadType}: ${finalUrl}`);
      
      // Mock response for now
      const newSkill = {
        id: Date.now().toString(),
        title: selectedHfResource || uploadUrl.split('/').pop(),
        description: `Uploaded from ${uploadType}`,
        category: 'coding',
        tags: ['uploaded', uploadType],
        source: uploadType,
        source_url: finalUrl,
        enabled: true,
        created_at: new Date().toISOString(),
      };
      setSkills(prev => [...prev, newSkill]);
      setShowUploadModal(false);
      setUploadUrl('');
      setSelectedHfResource('');
    } catch (err) {
      console.error('Upload failed:', err);
    } finally {
      setUploading(false);
    }
  };

  const toggleSkill = (skillId) => {
    setSkills(prev => prev.map(s => 
      s.id === skillId ? { ...s, enabled: !s.enabled } : s
    ));
  };

  const deleteSkill = (skillId) => {
    setSkills(prev => prev.filter(s => s.id !== skillId));
  };

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column', padding: 12 }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
        <h3 style={{ fontSize: 13, fontWeight: 600, color: theme.text, margin: 0 }}>
          Skills & Knowledge
        </h3>
        {activeTab === 'skills' && (
          <button
            onClick={() => setShowUploadModal(true)}
            style={{
              display: 'flex', alignItems: 'center', gap: 6,
              padding: '6px 12px', fontSize: 11, fontWeight: 500,
              background: theme.accent, color: '#fff',
              border: 'none', borderRadius: 6, cursor: 'pointer',
            }}
          >
            <Plus size={14} />
            Add Skill
          </button>
        )}
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 4, marginBottom: 12, borderBottom: `1px solid ${theme.border}`, paddingBottom: 8 }}>
        {[
          { id: 'skills', label: 'Skills', icon: Brain },
          { id: 'models', label: 'Models', icon: Code },
          { id: 'datasets', label: 'Datasets', icon: Archive },
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            style={{
              display: 'flex', alignItems: 'center', gap: 6,
              padding: '6px 12px', fontSize: 11,
              background: 'transparent', color: activeTab === tab.id ? theme.text : theme.textMuted,
              border: 'none', borderRadius: 4, cursor: 'pointer',
              borderBottom: activeTab === tab.id ? `2px solid ${theme.accent}` : '2px solid transparent',
            }}
          >
            <tab.icon size={12} />
            {tab.label}
            {tab.id === 'models' && hfResources.models.length > 0 && (
              <span style={{ background: theme.accent, color: '#fff', padding: '1px 5px', borderRadius: 10, fontSize: 9 }}>
                {hfResources.models.length}
              </span>
            )}
            {tab.id === 'datasets' && hfResources.datasets.length > 0 && (
              <span style={{ background: theme.accent, color: '#fff', padding: '1px 5px', borderRadius: 10, fontSize: 9 }}>
                {hfResources.datasets.length}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Search */}
      <div style={{ marginBottom: 12 }}>
        <div style={{ position: 'relative' }}>
          <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: theme.textMuted }} />
          <input
            type="text"
            placeholder={activeTab === 'skills' ? 'Search skills...' : activeTab === 'models' ? 'Search models...' : 'Search datasets...'}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              width: '100%', paddingLeft: 32, paddingRight: 12,
              padding: '8px 12px 8px 32px',
              fontSize: 11, borderRadius: 6,
              background: theme.inputBg, color: theme.text,
              border: `1px solid ${theme.border}`,
            }}
          />
        </div>
      </div>

      {/* Content */}
      <div style={{ flex: 1, overflow: 'auto' }}>
        {activeTab === 'skills' && (
          filteredSkills.length === 0 ? (
            <div style={{ textAlign: 'center', padding: 40, color: theme.textMuted }}>
              <Brain size={32} style={{ marginBottom: 12, opacity: 0.5 }} />
              <p style={{ fontSize: 12, margin: 0 }}>No skills yet</p>
              <p style={{ fontSize: 11, marginTop: 4 }}>Add skills from files, GitHub, or Hugging Face</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {filteredSkills.map(skill => (
                <div
                  key={skill.id}
                  style={{
                    padding: 12, borderRadius: 8,
                    background: theme.cardBg,
                    border: `1px solid ${theme.border}`,
                    borderLeft: skill.enabled ? `3px solid ${theme.accent}` : `3px solid ${theme.border}`,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 6 }}>
                    <div style={{ flex: 1 }}>
                      <h4 style={{ fontSize: 12, fontWeight: 600, color: theme.text, margin: 0 }}>
                        {skill.title}
                      </h4>
                      <p style={{ fontSize: 10, color: theme.textMuted, margin: '4px 0 0' }}>
                        {skill.description}
                      </p>
                    </div>
                    <div style={{ display: 'flex', gap: 4 }}>
                      <button
                        onClick={() => toggleSkill(skill.id)}
                        style={{
                          padding: 4, borderRadius: 4,
                          background: skill.enabled ? theme.accent : theme.border,
                          color: skill.enabled ? '#fff' : theme.textMuted,
                          border: 'none', cursor: 'pointer',
                        }}
                        title={skill.enabled ? 'Disable' : 'Enable'}
                      >
                        {skill.enabled ? '✓' : '○'}
                      </button>
                      <button
                        onClick={() => deleteSkill(skill.id)}
                        style={{
                          padding: 4, borderRadius: 4,
                          background: 'transparent',
                          color: theme.textMuted,
                          border: 'none', cursor: 'pointer',
                        }}
                        title="Delete"
                      >
                        <Trash size={14} />
                      </button>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    <span style={{ fontSize: 9, padding: '2px 6px', borderRadius: 4, background: theme.border, color: theme.textMuted }}>
                      {skill.category}
                    </span>
                    {skill.tags.map(tag => (
                      <span key={tag} style={{ fontSize: 9, padding: '2px 6px', borderRadius: 4, background: theme.border, color: theme.textMuted }}>
                        {tag}
                      </span>
                    ))}
                  </div>
                  <div style={{ fontSize: 9, color: theme.textMuted, marginTop: 6 }}>
                    Source: {skill.source} • {new Date(skill.created_at).toLocaleDateString()}
                  </div>
                </div>
              ))}
            </div>
          )
        )}

        {activeTab === 'models' && (
          filteredModels.length === 0 ? (
            <div style={{ textAlign: 'center', padding: 40, color: theme.textMuted }}>
              <Code size={32} style={{ marginBottom: 12, opacity: 0.5 }} />
              <p style={{ fontSize: 12, margin: 0 }}>No Hugging Face models loaded</p>
              <p style={{ fontSize: 11, marginTop: 4 }}>Go to Settings → Hugging Face to fetch models</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {filteredModels.map((model, i) => {
                const modelId = model.modelId || model.id || model;
                const isOnline = modelStatus[modelId] !== false; // Default to true if not checked
                const statusChecked = modelStatus.hasOwnProperty(modelId);
                
                return (
                  <div
                    key={i}
                    style={{
                      padding: 12, borderRadius: 8,
                      background: theme.cardBg,
                      border: `1px solid ${theme.border}`,
                      opacity: statusChecked && !isOnline ? 0.5 : 1,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 6 }}>
                      <div style={{ flex: 1 }}>
                        <h4 style={{ fontSize: 12, fontWeight: 600, color: theme.text, margin: 0 }}>
                          {modelId}
                        </h4>
                        <p style={{ fontSize: 10, color: theme.textMuted, margin: '4px 0 0' }}>
                          {model.pipeline_tag || model.tags?.join(', ') || 'Text Generation'}
                        </p>
                      </div>
                      <span style={{ 
                        fontSize: 9, padding: '2px 6px', borderRadius: 4, 
                        background: statusChecked ? (isOnline ? '#22c55e' : '#ef4444') : '#6b7280',
                        color: '#000',
                      }}>
                        {statusChecked ? (isOnline ? 'Online' : 'Offline') : 'Unknown'}
                      </span>
                    </div>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      {model.likes && (
                        <span style={{ fontSize: 9, padding: '2px 6px', borderRadius: 4, background: theme.border, color: theme.textMuted }}>
                          ♥ {model.likes}
                        </span>
                      )}
                      {model.downloads && (
                        <span style={{ fontSize: 9, padding: '2px 6px', borderRadius: 4, background: theme.border, color: theme.textMuted }}>
                          ↓ {model.downloads}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
              {Object.keys(modelStatus).length > 0 && (
                <p style={{ fontSize: 9, color: theme.textMuted, marginTop: 8 }}>
                  Status checked for first 5 models. Online models can be used in Chat.
                </p>
              )}
            </div>
          )
        )}

        {activeTab === 'datasets' && (
          filteredDatasets.length === 0 ? (
            <div style={{ textAlign: 'center', padding: 40, color: theme.textMuted }}>
              <Archive size={32} style={{ marginBottom: 12, opacity: 0.5 }} />
              <p style={{ fontSize: 12, margin: 0 }}>No Hugging Face datasets loaded</p>
              <p style={{ fontSize: 11, marginTop: 4 }}>Go to Settings → Hugging Face to fetch datasets</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {filteredDatasets.map((dataset, i) => {
                const datasetId = dataset.id || dataset;
                return (
                  <div
                    key={i}
                    style={{
                      padding: 12, borderRadius: 8,
                      background: theme.cardBg,
                      border: `1px solid ${theme.border}`,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 6 }}>
                      <div style={{ flex: 1 }}>
                        <h4 style={{ fontSize: 12, fontWeight: 600, color: theme.text, margin: 0 }}>
                          {datasetId}
                        </h4>
                        <p style={{ fontSize: 10, color: theme.textMuted, margin: '4px 0 0' }}>
                          {dataset.description || 'No description'}
                        </p>
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      {dataset.tags && dataset.tags.map(tag => (
                        <span key={tag} style={{ fontSize: 9, padding: '2px 6px', borderRadius: 4, background: theme.border, color: theme.textMuted }}>
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )
        )}
      </div>

      {/* Upload Modal */}
      {showUploadModal && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.5)', display: 'flex',
          alignItems: 'center', justifyContent: 'center', zIndex: 1000,
        }}>
          <div style={{
            background: theme.cardBg, borderRadius: 12,
            padding: 20, width: 400, maxWidth: '90%',
            border: `1px solid ${theme.border}`,
          }}>
            <h3 style={{ fontSize: 14, fontWeight: 600, color: theme.text, margin: '0 0 16px' }}>
              Add Skill
            </h3>
            
            <div style={{ marginBottom: 12 }}>
              <label style={{ fontSize: 11, color: theme.text, display: 'block', marginBottom: 4 }}>
                Source Type
              </label>
              <select
                value={uploadType}
                onChange={(e) => {
                  setUploadType(e.target.value);
                  setSelectedHfResource('');
                }}
                style={{
                  width: '100%', padding: 8, fontSize: 11,
                  background: theme.inputBg, color: theme.text,
                  border: `1px solid ${theme.border}`, borderRadius: 6,
                }}
              >
                <option value="file">File Upload</option>
                <option value="github">GitHub Repository</option>
                <option value="huggingface">Hugging Face Dataset</option>
                <option value="url">URL</option>
              </select>
            </div>

            {uploadType === 'huggingface' && hfResources.datasets.length > 0 ? (
              <div style={{ marginBottom: 16 }}>
                <label style={{ fontSize: 11, color: theme.text, display: 'block', marginBottom: 4 }}>
                  Select from Fetched Datasets
                </label>
                <select
                  value={selectedHfResource}
                  onChange={(e) => setSelectedHfResource(e.target.value)}
                  style={{
                    width: '100%', padding: 8, fontSize: 11,
                    background: theme.inputBg, color: theme.text,
                    border: `1px solid ${theme.border}`, borderRadius: 6,
                  }}
                >
                  <option value="">-- Select a dataset --</option>
                  {hfResources.datasets.map((dataset, i) => {
                    const datasetId = dataset.id || dataset;
                    return (
                      <option key={i} value={datasetId}>
                        {datasetId}
                      </option>
                    );
                  })}
                </select>
                <p style={{ fontSize: 10, color: theme.textMuted, marginTop: 4 }}>
                  Or enter custom URL below
                </p>
              </div>
            ) : null}

            <div style={{ marginBottom: 16 }}>
              <label style={{ fontSize: 11, color: theme.text, display: 'block', marginBottom: 4 }}>
                {uploadType === 'file' ? 'File Path' : uploadType === 'huggingface' ? 'Dataset URL (optional if selected above)' : 'URL'}
              </label>
              <input
                type="text"
                placeholder={uploadType === 'github' ? 'https://github.com/user/repo' : uploadType === 'huggingface' ? 'hf://datasets/...' : 'https://...'}
                value={uploadUrl}
                onChange={(e) => setUploadUrl(e.target.value)}
                disabled={uploadType === 'huggingface' && selectedHfResource}
                style={{
                  width: '100%', padding: 8, fontSize: 11,
                  background: theme.inputBg, color: theme.text,
                  border: `1px solid ${theme.border}`, borderRadius: 6,
                  opacity: uploadType === 'huggingface' && selectedHfResource ? 0.5 : 1,
                }}
              />
            </div>

            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <button
                onClick={() => setShowUploadModal(false)}
                style={{
                  padding: '8px 16px', fontSize: 11,
                  background: 'transparent', color: theme.text,
                  border: `1px solid ${theme.border}`, borderRadius: 6,
                  cursor: 'pointer',
                }}
              >
                Cancel
              </button>
              <button
                onClick={handleUpload}
                disabled={uploading || !uploadUrl}
                style={{
                  padding: '8px 16px', fontSize: 11,
                  background: theme.accent, color: '#fff',
                  border: 'none', borderRadius: 6,
                  cursor: uploading ? 'not-allowed' : 'pointer',
                  opacity: uploading || !uploadUrl ? 0.5 : 1,
                }}
              >
                {uploading ? 'Uploading...' : 'Add Skill'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── AgentPanel (root export) ─────────────────────────────────────────────────

function AgentPanel({
  theme,
  activeTab,
  onTabChange,
  currentFile,
  fileContent,
  onApplyCode,
  agentTasks,
  setAgentTasks,
  toolCallLogs,
  setToolCallLogs,
  tokenUsage,
  setTokenUsage,
  isAgentRunning,
  onAgentStateChange,
  chatHistory,
  setChatHistory,
}) {
  const [selectedModel, setSelectedModel] = useState(() => {
    // Load model from settings based on active tab
    const SETTINGS_KEY = "devante-settings";
    try {
      const raw = localStorage.getItem(SETTINGS_KEY);
      const settings = raw ? JSON.parse(raw) : {};
      // Default to chat model, will be updated when tab changes
      return settings.modelPriorities?.chat || 'gpt-4';
    } catch {
      return 'gpt-4';
    }
  });

  // Update model when tab changes
  React.useEffect(() => {
    const SETTINGS_KEY = "devante-settings";
    try {
      const raw = localStorage.getItem(SETTINGS_KEY);
      const settings = raw ? JSON.parse(raw) : {};
      const tabModelMap = {
        'chat': 'chat',
        'agent': 'planning',
        'code': 'code',
        'review': 'review'
      };
      const modelKey = tabModelMap[activeTab] || 'chat';
      const model = settings.modelPriorities?.[modelKey] || 'gpt-4';
      setSelectedModel(model);
    } catch (e) {
      console.error('Failed to load model for tab:', e);
    }
  }, [activeTab]);

  // Save model to settings when changed
  const handleModelChange = (model) => {
    setSelectedModel(model);
    const SETTINGS_KEY = "devante-settings";
    try {
      const raw = localStorage.getItem(SETTINGS_KEY);
      const settings = raw ? JSON.parse(raw) : {};
      settings.modelPriorities = settings.modelPriorities || {};
      const tabModelMap = {
        'chat': 'chat',
        'agent': 'planning',
        'code': 'code',
        'review': 'review'
      };
      const modelKey = tabModelMap[activeTab] || 'chat';
      settings.modelPriorities[modelKey] = model;
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch (e) {
      console.error('Failed to save model preference:', e);
    }
  };

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column', background: theme.sidebarBg }}>
      {/* Tab bar */}
      <div style={{ display: 'flex', borderBottom: `1px solid ${theme.border}`, flexShrink: 0, height: 36 }}>
        {TABS.map(tab => (
          <button
            key={tab.id}
            onClick={() => onTabChange(tab.id)}
            style={{
              flex: 1, height: '100%', fontSize: 11, border: 'none',
              background: 'transparent', cursor: 'pointer',
              color: activeTab === tab.id ? theme.text : theme.textMuted,
              borderBottom: activeTab === tab.id ? `2px solid ${theme.accent}` : '2px solid transparent',
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4,
            }}
          >
            <tab.Icon size={12} />
            {tab.label}
          </button>
        ))}
      </div>

      {/* Content */}
      <div style={{ flex: 1, overflow: 'hidden' }}>
        {activeTab === 'chat' && (
          <ChatPanel
            theme={theme}
            currentFile={currentFile}
            fileContent={fileContent}
            onApplyCode={onApplyCode}
          />
        )}
        {activeTab === 'agent' && (
          <AgentPlanView
            theme={theme}
            tasks={agentTasks}
            setTasks={setAgentTasks}
            isRunning={isAgentRunning}
            onStateChange={onAgentStateChange}
            setToolCallLogs={setToolCallLogs}
            setTokenUsage={setTokenUsage}
            selectedModel={selectedModel}
            setSelectedModel={handleModelChange}
          />
        )}
        {activeTab === 'skills' && (
          <SkillsPanel theme={theme} />
        )}
        {activeTab === 'code' && (
          <CodeView
            theme={theme}
            currentFile={currentFile}
            fileContent={fileContent}
            onApplyCode={onApplyCode}
            setToolCallLogs={setToolCallLogs}
            setTokenUsage={setTokenUsage}
            selectedModel={selectedModel}
            setSelectedModel={handleModelChange}
          />
        )}
        {activeTab === 'review' && (
          <ReviewView
            theme={theme}
            currentFile={currentFile}
            fileContent={fileContent}
            setToolCallLogs={setToolCallLogs}
            setTokenUsage={setTokenUsage}
            selectedModel={selectedModel}
            setSelectedModel={handleModelChange}
          />
        )}
        {activeTab === 'logs' && (
          <ToolCallLogsView 
            theme={theme} 
            logs={toolCallLogs} 
            chatHistory={chatHistory || []}
            setChatHistory={setChatHistory || (() => {})}
          />
        )}
        {activeTab === 'tokens' && (
          <TokenMonitorView theme={theme} usage={tokenUsage} />
        )}
      </div>
    </div>
  );
}

export default AgentPanel;
