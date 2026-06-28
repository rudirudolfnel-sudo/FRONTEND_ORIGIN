import React, { useState, useEffect, useCallback, useRef, lazy, Suspense } from "react";
import { AnimatePresence } from "framer-motion";
import { X, ChevronRight, Bug, Puzzle, Database, Bot, Loader2 } from "lucide-react";
import { motion } from "framer-motion";
import Editor from "@monaco-editor/react";
import { io } from "socket.io-client";
import {
  THEMES,
  DEFAULT_THEME,
  DEFAULT_SETTINGS,
  defineMonacoThemes,
} from "./themes";

// API URL configuration for Firebase Functions
const API_URL = import.meta.env.VITE_API_URL || window.location.origin;

// Layout components
import MenuBar from "./components/MenuBar";
import ActivityBar from "./components/ActivityBar";
import HeaderBar from "./components/HeaderBar";
import StatusBar from "./components/StatusBar";
import BreadcrumbsBar from "./components/panels/BreadcrumbsBar";

// Sidebar panels
import FileExplorer from "./components/FileExplorer";
import GitPanel from "./components/GitPanel";
import ExtensionsPanel from "./components/ExtensionsPanel";
import GitHubPanel from "./components/GitHubPanel";
import HuggingFacePanel from "./components/HuggingFacePanel";

// Right panel - lazy loaded
const AgentPanel = lazy(() => import("./components/panels/AgentPanel"));

// Bottom panel
import BottomPanel from "./components/BottomPanel";

// Overlays - lazy loaded for heavy components
const CommandPalette = lazy(() => import("./components/overlays/CommandPalette"));
const InlineAIPrompt = lazy(() => import("./components/overlays/InlineAIPrompt"));
const HelpModal = lazy(() => import("./components/overlays/HelpModal"));
const FullSettingsPanel = lazy(() => import("./components/FullSettingsPanel"));
import StartupAnimation from "./components/StartupAnimation";
import ErrorBoundary from "./components/ErrorBoundary";

// Loading fallback for lazy-loaded components
function LoadingFallback({ theme }) {
  return (
    <div 
      className="flex items-center justify-center"
      style={{ 
        background: theme.bg, 
        color: theme.text,
        minHeight: '200px'
      }}
    >
      <Loader2 className="animate-spin" size={24} />
    </div>
  );
}

// ─── Settings persistence ─────────────────────────────────────────────────────

const SETTINGS_KEY = "devante-settings";

function loadSettings() {
  try {
    const old = localStorage.getItem("aria-settings");
    if (old && !localStorage.getItem(SETTINGS_KEY)) {
      localStorage.setItem(SETTINGS_KEY, old);
      localStorage.removeItem("aria-settings");
    }
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

// ─── Language detection ───────────────────────────────────────────────────────

function getLanguage(filename) {
  if (!filename) return "plaintext";
  const ext = filename.split(".").pop().toLowerCase();
  const map = {
    js: "javascript",
    jsx: "javascript",
    mjs: "javascript",
    ts: "typescript",
    tsx: "typescript",
    css: "css",
    scss: "css",
    less: "css",
    html: "html",
    htm: "html",
    json: "json",
    jsonc: "json",
    md: "markdown",
    mdx: "markdown",
    py: "python",
    rs: "rust",
    go: "go",
    java: "java",
    c: "c",
    h: "c",
    cpp: "cpp",
    cc: "cpp",
    cxx: "cpp",
    hpp: "cpp",
    cs: "csharp",
    php: "php",
    rb: "ruby",
    sh: "shell",
    bash: "shell",
    zsh: "shell",
    yml: "yaml",
    yaml: "yaml",
    xml: "xml",
    sql: "sql",
    toml: "ini",
    env: "ini",
  };
  return map[ext] || "plaintext";
}

// ─── Sidebar stub for unimplemented views ─────────────────────────────────────

function SidebarStub({ theme, title, description, icon: Icon }) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        height: "100%",
        padding: 24,
        textAlign: "center",
        opacity: 0.5,
      }}
    >
      <Icon size={32} style={{ color: theme.accent, marginBottom: 12 }} />
      <p
        style={{
          fontSize: 13,
          fontWeight: 600,
          color: theme.text,
          margin: "0 0 6px",
        }}
      >
        {title}
      </p>
      <p style={{ fontSize: 11, color: theme.textMuted, margin: 0 }}>
        {description}
      </p>
    </div>
  );
}

// ─── App ──────────────────────────────────────────────────────────────────────

