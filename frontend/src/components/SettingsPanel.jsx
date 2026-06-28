import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import {
  X,
  Key,
  Server,
  Cpu,
  Zap,
  Lock,
  Save,
  Settings,
  Plus,
  Trash2,
  Sliders,
  CheckCircle,
  XCircle,
  Clock,
  Play,
  ChevronDown,
  ChevronRight,
  Search,
} from "lucide-react";

const SETTINGS_KEY = "devante-settings";

const LOAD_SETTINGS = () => {
  try {
    // Migrate old key on first load
    const old = localStorage.getItem("aria-settings");
    if (old && !localStorage.getItem(SETTINGS_KEY)) {
      localStorage.setItem(SETTINGS_KEY, old);
      localStorage.removeItem("aria-settings");
    }
    const raw = localStorage.getItem(SETTINGS_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

function SettingsPanel({ onClose }) {
  const [activeTab, setActiveTab] = useState("api-keys");
  const [collapsedSections, setCollapsedSections] = useState({});
  const [searchQuery, setSearchQuery] = useState("");

  const [apiKeys, setApiKeys] = useState(() => {
    const s = LOAD_SETTINGS();
    return s?.apiKeys ?? { openai: "", anthropic: "", groq: "", gemini: "" };
  });

  const [nvidiaConfig, setNvidiaConfig] = useState(() => {
    const s = LOAD_SETTINGS();
    return (
      s?.nvidia ?? {
        apiKey: "",
        baseUrl: "https://integrate.api.nvidia.com/v1",
        models: [],
        selectedModel: "",
      }
    );
  });
  const [nvidiaFetching, setNvidiaFetching] = useState(false);
  const [nvidiaFetchError, setNvidiaFetchError] = useState(null);
  const [nvidiaStatus, setNvidiaStatus] = useState("idle"); // idle, connected, error, offline
  const [nvidiaTesting, setNvidiaTesting] = useState(false);
  const [apiStatus, setApiStatus] = useState({
    openai: "idle",
    anthropic: "idle",
    groq: "idle",
    gemini: "idle",
  });
  const [apiTesting, setApiTesting] = useState({});

  const [customEndpoints, setCustomEndpoints] = useState(() => {
    const s = LOAD_SETTINGS();
    return s?.customEndpoints ?? [];
  });

  const [newEndpoint, setNewEndpoint] = useState({
    url: "",
    key: "",
    name: "",
  });

  const [modelPriorities, setModelPriorities] = useState(() => {
    const s = LOAD_SETTINGS();
    return (
      s?.modelPriorities ?? {
        planning: "gpt-4",
        coding: "gpt-4",
        chatting: "gpt-3.5-turbo",
        reviewing: "gpt-4",
      }
    );
  });

  const tabs = [
    { id: "api-keys", label: "API Keys", icon: Key },
    { id: "nvidia", label: "Nvidia", icon: Cpu },
    { id: "endpoints", label: "Endpoints", icon: Server },
    { id: "models", label: "Model Priorities", icon: Sliders },
    { id: "mcp", label: "MCP Servers", icon: Zap },
  ];

  const MODEL_OPTIONS = [
    { value: "gpt-4", label: "GPT-4" },
    { value: "gpt-3.5-turbo", label: "GPT-3.5 Turbo" },
    { value: "claude-3", label: "Claude 3.5 Sonnet" },
    { value: "gemini-pro", label: "Gemini Pro" },
  ];

  const ALL_MODEL_OPTIONS = [
    ...MODEL_OPTIONS,
    ...(nvidiaConfig.selectedModel 
      ? [{ value: nvidiaConfig.selectedModel, label: nvidiaConfig.selectedModel }]
      : nvidiaConfig.models.map((m) => ({ value: m, label: m }))),
  ];

  const handleSave = () => {
    localStorage.setItem(
      SETTINGS_KEY,
      JSON.stringify({
        apiKeys,
        nvidia: nvidiaConfig,
        customEndpoints,
        modelPriorities,
      }),
    );
    onClose();
  };

  const handleAddEndpoint = () => {
    if (!newEndpoint.url.trim()) return;
    setCustomEndpoints((prev) => [...prev, { ...newEndpoint, id: Date.now() }]);
    setNewEndpoint({ url: "", key: "", name: "" });
  };

  const handleRemoveEndpoint = (id) => {
    setCustomEndpoints((prev) => prev.filter((ep) => ep.id !== id));
  };

  const handleFetchNvidiaModels = async () => {
    if (!nvidiaConfig.apiKey) {
      setNvidiaFetchError("Please enter your Nvidia API key first.");
      return;
    }
    setNvidiaFetching(true);
    setNvidiaFetchError(null);
    try {
      const res = await fetch("/api/nvidia/models", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          apiKey: nvidiaConfig.apiKey,
          baseUrl: nvidiaConfig.baseUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to fetch models");
      setNvidiaConfig((prev) => ({ 
        ...prev, 
        models: data.models,
        selectedModel: data.models.length > 0 ? data.models[0] : ""
      }));
      setNvidiaStatus("connected");
    } catch (err) {
      setNvidiaFetchError(err.message);
      setNvidiaStatus("error");
    } finally {
      setNvidiaFetching(false);
    }
  };

  const handleTestNvidia = async () => {
    if (!nvidiaConfig.apiKey) {
      setNvidiaFetchError("Please enter your Nvidia API key first.");
      return;
    }
    setNvidiaTesting(true);
    setNvidiaStatus("idle");
    try {
      const res = await fetch("/api/nvidia/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          apiKey: nvidiaConfig.apiKey,
          baseUrl: nvidiaConfig.baseUrl,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setNvidiaStatus("connected");
      } else {
        setNvidiaStatus(res.status === 500 ? "offline" : "error");
        setNvidiaFetchError(data.error || "Connection failed");
      }
    } catch (err) {
      setNvidiaStatus("offline");
      setNvidiaFetchError(err.message);
    } finally {
      setNvidiaTesting(false);
    }
  };

  const handleTestApiKey = async (provider) => {
    const key = apiKeys[provider];
    if (!key) return;
    
    setApiTesting((prev) => ({ ...prev, [provider]: true }));
    setApiStatus((prev) => ({ ...prev, [provider]: "idle" }));
    
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: provider === "openai" ? "gpt-3.5-turbo" : 
                 provider === "anthropic" ? "claude-3" :
                 provider === "groq" ? "llama3-8b-8192" : "gemini-pro",
          messages: [{ role: "user", content: "test" }],
          apiKey: key,
          provider,
        }),
      });
      
      if (res.ok) {
        setApiStatus((prev) => ({ ...prev, [provider]: "connected" }));
      } else {
        setApiStatus((prev) => ({ ...prev, [provider]: "error" }));
      }
    } catch (err) {
      setApiStatus((prev) => ({ ...prev, [provider]: "offline" }));
    } finally {
      setApiTesting((prev) => ({ ...prev, [provider]: false }));
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case "connected":
        return <CheckCircle size={16} className="text-green-500" />;
      case "error":
        return <XCircle size={16} className="text-red-500" />;
      case "offline":
        return <XCircle size={16} className="text-red-500" />;
      default:
        return <Clock size={16} className="text-yellow-500" />;
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case "connected": return "bg-green-500";
      case "error": return "bg-red-500";
      case "offline": return "bg-red-500";
      default: return "bg-yellow-500";
    }
  };

  const toggleSection = (sectionId) => {
    setCollapsedSections(prev => ({
      ...prev,
      [sectionId]: !prev[sectionId]
    }));
  };

  const renderCollapsibleSection = (title, sectionId, children) => {
    const isCollapsed = collapsedSections[sectionId];
    const Icon = isCollapsed ? ChevronRight : ChevronDown;

    // Filter children based on search query
    const shouldShow = !searchQuery || title.toLowerCase().includes(searchQuery.toLowerCase());

    if (!shouldShow) return null;

    return (
      <div className="mb-4">
        <button
          onClick={() => toggleSection(sectionId)}
          className="w-full flex items-center gap-2 px-3 py-2 text-left text-gray-300 hover:bg-gray-800 rounded-lg transition-colors"
        >
          <Icon size={16} />
          <span className="font-medium">{title}</span>
        </button>
        {!isCollapsed && (
          <div className="mt-2 pl-6">
            {children}
          </div>
        )}
      </div>
    );
  };

  const filterTabs = (tabs) => {
    if (!searchQuery) return tabs;
    return tabs.filter(tab => tab.label.toLowerCase().includes(searchQuery.toLowerCase()));
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/70 flex items-center justify-center z-50"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        className="bg-gray-900 rounded-lg w-full max-w-4xl max-h-[80vh] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
        style={{ border: "1px solid #30363d" }}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-800">
          <h2 className="text-xl font-bold flex items-center gap-2">
            <Settings className="text-blue-400" />
            Settings
          </h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-800 rounded-lg transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Search Bar */}
        <div className="px-4 py-3 border-b border-gray-800">
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search settings..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-gray-800 border border-gray-700 rounded-lg text-sm text-gray-200 placeholder-gray-400 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
            />
          </div>
        </div>

        <div className="flex" style={{ height: "60vh" }}>
          {/* Sidebar */}
          <div className="w-48 border-r border-gray-800 p-2 shrink-0">
            {filterTabs(tabs).map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-colors mb-1 ${
                    activeTab === tab.id
                      ? "bg-blue-600 text-white"
                      : "text-gray-300 hover:bg-gray-800"
                  }`}
                >
                  <Icon size={16} />
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Content */}
          <div className="flex-1 p-6 overflow-auto">
            {/* API Keys Tab */}
            {activeTab === "api-keys" && (
              <div className="space-y-4">
                <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                  <Key size={18} className="text-blue-400" />
                  API Keys
                </h3>
                <div className="space-y-4">
                  {[
                    {
                      label: "OpenAI API Key",
                      key: "openai",
                      placeholder: "sk-...",
                    },
                    {
                      label: "Anthropic API Key",
                      key: "anthropic",
                      placeholder: "sk-ant-...",
                    },
                    {
                      label: "Groq API Key",
                      key: "groq",
                      placeholder: "gsk_...",
                    },
                    {
                      label: "Google Gemini API Key",
                      key: "gemini",
                      placeholder: "AIza...",
                    },
                  ].map(({ label, key, placeholder }) => (
                    <div key={key} className="space-y-2">
                      <div className="flex items-center justify-between">
                        <label className="block text-sm font-medium">
                          {label}
                        </label>
                        <div className="flex items-center gap-2">
                          {getStatusIcon(apiStatus[key])}
                          <button
                            onClick={() => handleTestApiKey(key)}
                            disabled={apiTesting[key] || !apiKeys[key]}
                            className="text-xs px-2 py-1 bg-gray-700 hover:bg-gray-600 disabled:bg-gray-800 disabled:cursor-not-allowed rounded transition-colors"
                          >
                            {apiTesting[key] ? "Testing..." : "Test"}
                          </button>
                        </div>
                      </div>
                      <input
                        type="password"
                        value={apiKeys[key]}
                        onChange={(e) =>
                          setApiKeys((prev) => ({
                            ...prev,
                            [key]: e.target.value,
                          }))
                        }
                        placeholder={placeholder}
                        className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500"
                      />
                    </div>
                  ))}
                </div>
                <div className="flex items-center gap-2 text-sm text-gray-400 mt-4">
                  <Lock size={14} />
                  <span>
                    Keys are stored locally in your browser's localStorage
                  </span>
                </div>
              </div>
            )}

            {/* Nvidia Tab */}
            {activeTab === "nvidia" && (
              <div className="space-y-5">
                <div>
                  <h3 className="text-lg font-semibold flex items-center gap-2 mb-1">
                    <Cpu size={18} className="text-green-400" />
                    Connect Nvidia
                  </h3>
                  <p className="text-sm text-gray-400">
                    Enter your Nvidia API key to connect your account and use
                    Nvidia models in Devante IDE.
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">
                    Nvidia API key
                  </label>
                  <input
                    type="password"
                    value={nvidiaConfig.apiKey}
                    onChange={(e) =>
                      setNvidiaConfig((prev) => ({
                        ...prev,
                        apiKey: e.target.value,
                      }))
                    }
                    placeholder="nvapi-..."
                    className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-green-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">
                    Endpoint Base URL
                  </label>
                  <input
                    type="text"
                    value={nvidiaConfig.baseUrl}
                    onChange={(e) =>
                      setNvidiaConfig((prev) => ({
                        ...prev,
                        baseUrl: e.target.value,
                      }))
                    }
                    className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-green-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">
                    Select Model{" "}
                    <span className="text-gray-500 font-normal">
                      (Click "Fetch All Models" first)
                    </span>
                  </label>
                  {nvidiaConfig.models.length > 0 ? (
                    <select
                      value={nvidiaConfig.selectedModel}
                      onChange={(e) =>
                        setNvidiaConfig((prev) => ({
                          ...prev,
                          selectedModel: e.target.value,
                        }))
                      }
                      className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-green-500"
                    >
                      {nvidiaConfig.models.map((model) => (
                        <option key={model} value={model}>
                          {model}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <div className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-gray-500">
                      No models loaded. Click "Fetch All Models" button.
                    </div>
                  )}
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={handleFetchNvidiaModels}
                    disabled={nvidiaFetching || !nvidiaConfig.apiKey}
                    className="flex items-center gap-2 px-4 py-2 bg-green-600 hover:bg-green-700 disabled:bg-gray-700 disabled:cursor-not-allowed rounded-lg text-sm font-medium transition-colors"
                  >
                    {nvidiaFetching ? (
                      <>
                        <span className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        Fetching…
                      </>
                    ) : (
                      <>
                        <Cpu size={14} />
                        Fetch All Models
                      </>
                    )}
                  </button>
                  <button
                    onClick={handleTestNvidia}
                    disabled={nvidiaTesting || !nvidiaConfig.apiKey}
                    className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-700 disabled:cursor-not-allowed rounded-lg text-sm font-medium transition-colors"
                  >
                    {nvidiaTesting ? (
                      <>
                        <span className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        Testing…
                      </>
                    ) : (
                      <>
                        <Play size={14} />
                        Test Connection
                      </>
                    )}
                  </button>
                </div>

                {/* Connection Status Indicator */}
                <div className="flex items-center gap-2">
                  <div className={`w-3 h-3 rounded-full ${getStatusColor(nvidiaStatus)}`} />
                  <span className="text-sm text-gray-400">
                    {nvidiaStatus === "connected" ? "Connected" :
                     nvidiaStatus === "error" ? "Connection Error" :
                     nvidiaStatus === "offline" ? "Offline" : "Not Tested"}
                  </span>
                </div>

                {nvidiaFetchError && (
                  <p className="text-sm text-red-400 bg-red-900/20 border border-red-800 rounded-lg px-3 py-2">
                    {nvidiaFetchError}
                  </p>
                )}

                {nvidiaConfig.models.length > 0 && (
                  <div>
                    <p className="text-sm font-medium mb-2 text-green-400">
                      {nvidiaConfig.models.length} model
                      {nvidiaConfig.models.length !== 1 ? "s" : ""} loaded
                    </p>
                    <div className="max-h-48 overflow-y-auto space-y-1 bg-gray-800/50 rounded-lg p-3 border border-gray-700">
                      {nvidiaConfig.models.map((m) => (
                        <div
                          key={m}
                          className="text-xs font-mono text-gray-300 py-0.5"
                        >
                          {m}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Endpoints Tab */}
            {activeTab === "endpoints" && (
              <div className="space-y-4">
                <h3 className="text-lg font-semibold mb-1 flex items-center gap-2">
                  <Server size={18} className="text-blue-400" />
                  Custom Endpoints
                </h3>
                <p className="text-sm text-gray-400 mb-4">
                  Connect to local models (Ollama, LM Studio) or custom
                  OpenAI-compatible API endpoints.
                </p>

                {/* Add new endpoint form */}
                <div className="space-y-3 p-4 bg-gray-800/50 rounded-lg border border-gray-700">
                  <div>
                    <label className="block text-sm font-medium mb-1">
                      Name
                    </label>
                    <input
                      type="text"
                      value={newEndpoint.name}
                      onChange={(e) =>
                        setNewEndpoint((prev) => ({
                          ...prev,
                          name: e.target.value,
                        }))
                      }
                      placeholder="Local Ollama"
                      className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">
                      Endpoint URL
                    </label>
                    <input
                      type="text"
                      value={newEndpoint.url}
                      onChange={(e) =>
                        setNewEndpoint((prev) => ({
                          ...prev,
                          url: e.target.value,
                        }))
                      }
                      placeholder="http://localhost:11434/v1"
                      className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">
                      API Key (optional)
                    </label>
                    <input
                      type="password"
                      value={newEndpoint.key}
                      onChange={(e) =>
                        setNewEndpoint((prev) => ({
                          ...prev,
                          key: e.target.value,
                        }))
                      }
                      placeholder="Bearer token"
                      className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  <button
                    onClick={handleAddEndpoint}
                    disabled={!newEndpoint.url.trim()}
                    className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-700 disabled:cursor-not-allowed rounded-lg text-sm transition-colors"
                  >
                    <Plus size={14} />
                    Add Endpoint
                  </button>
                </div>

                {/* Endpoint list */}
                {customEndpoints.length > 0 ? (
                  <div className="space-y-2">
                    {customEndpoints.map((ep) => (
                      <div
                        key={ep.id}
                        className="flex items-center justify-between p-3 bg-gray-800 rounded-lg border border-gray-700"
                      >
                        <div>
                          <p className="text-sm font-medium">
                            {ep.name || ep.url}
                          </p>
                          <p className="text-xs text-gray-400">{ep.url}</p>
                        </div>
                        <button
                          onClick={() => handleRemoveEndpoint(ep.id)}
                          className="p-1 hover:bg-gray-700 rounded transition-colors text-gray-400 hover:text-red-400"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center text-gray-500 py-6">
                    <Server size={36} className="mx-auto mb-3 opacity-50" />
                    <p className="text-sm">No custom endpoints configured</p>
                  </div>
                )}
              </div>
            )}

            {/* Model Priorities Tab */}
            {activeTab === "models" && (
              <div className="space-y-4">
                <h3 className="text-lg font-semibold mb-1 flex items-center gap-2">
                  <Sliders size={18} className="text-blue-400" />
                  Model Priorities
                </h3>
                <p className="text-sm text-gray-400 mb-4">
                  Assign specific models for different stages of the Smart Mode
                  pipeline.
                </p>
                <div className="space-y-4">
                  {[
                    { label: "Planning", key: "planning" },
                    { label: "Coding", key: "coding" },
                    { label: "Chatting", key: "chatting" },
                    { label: "Reviewing", key: "reviewing" },
                  ].map(({ label, key }) => (
                    <div key={key}>
                      <label className="block text-sm font-medium mb-2">
                        {label}
                      </label>
                      <select
                        value={modelPriorities[key]}
                        onChange={(e) =>
                          setModelPriorities((prev) => ({
                            ...prev,
                            [key]: e.target.value,
                          }))
                        }
                        className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500"
                      >
                        {ALL_MODEL_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* MCP Servers Tab */}
            {activeTab === "mcp" && (
              <div className="space-y-4">
                <h3 className="text-lg font-semibold mb-1 flex items-center gap-2">
                  <Zap size={18} className="text-blue-400" />
                  MCP Servers
                </h3>
                <p className="text-sm text-gray-400 mb-4">
                  Connect Model Context Protocol servers to extend AI
                  capabilities.
                </p>
                <div className="text-center text-gray-500 py-8">
                  <Zap size={48} className="mx-auto mb-4 opacity-50" />
                  <p className="text-sm">MCP server integration coming soon</p>
                  <p className="text-xs mt-2 text-gray-600">
                    Will support databases, APIs, and local system tools
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 p-4 border-t border-gray-800">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-800 hover:bg-gray-700 rounded-lg text-sm transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded-lg text-sm transition-colors flex items-center gap-2"
          >
            <Save size={16} />
            Save Settings
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

export default SettingsPanel;
