import React, { useState, useRef, useEffect } from "react";
import {
  Send,
  Bot,
  User,
  Copy,
  Check,
  Sparkles,
  GitCompare,
  Wand2,
  Settings,
  ChevronDown,
} from "lucide-react";

// ---------------------------------------------------------------------------
// Helpers (outside component)
// ---------------------------------------------------------------------------

const SETTINGS_KEY = "devante-settings";

function getSettings() {
  try {
    const old = localStorage.getItem("aria-settings");
    if (old && !localStorage.getItem(SETTINGS_KEY)) {
      localStorage.setItem(SETTINGS_KEY, old);
      localStorage.removeItem("aria-settings");
    }
    const raw = localStorage.getItem(SETTINGS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function getProvider(model) {
  const s = getSettings();
  const nvidiaModels = s?.nvidia?.models || [];
  const hfModels = s?.models?.activeModels || [];
  // Check if model is in Nvidia models list OR if it's a known Nvidia model pattern
  if (nvidiaModels.includes(model) || model.includes("nvidia") || model.startsWith("meta/llama") || model.startsWith("nvidia/") || model.startsWith("mistralai/") || model.startsWith("google/") || model.startsWith("snowflake/") || model.startsWith("databricks/")) return "nvidia";
  // Check if model is in Hugging Face models list
  if (hfModels.includes(model) || model.includes("/")) return "huggingface";
  if (model.startsWith("gpt-") || model.startsWith("o1")) return "openai";
  if (model.startsWith("claude")) return "anthropic";
  if (model.startsWith("gemini")) return "gemini";
  return "groq";
}

function getApiKey(provider) {
  const s = getSettings();
  if (provider === "nvidia") return s?.nvidia?.apiKey || "";
  if (provider === "huggingface") return s?.huggingface?.token || "";
  return s?.apiKeys?.[provider] || "";
}

function getNvidiaBaseUrl() {
  const s = getSettings();
  return s?.nvidia?.baseUrl || "https://integrate.api.nvidia.com/v1";
}

async function callAI(model, messages) {
  const provider = getProvider(model);
  const apiKey = getApiKey(provider);
  if (!apiKey)
    throw new Error(
      `No API key configured for ${provider}. Go to Settings → ${provider === "nvidia" ? "Nvidia" : provider === "huggingface" ? "Hugging Face" : "API Keys"} to add one.`,
    );

  const body = { model, messages, apiKey, provider };
  if (provider === "nvidia") body.baseUrl = getNvidiaBaseUrl();

  const res = await fetch("/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Request failed");
  return data.content;
}

function parseCodeBlocks(content) {
  const regex = /```(\w*)\n([\s\S]*?)```/g;
  const blocks = [];
  let match;
  while ((match = regex.exec(content)) !== null) {
    blocks.push({ language: match[1] || "text", code: match[2] });
  }
  return blocks;
}

// ---------------------------------------------------------------------------
// Dynamic model list (reads settings on every call)
// ---------------------------------------------------------------------------

function buildModelOptions() {
  const base = [
    { value: "gpt-4", label: "GPT-4" },
    { value: "gpt-3.5-turbo", label: "GPT-3.5 Turbo" },
    { value: "claude-3", label: "Claude 3.5 Sonnet" },
    { value: "gemini-pro", label: "Gemini Pro" },
  ];
  const s = getSettings();
  const nvidiaModels = (s?.nvidia?.models || []).map((m) => ({
    value: m,
    label: `[Nvidia] ${m}`,
  }));
  const hfModels = (s?.models?.activeModels || []).map((m) => ({
    value: m,
    label: `[HF] ${m}`,
  }));
  return [...base, ...nvidiaModels, ...hfModels];
}

// ---------------------------------------------------------------------------
// Sub-components
// ---------------------------------------------------------------------------

function ModelSelect({ value, onChange, label, modelOptions, theme }) {
  return (
    <div className="flex flex-col gap-0.5">
      {label && (
        <span
          className="text-[10px] font-medium uppercase tracking-wider"
          style={{ color: theme.textFaint }}
        >
          {label}
        </span>
      )}
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="text-xs rounded px-2 py-1 focus:outline-none transition-colors"
        style={{
          background: theme.inputBg,
          color: theme.text,
          border: `1px solid ${theme.border}`,
        }}
        onFocus={(e) => (e.target.style.borderColor = theme.borderFocus)}
        onBlur={(e) => (e.target.style.borderColor = theme.border)}
      >
        {modelOptions.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    </div>
  );
}

function MessageBubble({ message, onCopy, isCopied, onApplyCode, theme }) {
  const isUser = message.role === "user";

  return (
    <div className={`flex gap-2.5 ${isUser ? "flex-row-reverse" : "flex-row"}`}>
      {/* Avatar */}
      <div
        className="shrink-0 w-7 h-7 rounded-full flex items-center justify-center text-xs"
        style={{
          background: isUser ? theme.accent : theme.accentDim,
          color: isUser ? "#fff" : theme.accent2 || theme.accent,
          boxShadow: isUser ? theme.glow : "none",
        }}
      >
        {isUser ? <User size={13} /> : <Bot size={13} />}
      </div>

      {/* Bubble */}
      <div
        className={`relative group max-w-[82%] flex flex-col ${isUser ? "items-end" : "items-start"}`}
      >
        {/* Model tag for assistant */}
        {!isUser && message.model && (
          <span
            className="text-[10px] mb-0.5 ml-1 font-medium"
            style={{ color: theme.textFaint }}
          >
            {message.model}
          </span>
        )}

        <div
          className="relative rounded-xl px-3.5 py-2.5 text-sm whitespace-pre-wrap break-words leading-relaxed"
          style={
            isUser
              ? {
                  background: theme.accent,
                  color: "#fff",
                  boxShadow: theme.glow,
                }
              : {
                  background: theme.cardBg,
                  color: theme.text,
                  border: `1px solid ${theme.border}`,
                }
          }
        >
          {/* Copy button — assistant only */}
          {!isUser && (
            <button
              onClick={() => onCopy(message.id, message.content)}
              className="absolute top-1.5 right-1.5 opacity-0 group-hover:opacity-100 transition-all p-1 rounded"
              style={{
                background: theme.hover,
                color: theme.textMuted,
              }}
              title="Copy message"
            >
              {isCopied ? <Check size={11} /> : <Copy size={11} />}
            </button>
          )}
          <span className={!isUser ? "pr-6" : ""}>{message.content}</span>
        </div>

        {/* Apply to File buttons — assistant messages with code blocks */}
        {!isUser &&
          onApplyCode &&
          (() => {
            const blocks = parseCodeBlocks(message.content);
            if (blocks.length === 0) return null;
            return (
              <div className="mt-2 flex flex-wrap gap-2">
                {blocks.map((block, i) => (
                  <button
                    key={i}
                    onClick={() => onApplyCode(block.code)}
                    className="flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-all hover:opacity-90"
                    style={{
                      background: theme.accentDim,
                      color: theme.accent,
                      border: `1px solid ${theme.borderFocus}`,
                    }}
                    title={`Apply this ${block.language} block to the current file`}
                  >
                    <Wand2 size={11} />
                    Apply to file{blocks.length > 1 ? ` (block ${i + 1})` : ""}
                  </button>
                ))}
              </div>
            );
          })()}
      </div>
    </div>
  );
}

function LoadingDots({ theme }) {
  return (
    <div className="flex gap-2.5 items-start">
      <div
        className="shrink-0 w-7 h-7 rounded-full flex items-center justify-center"
        style={{
          background: theme.accentDim,
          color: theme.accent2 || theme.accent,
        }}
      >
        <Bot size={13} />
      </div>
      <div
        className="rounded-xl px-4 py-3 flex gap-1.5 items-center"
        style={{
          background: theme.cardBg,
          border: `1px solid ${theme.border}`,
        }}
      >
        {[0, 150, 300].map((delay) => (
          <span
            key={delay}
            className="w-1.5 h-1.5 rounded-full animate-bounce"
            style={{
              background: theme.textMuted,
              animationDelay: `${delay}ms`,
            }}
          />
        ))}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Main component
// ---------------------------------------------------------------------------

export default function ChatPanel({
  theme,
  currentFile,
  fileContent,
  onApplyCode,
}) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [compareMode, setCompareMode] = useState(false);
  const [compareModel, setCompareModel] = useState("claude-3");
  const [selectedModel, setSelectedModel] = useState("gpt-4");
  const [smartMode, setSmartMode] = useState(false);
  const [copiedId, setCopiedId] = useState(null);
  const [showSettingsPopup, setShowSettingsPopup] = useState(false);

  const messagesEndRef = useRef(null);
  const modelOptions = buildModelOptions();

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  // ---------------------------------------------------------------------------
  // Handlers
  // ---------------------------------------------------------------------------

  const handleCopy = (id, content) => {
    navigator.clipboard.writeText(content);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;
    setError(null);

    const userText = input.trim();

    const contextPrefix = currentFile
      ? `[Context: ${currentFile.name}]\n\`\`\`\n${fileContent?.slice(0, 3000)}\n\`\`\`\n\n`
      : "";

    const userMessage = { id: Date.now(), role: "user", content: userText };
    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setIsLoading(true);

    const apiMessages = [
      {
        role: "system",
        content:
          "You are an expert AI coding assistant for Devante IDE. Be concise and accurate. When providing code, use markdown code blocks.",
      },
      ...messages.map((m) => ({ role: m.role, content: m.content })),
      { role: "user", content: contextPrefix + userText },
    ];

    try {
      if (compareMode) {
        const [resp1, resp2] = await Promise.allSettled([
          callAI(selectedModel, apiMessages),
          callAI(compareModel, apiMessages),
        ]);

        const content1 =
          resp1.status === "fulfilled"
            ? resp1.value
            : `Error: ${resp1.reason.message}`;
        const content2 =
          resp2.status === "fulfilled"
            ? resp2.value
            : `Error: ${resp2.reason.message}`;

        setMessages((prev) => [
          ...prev,
          {
            id: Date.now() + 1,
            role: "assistant",
            content: content1,
            model: selectedModel,
          },
          {
            id: Date.now() + 2,
            role: "assistant",
            content: content2,
            model: compareModel,
          },
        ]);
      } else if (smartMode) {
        const settings = getSettings();
        const plannerModel =
          settings?.modelPriorities?.planning || selectedModel;
        const coderModel = settings?.modelPriorities?.coding || selectedModel;
        const reviewerModel =
          settings?.modelPriorities?.reviewing || selectedModel;

        setMessages((prev) => [
          ...prev,
          {
            id: Date.now() + 1,
            role: "assistant",
            content: "🧠 **Planning…**",
            model: "smart-mode",
            stage: "planning",
          },
        ]);
        const plan = await callAI(plannerModel, [
          {
            role: "system",
            content:
              "You are a technical planner. Create a concise numbered implementation plan. Do not write code yet.",
          },
          { role: "user", content: userText },
        ]);

        setMessages((prev) => [
          ...prev.slice(0, -1),
          {
            id: Date.now() + 1,
            role: "assistant",
            content: "⚙️ **Implementing…**",
            model: "smart-mode",
            stage: "coding",
          },
        ]);
        const code = await callAI(coderModel, [
          {
            role: "system",
            content:
              "You are an expert software engineer. Implement the following plan with clean, well-commented code.",
          },
          {
            role: "user",
            content: `Plan:\n${plan}\n\nOriginal request: ${userText}${
              contextPrefix ? `\n\nContext:\n${contextPrefix}` : ""
            }`,
          },
        ]);

        setMessages((prev) => [
          ...prev.slice(0, -1),
          {
            id: Date.now() + 1,
            role: "assistant",
            content: "🔍 **Reviewing…**",
            model: "smart-mode",
            stage: "reviewing",
          },
        ]);
        const review = await callAI(reviewerModel, [
          {
            role: "system",
            content:
              "You are a senior code reviewer. Review the following implementation for bugs, security issues, and improvements. Be concise.",
          },
          { role: "user", content: `Implementation:\n${code}` },
        ]);

        setMessages((prev) => [
          ...prev.slice(0, -1),
          {
            id: Date.now() + 3,
            role: "assistant",
            content: `## 📋 Plan\n${plan}\n\n---\n\n## 💻 Implementation\n${code}\n\n---\n\n## 🔍 Review\n${review}`,
            model: `${plannerModel} → ${coderModel} → ${reviewerModel}`,
            stage: "complete",
          },
        ]);
      } else {
        const response = await callAI(selectedModel, apiMessages);
        setMessages((prev) => [
          ...prev,
          {
            id: Date.now() + 1,
            role: "assistant",
            content: response,
            model: selectedModel,
          },
        ]);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  // ---------------------------------------------------------------------------
  // Render
  // ---------------------------------------------------------------------------

  return (
    <div
      className="flex flex-col h-full"
      style={{ background: theme.sidebarBg, color: theme.text }}
    >
      {/* Header */}
      <div
        className="shrink-0 px-3 py-2.5 flex items-center justify-between gap-2"
        style={{
          borderBottom: `1px solid ${theme.border}`,
          background: theme.sidebarBg,
        }}
      >
        <div className="flex items-center gap-2">
          <Bot size={15} style={{ color: theme.accent2 || theme.accent }} />
          <span className="text-sm font-semibold" style={{ color: theme.text }}>
            AI Assistant
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {/* Settings popup button */}
          <button
            onClick={() => setShowSettingsPopup(prev => !prev)}
            title="Chat Settings"
            className="flex items-center gap-1 px-2 py-1 rounded text-xs font-medium transition-all"
            style={
              showSettingsPopup
                ? {
                    background: theme.accent,
                    color: "#fff",
                    boxShadow: theme.glow,
                  }
                : {
                    background: theme.cardBg,
                    color: theme.textMuted,
                    border: `1px solid ${theme.border}`,
                  }
            }
          >
            <Settings size={11} />
            Settings
            <ChevronDown size={11} style={{ transform: showSettingsPopup ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }} />
          </button>

          {/* Compare toggle */}
          <button
            onClick={() => {
              setCompareMode((prev) => !prev);
              if (smartMode) setSmartMode(false);
            }}
            title="Compare two models side-by-side"
            className="flex items-center gap-1 px-2 py-1 rounded text-xs font-medium transition-all"
            style={
              compareMode
                ? {
                    background: theme.accent,
                    color: "#fff",
                    boxShadow: theme.glow,
                  }
                : {
                    background: theme.cardBg,
                    color: theme.textMuted,
                    border: `1px solid ${theme.border}`,
                  }
            }
          >
            <GitCompare size={11} />
            Compare
          </button>

          {/* Smart Mode toggle */}
          <button
            onClick={() => {
              setSmartMode((prev) => !prev);
              if (compareMode) setCompareMode(false);
            }}
            title="Smart Mode: Plan → Code → Review pipeline"
            className="flex items-center gap-1 px-2 py-1 rounded text-xs font-medium transition-all"
            style={
              smartMode
                ? {
                    background: theme.accent2 || theme.accent,
                    color: "#fff",
                    boxShadow: theme.glowStrong || theme.glow,
                  }
                : {
                    background: theme.cardBg,
                    color: theme.textMuted,
                    border: `1px solid ${theme.border}`,
                  }
            }
          >
            <Sparkles size={11} />
            Smart
          </button>
        </div>

        {/* Settings Popup */}
        {showSettingsPopup && (
          <div
            className="absolute top-full right-0 mt-2 w-64 rounded-lg shadow-xl z-50"
            style={{
              background: theme.cardBg,
              border: `1px solid ${theme.border}`,
            }}
          >
            <div className="p-3 space-y-3">
              <div className="text-xs font-medium" style={{ color: theme.text }}>
                Quick Actions
              </div>
              <button
                onClick={() => {
                  setMessages([]);
                  setShowSettingsPopup(false);
                }}
                className="w-full text-left px-2 py-1.5 rounded text-xs hover:opacity-80 transition-opacity"
                style={{ background: theme.hover, color: theme.text }}
              >
                Clear Chat History
              </button>
              <button
                onClick={() => {
                  setCompareMode(false);
                  setSmartMode(false);
                  setShowSettingsPopup(false);
                }}
                className="w-full text-left px-2 py-1.5 rounded text-xs hover:opacity-80 transition-opacity"
                style={{ background: theme.hover, color: theme.text }}
              >
                Reset Modes
              </button>
              <div className="border-t pt-3" style={{ borderColor: theme.border }}>
                <div className="text-xs font-medium mb-2" style={{ color: theme.text }}>
                  Model Priority
                </div>
                <div className="space-y-1">
                  <div className="text-[11px]" style={{ color: theme.textMuted }}>
                    Planning: {getSettings()?.modelPriorities?.planning || 'gpt-4'}
                  </div>
                  <div className="text-[11px]" style={{ color: theme.textMuted }}>
                    Coding: {getSettings()?.modelPriorities?.coding || 'gpt-4'}
                  </div>
                  <div className="text-[11px]" style={{ color: theme.textMuted }}>
                    Reviewing: {getSettings()?.modelPriorities?.reviewing || 'gpt-4'}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Model selector(s) */}
      <div
        className="shrink-0 px-3 py-2 flex items-end gap-3"
        style={{ borderBottom: `1px solid ${theme.border}` }}
      >
        {compareMode ? (
          <>
            <ModelSelect
              value={selectedModel}
              onChange={setSelectedModel}
              label="Model A"
              modelOptions={modelOptions}
              theme={theme}
            />
            <span className="text-xs pb-1" style={{ color: theme.textFaint }}>
              vs
            </span>
            <ModelSelect
              value={compareModel}
              onChange={setCompareModel}
              label="Model B"
              modelOptions={modelOptions}
              theme={theme}
            />
          </>
        ) : (
          <ModelSelect
            value={selectedModel}
            onChange={setSelectedModel}
            label="Model"
            modelOptions={modelOptions}
            theme={theme}
          />
        )}
      </div>

      {/* File context badge */}
      {currentFile && (
        <div
          className="shrink-0 px-3 py-1.5"
          style={{
            borderBottom: `1px solid ${theme.border}`,
            background: theme.cardBg,
          }}
        >
          <span className="text-[11px]" style={{ color: theme.textMuted }}>
            📎 Context:{" "}
            <span className="font-medium" style={{ color: theme.accent }}>
              {currentFile.name}
            </span>
          </span>
        </div>
      )}

      {/* Messages area */}
      <div className="flex-1 overflow-y-auto px-3 py-3 flex flex-col gap-4 min-h-0">
        {messages.length === 0 && !isLoading && (
          <div className="flex flex-col items-center justify-center h-full gap-3 select-none">
            <div
              className="w-12 h-12 rounded-full flex items-center justify-center"
              style={{ background: theme.accentDim, boxShadow: theme.glow }}
            >
              <Bot size={24} style={{ color: theme.accent }} />
            </div>
            <p
              className="text-sm text-center max-w-[200px] leading-relaxed"
              style={{ color: theme.textFaint }}
            >
              Ask anything — about code, architecture, debugging, or concepts.
            </p>
          </div>
        )}

        {messages.map((message) => (
          <MessageBubble
            key={message.id}
            message={message}
            onCopy={handleCopy}
            isCopied={copiedId === message.id}
            onApplyCode={onApplyCode}
            theme={theme}
          />
        ))}

        {isLoading && <LoadingDots theme={theme} />}

        <div ref={messagesEndRef} />
      </div>

      {/* Error banner */}
      {error && (
        <div
          className="mx-3 mb-2 p-2.5 rounded-lg text-xs flex justify-between items-start gap-2"
          style={{
            background: theme.errorBg,
            border: `1px solid ${theme.error}`,
            color: theme.error,
          }}
        >
          <span className="leading-relaxed">{error}</span>
          <button
            onClick={() => setError(null)}
            className="shrink-0 hover:opacity-70 transition-opacity"
          >
            ✕
          </button>
        </div>
      )}

      {/* Smart mode banner */}
      {smartMode && (
        <div
          className="mx-3 mb-2 px-2.5 py-1.5 rounded-lg text-[11px] flex items-center gap-1.5"
          style={{
            background: theme.accent2Dim || theme.accentDim,
            border: `1px solid ${(theme.accent2 || theme.accent) + "40"}`,
            color: theme.accent2 || theme.accent,
          }}
        >
          <Sparkles size={11} />
          Smart Mode active — Plan → Code → Review pipeline using your priority
          models.
        </div>
      )}

      {/* Input area */}
      <div
        className="shrink-0 px-3 pb-3 pt-2"
        style={{ borderTop: `1px solid ${theme.border}` }}
      >
        <div className="flex gap-2 items-end">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={
              compareMode
                ? "Ask both models… (Enter to send)"
                : smartMode
                  ? "Describe what to build… (Enter to send)"
                  : "Ask anything… (Enter to send, Shift+Enter for newline)"
            }
            rows={3}
            disabled={isLoading}
            className="flex-1 rounded-xl px-3 py-2.5 text-sm resize-none focus:outline-none transition-all disabled:opacity-50"
            style={{
              background: theme.inputBg,
              border: `1px solid ${theme.border}`,
              color: theme.text,
            }}
            onFocus={(e) => (e.target.style.borderColor = theme.borderFocus)}
            onBlur={(e) => (e.target.style.borderColor = theme.border)}
          />
          <button
            onClick={handleSend}
            disabled={isLoading || !input.trim()}
            title="Send (Enter)"
            className="shrink-0 w-9 h-9 rounded-xl flex items-center justify-center transition-all mb-0.5"
            style={
              isLoading || !input.trim()
                ? {
                    background: theme.cardBg,
                    color: theme.textFaint,
                    border: `1px solid ${theme.border}`,
                  }
                : {
                    background: theme.accent,
                    color: "#fff",
                    boxShadow: theme.glow,
                  }
            }
            onMouseEnter={(e) => {
              if (!isLoading && input.trim()) {
                e.currentTarget.style.background = theme.accentHover;
                e.currentTarget.style.boxShadow =
                  theme.glowStrong || theme.glow;
              }
            }}
            onMouseLeave={(e) => {
              if (!isLoading && input.trim()) {
                e.currentTarget.style.background = theme.accent;
                e.currentTarget.style.boxShadow = theme.glow;
              }
            }}
          >
            <Send size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}