export default function App() {
  // ── Settings & theme ─────────────────────────────────────────────────────
  const [settings, setSettings] = useState(() => loadSettings());
  const theme =
    THEMES[settings.appearance?.theme || DEFAULT_THEME] ||
    THEMES[DEFAULT_THEME];

  // ── Startup ──────────────────────────────────────────────────────────────
  const [showStartup, setShowStartup] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setShowStartup(false), 3200);
    return () => clearTimeout(t);
  }, []);

  // ── Layout ───────────────────────────────────────────────────────────────
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [sidebarView, setSidebarView] = useState("explorer");
  const [sidebarWidth, setSidebarWidth] = useState(240);
  const [aiPanelOpen, setAiPanelOpen] = useState(true);
  const [bottomPanelOpen, setBottomPanelOpen] = useState(true);
  const [bottomPanelHeight, setBottomPanelHeight] = useState(220);
  const [showZenMode, setShowZenMode] = useState(false);
  const [editorSplit, setEditorSplit] = useState(null); // null, 'horizontal', 'vertical'
  const [splitRatio, setSplitRatio] = useState(0.5);
  const [isResizingSplit, setIsResizingSplit] = useState(false);

  // ── Editor tabs ──────────────────────────────────────────────────────────
  const [openTabs, setOpenTabs] = useState([]);
  const [activeTabIdx, setActiveTabIdx] = useState(0);
  const currentFile = openTabs[activeTabIdx]?.file || null;
  const fileContent = openTabs[activeTabIdx]?.content ?? "";

  // ── Workspace & git ──────────────────────────────────────────────────────
  const [workspacePath, setWorkspacePath] = useState(null);
  const [files, setFiles] = useState([]);
  const [gitBranch, setGitBranch] = useState(null);
  const [saveStatus, setSaveStatus] = useState(null);
  const [isCommitting, setIsCommitting] = useState(false);
  const [blameData, setBlameData] = useState(null);
  
  // Create currentProject object for GitHub panel
  const currentProject = workspacePath ? { path: workspacePath } : null;

  // ── Socket.io for Memory Server streaming ──────────────────────────────────
  const [socket, setSocket] = useState(null);

  useEffect(() => {
    // Initialize Socket.io connection
    const socketInstance = io('http://localhost:3001');
    setSocket(socketInstance);

    // Subscribe to memory server updates
    socketInstance.emit('memory:subscribe', { 
      sessionId: null, 
      projectId: workspacePath 
    });

    // Listen for skill updates
    socketInstance.on('memory:skill:updated', (data) => {
      console.log('Skill updated:', data);
      // Trigger refresh of HF resources in relevant components
      // This will be picked up by HuggingFacePanel's useEffect
    });

    // Listen for embedding updates
    socketInstance.on('memory:embedding:updated', (data) => {
      console.log('Embedding updated:', data);
    });

    // Listen for RAG index updates
    socketInstance.on('memory:rag:updated', (data) => {
      console.log('RAG index updated:', data);
    });

    // Cleanup on unmount
    return () => {
      socketInstance.emit('memory:unsubscribe', { 
        sessionId: null, 
        projectId: workspacePath 
      });
      socketInstance.disconnect();
    };
  }, [workspacePath]);

  // ── Status ───────────────────────────────────────────────────────────────
  const [problems, _setProblems] = useState([]);
  const [outputLog, _setOutputLog] = useState("");
  const [cursorLine, setCursorLine] = useState(1);
  const [cursorCol, setCursorCol] = useState(1);
  const [activeAIModel, setActiveAIModel] = useState(
    () => loadSettings()?.ai?.defaultModel || "gpt-4",
  );

  // ── AI Panel ─────────────────────────────────────────────────────────────
  const [activeAITab, setActiveAITab] = useState("chat");
  const [agentTasks, setAgentTasks] = useState([]);
  const [toolCallLogs, setToolCallLogs] = useState([]);
  const [chatHistory, setChatHistory] = useState([]);
  const [tokenUsage, setTokenUsage] = useState({
    used: 0,
    limit: 8192,
    cost: 0,
  });
  const [isAgentRunning, setIsAgentRunning] = useState(false);

  // ── Bottom panel ─────────────────────────────────────────────────────────
  const [activeBottomTab, setActiveBottomTab] = useState("terminal");

  // ── Overlays ─────────────────────────────────────────────────────────────
  const [showSettings, setShowSettings] = useState(false);
  const [showCommandPalette, setShowCommandPalette] = useState(false);
  const [showInlineAIPrompt, setShowInlineAIPrompt] = useState(false);
  const [showHelpModal, setShowHelpModal] = useState(null); // 'docs'|'about'|'releases'|'shortcuts'
  const [showWorkspaceModal, setShowWorkspaceModal] = useState(false);
  const [workspaceInput, setWorkspaceInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  // ── Refs ─────────────────────────────────────────────────────────────────
  const sidebarResizing = useRef(false);
  const bottomResizing = useRef(false);
  const autoSaveTimer = useRef(null);
  const monacoEditorRef = useRef(null);

  // ── Resize handlers ───────────────────────────────────────────────────────

  const startSidebarResize = (e) => {
    sidebarResizing.current = true;
    const startX = e.clientX;
    const startW = sidebarWidth;
    const onMove = (me) => {
      if (!sidebarResizing.current) return;
      setSidebarWidth(
        Math.max(160, Math.min(480, startW + me.clientX - startX)),
      );
    };
    const onUp = () => {
      sidebarResizing.current = false;
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
  };

  const startBottomResize = (e) => {
    bottomResizing.current = true;
    const startY = e.clientY;
    const startH = bottomPanelHeight;
    const onMove = (me) => {
      if (!bottomResizing.current) return;
      setBottomPanelHeight(
        Math.max(80, Math.min(600, startH - (me.clientY - startY))),
      );
    };
    const onUp = () => {
      bottomResizing.current = false;
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
  };

  // ── Save file — defined before its useEffect ──────────────────────────────

  const handleSaveFile = useCallback(async () => {
    const tab = openTabs[activeTabIdx];
    if (!tab) return;
    setSaveStatus("saving");
    try {
      const res = await fetch("/api/file", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ filePath: tab.file.path, content: tab.content }),
      });
      if (res.ok) {
        setOpenTabs((prev) =>
          prev.map((t, i) =>
            i === activeTabIdx ? { ...t, isDirty: false } : t,
          ),
        );
        setSaveStatus("saved");
        setTimeout(() => setSaveStatus(null), 1800);
      } else {
        setSaveStatus("error");
        setTimeout(() => setSaveStatus(null), 3000);
      }
    } catch {
      setSaveStatus("error");
      setTimeout(() => setSaveStatus(null), 3000);
    }
  }, [openTabs, activeTabIdx]);

  // ── Global keyboard shortcuts ─────────────────────────────────────────────

  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "s") {
        e.preventDefault();
        handleSaveFile();
      }
      if ((e.ctrlKey || e.metaKey) && e.key === "k") {
        e.preventDefault();
        setShowInlineAIPrompt(true);
      }
      if (
        (e.ctrlKey || e.metaKey) &&
        (e.key === "p" || (e.shiftKey && e.key === "P"))
      ) {
        e.preventDefault();
        setShowCommandPalette(true);
      }
      if (e.key === "Escape") {
        setShowCommandPalette(false);
        setShowInlineAIPrompt(false);
      }
      // Split editor shortcuts
      if ((e.ctrlKey || e.metaKey) && e.key === "v" && !e.shiftKey) {
        e.preventDefault();
        setEditorSplit(editorSplit === 'horizontal' ? null : 'horizontal');
      }
      if (e.altKey && e.key === "v") {
        e.preventDefault();
        setEditorSplit(editorSplit === 'vertical' ? null : 'vertical');
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [handleSaveFile, editorSplit]);

  // ── File operations ───────────────────────────────────────────────────────

  const loadFiles = async () => {
    try {
      const r = await fetch("/api/files");
      if (!r.ok) return;
      const d = await r.json();
      setFiles(d.files || []);
    } catch {}
  };

  const handleFileSelect = async (file) => {
    if (file.type !== "file") return;
    const existing = openTabs.findIndex((t) => t.file.path === file.path);
    if (existing >= 0) {
      setActiveTabIdx(existing);
      return;
    }
    try {
      const r = await fetch(
        `/api/file?filePath=${encodeURIComponent(file.path)}`,
      );
      if (!r.ok) return;
      const d = await r.json();
      setOpenTabs((prev) => {
        const next = [...prev, { file, content: d.content, isDirty: false }];
        setActiveTabIdx(next.length - 1);
        return next;
      });
    } catch {}
  };

  const handleCloseTab = (idx) => {
    setOpenTabs((prev) => prev.filter((_, i) => i !== idx));
    setActiveTabIdx((prev) => Math.min(prev, Math.max(0, openTabs.length - 2)));
  };

  const handleContentChange = (value) => {
    setOpenTabs((prev) =>
      prev.map((t, i) =>
        i === activeTabIdx ? { ...t, content: value, isDirty: true } : t,
      ),
    );
    if (settings.editor?.autoSave === "afterDelay") {
      clearTimeout(autoSaveTimer.current);
      autoSaveTimer.current = setTimeout(
        () => handleSaveFile(),
        settings.editor?.autoSaveDelay || 1000,
      );
    }
  };

  const handleApplyCode = (code) => {
    setOpenTabs((prev) =>
      prev.map((t, i) =>
        i === activeTabIdx ? { ...t, content: code, isDirty: true } : t,
      ),
    );
  };

  const handleCreateFile = async (parentPath, name, type = "file") => {
    const fp = parentPath ? `${parentPath}/${name}` : name;
    await fetch("/api/file/new", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ filePath: fp, type }),
    });
    loadFiles();
  };

  const handleDeleteFile = async (filePath) => {
    setOpenTabs((prev) => {
      const next = prev.filter((t) => t.file.path !== filePath);
      setActiveTabIdx((p) => Math.min(p, Math.max(0, next.length - 1)));
      return next;
    });
    await fetch("http://localhost:3001/api/file", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ filePath }),
    });
    loadFiles();
  };

  const handleRenameFile = async (filePath, newName) => {
    const parts = filePath.replace(/\\/g, "/").split("/");
    parts[parts.length - 1] = newName;
    await fetch("http://localhost:3001/api/file", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ filePath, newPath: parts.join("/") }),
    });
    loadFiles();
  };

  // ── Workspace & git ───────────────────────────────────────────────────────

  const handleWorkspaceSelect = async (p) => {
    try {
      const r = await fetch("/api/workspace", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ path: p }),
      });
      if (r.ok) {
        setWorkspacePath(p);
        loadFiles();
      }
    } catch {}
  };

  const handleWorkspaceSubmit = async () => {
    const t = workspaceInput.trim();
    if (!t) return;
    await handleWorkspaceSelect(t);
    setShowWorkspaceModal(false);
    setWorkspaceInput("");
  };

  useEffect(() => {
    if (!workspacePath) return;
    const poll = async () => {
      try {
        const r = await fetch("/api/git/status");
        if (r.ok) {
          const d = await r.json();
          setGitBranch(d.branch || null);
        }
      } catch {}
    };
    poll();
    const id = setInterval(poll, 15000);
    return () => clearInterval(id);
  }, [workspacePath]);

  // Auto-commit to GitHub
  useEffect(() => {
    const githubEnabled = settings?.github?.enabled;
    const autoCommit = settings?.github?.autoCommit;
    const autoCommitInterval = settings?.github?.autoCommitInterval || 2;
    const selectedRepo = settings?.github?.selectedRepo;

    if (!githubEnabled || !autoCommit || !selectedRepo || !workspacePath) return;

    const autoCommitFn = async () => {
      try {
        setIsCommitting(true);
        // Check if there are changes to commit
        const statusRes = await fetch("/api/git/status");
        if (statusRes.ok) {
          const statusData = await statusRes.json();
          if (statusData.hasChanges) {
            // Commit changes
            await fetch("/api/git/commit", {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ 
                message: `Auto-commit: ${new Date().toISOString()}`,
                path: workspacePath 
              }),
            });
            // Push to GitHub
            await fetch("/api/git/push", {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ path: workspacePath }),
            });
          }
        }
      } catch (err) {
        console.error('Auto-commit error:', err);
      } finally {
        setIsCommitting(false);
      }
    };

    const intervalId = setInterval(autoCommitFn, autoCommitInterval * 60 * 1000);
    return () => clearInterval(intervalId);
  }, [settings?.github, workspacePath]);

  // Git blame - fetch blame data when inline blame is enabled
  useEffect(() => {
    const showInlineBlame = settings?.git?.showInlineBlame;
    if (!showInlineBlame || !currentFile?.path || !workspacePath) {
      setBlameData(null);
      return;
    }

    const fetchBlame = async () => {
      try {
        const relativePath = currentFile.path.replace(workspacePath, '').replace(/^[\/\\]/, '');
        const res = await fetch(`/api/git/blame?filePath=${encodeURIComponent(relativePath)}`);
        if (res.ok) {
          const data = await res.json();
          setBlameData(data.blameData);
        }
      } catch (err) {
        console.error('Error fetching blame data:', err);
      }
    };

    fetchBlame();
  }, [settings?.git?.showInlineBlame, currentFile?.path, workspacePath]);

  // ── handleRunFile ─────────────────────────────────────────────────────────

  const handleRunFile = () => {
    if (!currentFile) return;
    setBottomPanelOpen(true);
    setActiveBottomTab("terminal");
  };

  // ── handleCommand — dispatches all menu / palette commands ────────────────

  const handleCommand = (cmd) => {
    switch (cmd) {
      case "file.new": {
        const newTab = {
          file: {
            name: `untitled-${openTabs.length + 1}`,
            path: `untitled-${Date.now()}`,
          },
          content: "",
          isDirty: true,
        };
        setOpenTabs((p) => {
          const next = [...p, newTab];
          setActiveTabIdx(next.length - 1);
          return next;
        });
        break;
      }
      case "file.new-window":
        window.open(window.location.href, "_blank");
        break;
      case "file.open":
      case "file.open-workspace":
        setShowWorkspaceModal(true);
        break;
      case "file.save":
        handleSaveFile();
        break;
      case "file.save-all": {
        const dirtyTabs = openTabs.filter((t) => t.isDirty);
        dirtyTabs.forEach(async (tab) => {
          await fetch("http://localhost:3001/api/file", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              filePath: tab.file.path,
              content: tab.content,
            }),
          });
        });
        setOpenTabs((prev) => prev.map((t) => ({ ...t, isDirty: false })));
        setSaveStatus("saved");
        setTimeout(() => setSaveStatus(null), 1800);
        break;
      }
      case "file.save-as":
        handleSaveFile();
        break;
      case "file.close-tab":
        handleCloseTab(activeTabIdx);
        break;
      case "file.close-workspace":
        setWorkspacePath(null);
        setFiles([]);
        setOpenTabs([]);
        break;
      case "file.preferences":
        setShowSettings(true);
        break;
      case "view.command-palette":
      case "go.to-file":
        setShowCommandPalette(true);
        break;
      case "view.explorer":
        setSidebarView("explorer");
        setSidebarOpen(true);
        break;
      case "view.search":
        setSidebarView("search");
        setSidebarOpen(true);
        break;
      case "view.git":
        setSidebarView("git");
        setSidebarOpen(true);
        break;
      case "view.github":
        setSidebarView("github");
        setSidebarOpen(true);
        break;
      case "view.huggingface":
        setSidebarView("huggingface");
        setSidebarOpen(true);
        break;
      case "view.run-debug":
        setSidebarView("run-debug");
        setSidebarOpen(true);
        break;
      case "view.extensions":
        setSidebarView("extensions");
        setSidebarOpen(true);
        break;
      case "view.ai-context":
        setSidebarView("ai-context");
        setSidebarOpen(true);
        break;
      case "view.agent":
        setSidebarView("agent");
        setSidebarOpen(true);
        break;
      case "view.terminal":
        setBottomPanelOpen((p) => !p);
        setActiveBottomTab("terminal");
        break;
      case "view.problems":
        setBottomPanelOpen(true);
        setActiveBottomTab("problems");
        break;
      case "view.output":
        setBottomPanelOpen(true);
        setActiveBottomTab("output");
        break;
      case "view.debug-console":
        setBottomPanelOpen(true);
        setActiveBottomTab("debug");
        break;
      case "view.ai-panel":
        setAiPanelOpen((p) => !p);
        break;
      case "view.toggle-sidebar":
        setSidebarOpen((p) => !p);
        break;
      case "view.zen-mode":
        setShowZenMode((p) => !p);
        break;
      case "view.split-editor-right":
        setEditorSplit(editorSplit === 'horizontal' ? null : 'horizontal');
        break;
      case "view.split-editor-down":
        setEditorSplit(editorSplit === 'vertical' ? null : 'vertical');
        break;
      case "view.full-screen":
        if (!document.fullscreenElement) {
          document.documentElement.requestFullscreen?.();
        } else {
          document.exitFullscreen?.();
        }
        break;
      case "agent.open-chat":
        setAiPanelOpen(true);
        setActiveAITab("chat");
        break;
      case "agent.inline-edit":
      case "edit.ai-inline":
        setShowInlineAIPrompt(true);
        break;
      case "agent.new-task":
        setAiPanelOpen(true);
        setActiveAITab("agent");
        break;
      case "agent.view-plan":
        setAiPanelOpen(true);
        setActiveAITab("agent");
        break;
      case "agent.stop":
        setIsAgentRunning(false);
        break;
      case "agent.token-usage":
        setAiPanelOpen(true);
        setActiveAITab("tokens");
        break;
      case "terminal.new":
      case "terminal.clear":
        setBottomPanelOpen(true);
        setActiveBottomTab("terminal");
        break;
      case "run.run-file":
        handleRunFile();
        break;
      case "help.documentation":
        setShowHelpModal("docs");
        break;
      case "help.keyboard-shortcuts":
        setShowHelpModal("shortcuts");
        break;
      case "help.release-notes":
        setShowHelpModal("releases");
        break;
      case "help.about":
        setShowHelpModal("about");
        break;
      case "help.report-issue":
        window.open("https://github.com/devante-ide/issues", "_blank");
        break;
      case "help.community":
        window.open("https://discord.gg/devante-ide", "_blank");
        break;
      default:
        console.log("[Devante IDE] Command:", cmd);
    }
  };

  // ── Monaco hooks ──────────────────────────────────────────────────────────

  const handleEditorBeforeMount = (monaco) => {
    defineMonacoThemes(monaco);
  };

  const handleEditorDidMount = (editor) => {
    monacoEditorRef.current = editor;
    editor.onDidChangeCursorPosition((e) => {
      setCursorLine(e.position.lineNumber);
      setCursorCol(e.position.column);
    });
  };

  // Update inline blame decorations when blame data changes
  useEffect(() => {
    if (!monacoEditorRef.current || !blameData) return;

    const editor = monacoEditorRef.current;
    const decorations = blameData.map((blame, index) => ({
      range: new monaco.Range(index + 1, 1, index + 1, 1),
      options: {
        afterContentClassName: 'git-blame-decoration',
        after: {
          content: ` ${blame.author} • ${new Date(blame.date).toLocaleDateString()}`,
          inlineClassName: 'git-blame-inline',
          inlineClassNameAffectsLetterSpacing: true,
        },
      },
    }));

    const decorationIds = editor.deltaDecorations([], decorations);
    
    return () => {
      if (monacoEditorRef.current) {
        monacoEditorRef.current.deltaDecorations(decorationIds, []);
      }
    };
  }, [blameData]);

  // ── Editor options from settings ──────────────────────────────────────────

  const editorOptions = {
    fontFamily: settings.editor?.fontFamily || "JetBrains Mono",
    fontSize: settings.editor?.fontSize || 14,
    lineHeight: settings.editor?.lineHeight || 1.65,
    tabSize: settings.editor?.tabSize || 2,
    wordWrap: settings.editor?.wordWrap || "on",
    minimap: { enabled: settings.editor?.minimap || false },
    lineNumbers: settings.editor?.lineNumbers || "on",
    cursorStyle: settings.editor?.cursorStyle || "line",
    cursorBlinking: settings.editor?.cursorBlinking || "smooth",
    bracketPairColorization: {
      enabled: settings.editor?.bracketPairColorization !== false,
    },
    smoothScrolling: settings.editor?.smoothScrolling !== false,
    renderWhitespace: settings.editor?.renderWhitespace || "none",
    folding: settings.editor?.folding !== false,
    automaticLayout: true,
    scrollBeyondLastLine: false,
    roundedSelection: false,
    suggest: { enabled: true },
  };

  // ── Sidebar label helper ──────────────────────────────────────────────────

  const sidebarLabel =
    {
      explorer: "Explorer",
      search: "Search",
      git: "Source Control",
      github: "GitHub",
      huggingface: "Hugging Face",
      "run-debug": "Run & Debug",
      extensions: "Extensions",
      "ai-context": "AI Context",
      agent: "Agent Center",
    }[sidebarView] || sidebarView;

  // ── Startup splash ────────────────────────────────────────────────────────

  if (showStartup) {
    return (
      <StartupAnimation
        theme={theme}
        onComplete={() => setShowStartup(false)}
      />
    );
  }

  // ── Zen mode ─────────────────────────────────────────────────────────────

  if (showZenMode) {
    return (
      <div
        style={{
          height: "100vh",
          width: "100vw",
          background: theme.editorBg,
          color: theme.text,
        }}
      >
        {currentFile ? (
          <Editor
            height="100%"
            language={getLanguage(currentFile?.name)}
            value={fileContent}
            onChange={handleContentChange}
            theme={theme.monacoTheme}
            beforeMount={handleEditorBeforeMount}
            onMount={handleEditorDidMount}
            options={editorOptions}
          />
        ) : (
          <div
            style={{
              height: "100%",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <p style={{ color: theme.textFaint }}>
              Zen Mode — Press Ctrl+K Z to exit
            </p>
          </div>
        )}
        <button
          onClick={() => setShowZenMode(false)}
          style={{
            position: "fixed",
            top: 8,
            right: 8,
            background: theme.cardBg,
            border: `1px solid ${theme.border}`,
            borderRadius: 6,
            padding: "4px 10px",
            color: theme.textMuted,
            cursor: "pointer",
            fontSize: 11,
          }}
        >
          Exit Zen
        </button>
      </div>
    );
  }

  // ── Main IDE shell ────────────────────────────────────────────────────────

  return (
    <div
      style={{
        height: "100vh",
        width: "100vw",
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
        background: theme.appBg,
        color: theme.text,
        "--accent": theme.accent,
        "--scrollbar-thumb": theme.scrollbarThumb,
        "--scrollbar-hover": theme.scrollbarHover,
      }}
    >
      {/* ── Menu Bar ──────────────────────────────────────────────────────── */}
      <MenuBar
        theme={theme}
        onCommand={handleCommand}
        workspacePath={workspacePath}
      />

      {/* ── Header Bar ────────────────────────────────────────────────────── */}
      <HeaderBar
        theme={theme}
        workspacePath={workspacePath}
        currentFile={currentFile}
        openTabs={openTabs}
        activeTabIdx={activeTabIdx}
        isAgentRunning={isAgentRunning}
        aiPanelOpen={aiPanelOpen}
        sidebarOpen={sidebarOpen}
        bottomPanelOpen={bottomPanelOpen}
        onOpenCommandPalette={() => setShowCommandPalette(true)}
        onToggleSidebar={() => setSidebarOpen((p) => !p)}
        onToggleAIPanel={() => setAiPanelOpen((p) => !p)}
        onToggleBottomPanel={() => setBottomPanelOpen((p) => !p)}
        onRunFile={handleRunFile}
        onStopAgent={() => setIsAgentRunning(false)}
        onOpenSettings={() => setShowSettings(true)}
      />

      {/* ── Main body ─────────────────────────────────────────────────────── */}
      <div style={{ flex: 1, display: "flex", overflow: "hidden" }}>
        {/* ── Activity Bar ──────────────────────────────────────────────── */}
        <ActivityBar
          theme={theme}
          activeView={sidebarOpen ? sidebarView : null}
          onViewChange={(view) => {
            if (view === null || (sidebarOpen && sidebarView === view)) {
              setSidebarOpen((p) => !p);
            } else {
              setSidebarView(view);
              setSidebarOpen(true);
            }
          }}
          aiPanelOpen={aiPanelOpen}
          onToggleAI={() => setAiPanelOpen((p) => !p)}
          onOpenSettings={() => setShowSettings(true)}
        />

        {/* ── Sidebar ───────────────────────────────────────────────────── */}
        {sidebarOpen && (
          <div
            style={{
              width: sidebarWidth,
              display: "flex",
              flexShrink: 0,
              borderRight: `1px solid ${theme.border}`,
              background: theme.sidebarBg,
              position: "relative",
            }}
          >
            <div
              style={{
                flex: 1,
                display: "flex",
                flexDirection: "column",
                overflow: "hidden",
              }}
            >
              {/* Sidebar header */}
              <div
                style={{
                  height: 32,
                  display: "flex",
                  alignItems: "center",
                  padding: "0 10px",
                  borderBottom: `1px solid ${theme.border}`,
                  flexShrink: 0,
                }}
              >
                <span
                  style={{
                    fontSize: 10,
                    fontWeight: 700,
                    letterSpacing: "0.1em",
                    color: theme.textMuted,
                    textTransform: "uppercase",
                  }}
                >
                  {sidebarLabel}
                </span>
              </div>

              {/* Sidebar content */}
              <div style={{ flex: 1, overflow: "hidden" }}>
                <ErrorBoundary>
                  {sidebarView === "explorer" && (
                    <FileExplorer
                      theme={theme}
                      files={files}
                      onFileSelect={handleFileSelect}
                      onRefresh={loadFiles}
                      selectedFile={currentFile}
                      onCreateFile={handleCreateFile}
                      onDeleteFile={handleDeleteFile}
                      onRenameFile={handleRenameFile}
                      onOpenWorkspace={() => setShowWorkspaceModal(true)}
                      workspacePath={workspacePath}
                    />
                  )}

                  {sidebarView === "search" && (
                    <div style={{ padding: 8 }}>
                      <input
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search files…"
                        autoFocus
                        style={{
                          width: "100%",
                          background: theme.inputBg,
                          border: `1px solid ${theme.border}`,
                          borderRadius: 6,
                          padding: "6px 10px",
                          fontSize: 12,
                          color: theme.text,
                          outline: "none",
                          boxSizing: "border-box",
                        }}
                      />
                      {searchQuery && (
                        <p
                          style={{
                            fontSize: 11,
                            color: theme.textMuted,
                            marginTop: 8,
                            padding: "0 2px",
                          }}
                        >
                          Searching for "{searchQuery}"…
                        </p>
                      )}
                    </div>
                  )}

                  {sidebarView === "git" && (
                    <GitPanel theme={theme} workspacePath={workspacePath} />
                  )}

                  {sidebarView === "github" && (
                    <GitHubPanel theme={theme} settings={settings} currentProject={currentProject} isCommitting={isCommitting} />
                  )}

                  {sidebarView === "huggingface" && (
                    <HuggingFacePanel theme={theme} settings={settings} />
                  )}

                  {sidebarView === "run-debug" && (
                    <SidebarStub
                      theme={theme}
                      title="Run & Debug"
                      description="Start a debug session to inspect variables, set breakpoints, and step through code."
                      icon={Bug}
                    />
                  )}

                  {sidebarView === "extensions" && (
                    <ExtensionsPanel theme={theme} />
                  )}

                  {sidebarView === "ai-context" && (
                    <SidebarStub
                      theme={theme}
                      title="AI Context Manager"
                      description="Manage which files and directories are included in the AI's context window."
                      icon={Database}
                    />
                  )}

                  {sidebarView === "agent" && (
                    <SidebarStub
                      theme={theme}
                      title="Agent Command Center"
                      description="Long-running autonomous agent tasks. Open the AI panel and go to the Plan tab to get started."
                      icon={Bot}
                    />
                  )}
                </ErrorBoundary>
              </div>
            </div>

            {/* Sidebar resize handle */}
            <div
              onMouseDown={startSidebarResize}
              className="resize-handle-x"
              style={{
                position: "absolute",
                right: 0,
                top: 0,
                bottom: 0,
                width: 4,
                cursor: "col-resize",
                zIndex: 10,
              }}
            />
          </div>
        )}

        {/* ── Editor + Bottom Panel column ──────────────────────────────── */}
        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            overflow: "hidden",
          }}
        >
          {/* Breadcrumbs */}
          {settings.appearance?.showBreadcrumbs !== false && (
            <BreadcrumbsBar
              theme={theme}
              workspacePath={workspacePath}
              currentFile={currentFile}
            />
          )}

          {/* Tab bar */}
          <div
            style={{
              display: "flex",
              alignItems: "flex-end",
              overflowX: "auto",
              flexShrink: 0,
              borderBottom: `1px solid ${theme.border}`,
              background: theme.tabBarBg,
              minHeight: 36,
            }}
          >
            {openTabs.map((tab, idx) => (
              <div
                key={tab.file.path}
                onClick={() => setActiveTabIdx(idx)}
                className="tab-item"
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 5,
                  padding: "0 12px",
                  height: 36,
                  fontSize: 12,
                  cursor: "pointer",
                  flexShrink: 0,
                  borderRight: `1px solid ${theme.border}`,
                  transition: "all 0.12s",
                  background:
                    idx === activeTabIdx
                      ? theme.tabActiveBg
                      : theme.tabInactiveBg,
                  color: idx === activeTabIdx ? theme.text : theme.textMuted,
                  borderTop:
                    idx === activeTabIdx
                      ? `2px solid ${theme.accent}`
                      : "2px solid transparent",
                  boxShadow: idx === activeTabIdx ? theme.glow : "none",
                }}
              >
                {tab.isDirty && (
                  <span
                    style={{
                      width: 6,
                      height: 6,
                      borderRadius: "50%",
                      background: theme.warning,
                      flexShrink: 0,
                    }}
                  />
                )}
                <span
                  style={{
                    maxWidth: 120,
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}
                >
                  {tab.file.name}
                </span>
                <button
                  className="tab-close"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleCloseTab(idx);
                  }}
                  style={{
                    color: theme.textMuted,
                    background: "transparent",
                    border: "none",
                    cursor: "pointer",
                    padding: "1px 2px",
                    borderRadius: 3,
                    display: "flex",
                    alignItems: "center",
                    opacity: idx === activeTabIdx ? 1 : 0,
                    transition: "opacity 0.15s",
                  }}
                >
                  <X size={11} />
                </button>
              </div>
            ))}

            {openTabs.length === 0 && (
              <div
                style={{
                  padding: "0 14px",
                  display: "flex",
                  alignItems: "center",
                  height: 36,
                  fontSize: 11,
                  color: theme.textFaint,
                }}
              >
                No files open
              </div>
            )}
          </div>

          {/* Editor */}
          <div
            style={{
              flex: 1,
              overflow: "hidden",
              position: "relative",
              background: theme.editorBg,
              display: editorSplit ? 'flex' : 'block',
              flexDirection: editorSplit === 'vertical' ? 'column' : 'row',
            }}
          >
            {currentFile ? (
              <>
                <div
                  style={{
                    flex: editorSplit ? splitRatio : 1,
                    overflow: "hidden",
                    position: "relative",
                  }}
                >
                  <Editor
                    height="100%"
                    language={getLanguage(currentFile?.name)}
                    value={fileContent}
                    onChange={handleContentChange}
                    theme={theme.monacoTheme}
                    beforeMount={handleEditorBeforeMount}
                    onMount={handleEditorDidMount}
                    options={editorOptions}
                  />
                </div>
                {editorSplit && (
                  <>
                    <div
                      onMouseDown={(e) => {
                        setIsResizingSplit(true);
                        const startX = e.clientX;
                        const startY = e.clientY;
                        const startRatio = splitRatio;
                        
                        const onMove = (me) => {
                          if (!isResizingSplit) return;
                          const container = e.currentTarget.parentElement;
                          const rect = container.getBoundingClientRect();
                          
                          if (editorSplit === 'horizontal') {
                            const deltaX = me.clientX - startX;
                            const newRatio = Math.max(0.2, Math.min(0.8, startRatio + deltaX / rect.width));
                            // Snap to 50% when close
                            const snappedRatio = Math.abs(newRatio - 0.5) < 0.05 ? 0.5 : newRatio;
                            setSplitRatio(snappedRatio);
                          } else {
                            const deltaY = me.clientY - startY;
                            const newRatio = Math.max(0.2, Math.min(0.8, startRatio + deltaY / rect.height));
                            // Snap to 50% when close
                            const snappedRatio = Math.abs(newRatio - 0.5) < 0.05 ? 0.5 : newRatio;
                            setSplitRatio(snappedRatio);
                          }
                        };
                        
                        const onUp = () => {
                          setIsResizingSplit(false);
                          document.removeEventListener('mousemove', onMove);
                          document.removeEventListener('mouseup', onUp);
                        };
                        
                        document.addEventListener('mousemove', onMove);
                        document.addEventListener('mouseup', onUp);
                      }}
                      style={{
                        width: editorSplit === 'horizontal' ? 4 : '100%',
                        height: editorSplit === 'vertical' ? 4 : '100%',
                        background: isResizingSplit ? theme.accent : theme.border,
                        cursor: editorSplit === 'horizontal' ? 'col-resize' : 'row-resize',
                        flexShrink: 0,
                        transition: isResizingSplit ? 'none' : 'background 0.2s',
                      }}
                    />
                    <div
                      style={{
                        flex: 1 - splitRatio,
                        overflow: "hidden",
                        position: "relative",
                      }}
                    >
                      <Editor
                        height="100%"
                        language={getLanguage(currentFile?.name)}
                        value={fileContent}
                        onChange={handleContentChange}
                        theme={theme.monacoTheme}
                        beforeMount={handleEditorBeforeMount}
                        onMount={(editor) => {
                          handleEditorDidMount(editor);
                          editorRef.current = editor;
                        }}
                        options={editorOptions}
                      />
                    </div>
                  </>
                )}
              </>
            ) : (
              <div
                style={{
                  height: "100%",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  background: theme.editorBg,
                  userSelect: "none",
                }}
              >
                <div style={{ textAlign: "center", opacity: 0.25 }}>
                  <div
                    className="font-display"
                    style={{
                      fontSize: 40,
                      fontWeight: 800,
                      background: `linear-gradient(135deg, ${theme.accent}, ${theme.accent2 || "#818cf8"})`,
                      WebkitBackgroundClip: "text",
                      WebkitTextFillColor: "transparent",
                      backgroundClip: "text",
                      letterSpacing: "-1px",
                      marginBottom: 8,
                    }}
                  >
                    Devante IDE
                  </div>
                  <p style={{ fontSize: 12, color: theme.textMuted }}>
                    Open a workspace and select a file to begin
                  </p>
                  <button
                    onClick={() => {
                      // Create new session
                      const newSessionId = Date.now().toString();
                      setActiveSession(newSessionId);
                      setSessions(prev => ({
                        ...prev,
                        [newSessionId]: {
                          id: newSessionId,
                          workspacePath: workspacePath,
                          messages: [],
                          createdAt: new Date().toISOString()
                        }
                      }));
                    }}
                    style={{
                      marginTop: 16,
                      padding: '10px 20px',
                      background: theme.accent,
                      color: '#fff',
                      border: 'none',
                      borderRadius: 6,
                      fontSize: 13,
                      fontWeight: 600,
                      cursor: 'pointer',
                      transition: 'opacity 0.2s'
                    }}
                    onMouseEnter={(e) => e.target.style.opacity = '0.9'}
                    onMouseLeave={(e) => e.target.style.opacity = '1'}
                  >
                    + New Session
                  </button>
                  <div
                    style={{
                      marginTop: 16,
                      display: "flex",
                      gap: 20,
                      justifyContent: "center",
                      fontSize: 11,
                      color: theme.textFaint,
                      fontFamily: "JetBrains Mono, monospace",
                    }}
                  >
                    <span>Ctrl+Shift+O — Open Workspace</span>
                    <span>Ctrl+P — Go to File</span>
                    <span>Ctrl+K — AI Inline Edit</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Bottom panel */}
          {bottomPanelOpen && (
            <div
              style={{
                flexShrink: 0,
                display: "flex",
                flexDirection: "column",
                borderTop: `1px solid ${theme.border}`,
                height: bottomPanelHeight,
              }}
            >
              <div
                onMouseDown={startBottomResize}
                className="resize-handle-y"
                style={{
                  height: 4,
                  cursor: "row-resize",
                  flexShrink: 0,
                  background: theme.border,
                }}
              />
              <ErrorBoundary>
                <BottomPanel
                  theme={theme}
                  activeTab={activeBottomTab}
                  onTabChange={setActiveBottomTab}
                  problems={problems}
                  outputLog={outputLog}
                  workspacePath={workspacePath}
                  onClose={() => setBottomPanelOpen(false)}
                />
              </ErrorBoundary>
            </div>
          )}
        </div>

        {/* ── Right AI Panel ─────────────────────────────────────────────── */}
        {aiPanelOpen && (
          <div
            style={{
              width: 380,
              flexShrink: 0,
              display: "flex",
              flexDirection: "column",
              borderLeft: `1px solid ${theme.border}`,
              background: theme.sidebarBg,
            }}
          >
            <ErrorBoundary>
              <Suspense fallback={<LoadingFallback theme={theme} />}>
                <AgentPanel
                  theme={theme}
                  activeTab={activeAITab}
                  onTabChange={setActiveAITab}
                  currentFile={currentFile}
                  fileContent={fileContent}
                  onApplyCode={handleApplyCode}
                  agentTasks={agentTasks}
                  setAgentTasks={setAgentTasks}
                  toolCallLogs={toolCallLogs}
                  setToolCallLogs={setToolCallLogs}
                  tokenUsage={tokenUsage}
                  setTokenUsage={setTokenUsage}
                  isAgentRunning={isAgentRunning}
                  onAgentStateChange={setIsAgentRunning}
                  chatHistory={chatHistory}
                  setChatHistory={setChatHistory}
                />
              </Suspense>
            </ErrorBoundary>
          </div>
        )}
      </div>

      {/* ── Status Bar ────────────────────────────────────────────────────── */}
      <StatusBar
        theme={theme}
        currentFile={currentFile}
        fileContent={fileContent}
        language={getLanguage(currentFile?.name)}
        gitBranch={gitBranch}
        saveStatus={saveStatus}
        workspacePath={workspacePath}
        bottomPanelOpen={bottomPanelOpen}
        onToggleTerminal={() => {
          setBottomPanelOpen((p) => !p);
          setActiveBottomTab("terminal");
        }}
        errorCount={problems.filter((p) => p.type === "error").length}
        warningCount={problems.filter((p) => p.type === "warning").length}
        cursorLine={cursorLine}
        cursorCol={cursorCol}
        activeModel={activeAIModel}
        onModelChange={setActiveAIModel}
        settings={settings}
      />

      {/* ── Overlays ──────────────────────────────────────────────────────── */}

      {/* Workspace Modal */}
      <AnimatePresence>
        {showWorkspaceModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            style={{
              position: "fixed",
              inset: 0,
              zIndex: 500,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              background: "rgba(0,0,0,0.7)",
            }}
            onClick={() => setShowWorkspaceModal(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              style={{
                width: "100%",
                maxWidth: 520,
                background: theme.cardBg,
                border: `1px solid ${theme.borderFocus}`,
                borderRadius: 12,
                padding: 24,
                boxShadow: theme.glowStrong,
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <h2
                style={{
                  fontSize: 15,
                  fontWeight: 600,
                  color: theme.text,
                  marginBottom: 16,
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                }}
              >
                <ChevronRight size={18} style={{ color: theme.accent }} />
                Open Workspace
              </h2>
              <input
                type="text"
                value={workspaceInput}
                onChange={(e) => setWorkspaceInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleWorkspaceSubmit();
                  if (e.key === "Escape") setShowWorkspaceModal(false);
                }}
                placeholder="C:\Users\you\project  or  /home/you/project"
                autoFocus
                style={{
                  width: "100%",
                  background: theme.inputBg,
                  border: `1px solid ${theme.border}`,
                  borderRadius: 8,
                  padding: "10px 14px",
                  fontSize: 13,
                  color: theme.text,
                  outline: "none",
                  boxSizing: "border-box",
                  marginBottom: 16,
                }}
              />
              <div
                style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}
              >
                <button
                  onClick={() => setShowWorkspaceModal(false)}
                  style={{
                    padding: "8px 16px",
                    borderRadius: 8,
                    border: "none",
                    background: theme.hover,
                    color: theme.textMuted,
                    cursor: "pointer",
                    fontSize: 12,
                  }}
                >
                  Cancel
                </button>
                <button
                  onClick={handleWorkspaceSubmit}
                  style={{
                    padding: "8px 20px",
                    borderRadius: 8,
                    border: "none",
                    background: theme.accent,
                    color: theme.textInverse,
                    cursor: "pointer",
                    fontSize: 12,
                    fontWeight: 600,
                    boxShadow: theme.glow,
                  }}
                >
                  Open
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Command Palette */}
      <AnimatePresence>
        {showCommandPalette && (
          <Suspense fallback={<LoadingFallback theme={theme} />}>
            <CommandPalette
              theme={theme}
              files={files}
              openTabs={openTabs}
              onSelectFile={handleFileSelect}
              onCommand={(cmd) => {
                handleCommand(cmd);
                setShowCommandPalette(false);
              }}
              onClose={() => setShowCommandPalette(false)}
            />
          </Suspense>
        )}
      </AnimatePresence>

      {/* Inline AI Prompt (Ctrl+K) */}
      <AnimatePresence>
        {showInlineAIPrompt && (
          <Suspense fallback={<LoadingFallback theme={theme} />}>
            <InlineAIPrompt
              theme={theme}
              currentFile={currentFile}
              fileContent={fileContent}
              onApplyCode={handleApplyCode}
              onClose={() => setShowInlineAIPrompt(false)}
            />
          </Suspense>
        )}
      </AnimatePresence>

      {/* Help Modal */}
      <AnimatePresence>
        {showHelpModal && (
          <Suspense fallback={<LoadingFallback theme={theme} />}>
            <HelpModal
              theme={theme}
              mode={showHelpModal}
              onClose={() => setShowHelpModal(null)}
            />
          </Suspense>
        )}
      </AnimatePresence>

      {/* Full Settings */}
      <AnimatePresence>
        {showSettings && (
          <Suspense fallback={<LoadingFallback theme={theme} />}>
            <FullSettingsPanel
              theme={theme}
              settings={settings}
              onSave={(s) => {
                setSettings(s);
                localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
              }}
              onClose={() => setShowSettings(false)}
            />
          </Suspense>
        )}
      </AnimatePresence>
    </div>
  );
}
