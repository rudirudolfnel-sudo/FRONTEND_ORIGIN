import React, { useState, useEffect } from "react";
import { GitBranch, Terminal as TerminalIcon, RefreshCw, Database, Cpu, CheckCircle, XCircle, Info } from "lucide-react";

// ─── Helpers ──────────────────────────────────────────────────────────────────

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
  return [...base, ...nvidiaModels];
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

const pill = (bg, color, children, extraStyle = {}) => ({
  display: "inline-flex",
  alignItems: "center",
  gap: 3,
  padding: "0 6px",
  borderRadius: 4,
  fontSize: 11,
  background: bg,
  color,
  ...extraStyle,
});

// ─── StatusBar ────────────────────────────────────────────────────────────────

function StatusBar({
  theme,
  currentFile,
  fileContent: _fileContent,
  language,
  gitBranch,
  saveStatus,
  workspacePath: _workspacePath,
  bottomPanelOpen,
  onToggleTerminal,
  errorCount,
  warningCount,
  cursorLine = 1,
  cursorCol = 1,
  activeModel,
  onModelChange,
  settings,
  onOpenGitPanel,
  onOpenProblemsPanel,
  onOpenSettings,
}) {
  const modelOptions = buildModelOptions();
  const base = {
    fontSize: 11,
    lineHeight: 1,
    cursor: "default",
    userSelect: "none",
    whiteSpace: "nowrap",
  };

  // Integration status
  const githubConnected = !!settings?.github?.token;
  const hfConnected = !!settings?.huggingface?.token;
  const hfResourcesCount = settings?.models?.activeModels?.length || 0;
  const modelRunning = !!activeModel;
  
  // Animation states
  const [animatingGithub, setAnimatingGithub] = useState(false);
  const [animatingHf, setAnimatingHf] = useState(false);
  const [animatingModel, setAnimatingModel] = useState(false);

  // Trigger animations on connection status change
  useEffect(() => {
    setAnimatingGithub(true);
    setTimeout(() => setAnimatingGithub(false), 500);
  }, [githubConnected]);

  useEffect(() => {
    setAnimatingHf(true);
    setTimeout(() => setAnimatingHf(false), 500);
  }, [hfConnected]);

  useEffect(() => {
    setAnimatingModel(true);
    setTimeout(() => setAnimatingModel(false), 500);
  }, [modelRunning]);

  const sep = (
    <span
      style={{
        color: theme.border,
        fontSize: 13,
        margin: "0 2px",
        lineHeight: 1,
      }}
    >
      │
    </span>
  );

  return (
    <div
      style={{
        height: 24,
        background: theme.statusBg,
        borderTop: `1px solid ${theme.border}`,
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "0 8px",
        userSelect: "none",
        flexShrink: 0,
        overflow: "hidden",
      }}
    >
      {/* ── Left ── */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 6,
          overflow: "hidden",
          flexShrink: 0,
        }}
      >
        {/* GitHub status */}
        <div
          style={{ position: 'relative', display: 'inline-flex' }}
          onClick={() => onOpenSettings?.()}
        >
          <GitBranch
            size={11}
            style={{
              color: githubConnected ? "#22c55e" : "#9ca3af",
              cursor: "pointer",
              transition: animatingGithub ? "transform 0.3s ease-in-out" : "none",
              transform: animatingGithub ? "scale(1.2)" : "scale(1)",
            }}
          />
          <Info
            size={8}
            style={{
              position: 'absolute',
              top: '-2px',
              right: '-2px',
              color: theme.accent,
              cursor: 'help',
            }}
            title={githubConnected ? "GitHub: Connected (click to configure)" : "GitHub: Not connected (click to configure)"}
          />
        </div>

        {/* Hugging Face status */}
        <div
          style={{ position: 'relative', display: 'inline-flex' }}
          onClick={() => onOpenSettings?.()}
        >
          <Database
            size={11}
            style={{
              color: hfConnected ? "#22c55e" : "#9ca3af",
              cursor: "pointer",
              transition: animatingHf ? "transform 0.3s ease-in-out" : "none",
              transform: animatingHf ? "scale(1.2)" : "scale(1)",
            }}
          />
          <Info
            size={8}
            style={{
              position: 'absolute',
              top: '-2px',
              right: '-2px',
              color: theme.accent,
              cursor: 'help',
            }}
            title={hfConnected ? `Hugging Face: ${hfResourcesCount} active resources (click to configure)` : "Hugging Face: Not connected (click to configure)"}
          />
        </div>

        {/* AI Model status */}
        <div
          style={{ position: 'relative', display: 'inline-flex' }}
          onClick={() => onOpenSettings?.()}
        >
          <Cpu
            size={11}
            style={{
              color: modelRunning ? "#22c55e" : "#9ca3af",
              cursor: "pointer",
              transition: animatingModel ? "transform 0.3s ease-in-out" : "none",
              transform: animatingModel ? "scale(1.2)" : "scale(1)",
            }}
          />
          <Info
            size={8}
            style={{
              position: 'absolute',
              top: '-2px',
              right: '-2px',
              color: theme.accent,
              cursor: 'help',
            }}
            title={modelRunning ? `Model: ${activeModel} (click to change)` : "Model: Not active (click to configure)"}
          />
        </div>

        {sep}

        {/* Git branch */}
        {gitBranch && (
          <span
            title="Git branch (click to open Git panel)"
            onClick={() => onOpenGitPanel?.()}
            style={{
              ...base,
              display: "inline-flex",
              alignItems: "center",
              gap: 4,
              color: theme.success,
              cursor: "pointer",
            }}
          >
            <GitBranch size={11} />
            {gitBranch}
          </span>
        )}

        {/* Cloud sync */}
        <RefreshCw
          size={11}
          title="Cloud sync"
          style={{ color: theme.textMuted, flexShrink: 0 }}
        />

        {sep}

        {/* Error badge */}
        {errorCount > 0 && (
          <span
            title={`${errorCount} error${errorCount !== 1 ? "s" : ""} (click to open Problems panel)`}
            onClick={() => onOpenProblemsPanel?.()}
            style={{
              ...pill(theme.errorBg || "rgba(220,38,38,0.15)", theme.error),
              ...base,
              cursor: "pointer",
              transition: "background 0.2s",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = "rgba(220,38,38,0.3)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = theme.errorBg || "rgba(220,38,38,0.15)";
            }}
          >
            ❌ {errorCount}
          </span>
        )}

        {/* Warning badge */}
        {warningCount > 0 && (
          <span
            title={`${warningCount} warning${warningCount !== 1 ? "s" : ""} (click to open Problems panel)`}
            onClick={() => onOpenProblemsPanel?.()}
            style={{
              ...pill(theme.warningBg || "rgba(234,179,8,0.15)", theme.warning),
              ...base,
              cursor: "pointer",
              transition: "background 0.2s",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = "rgba(234,179,8,0.3)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = theme.warningBg || "rgba(234,179,8,0.15)";
            }}
          >
            ⚠ {warningCount}
          </span>
        )}

        {/* Save status */}
        {saveStatus && (
          <span style={{ ...base, color: theme.textFaint }}>{saveStatus}</span>
        )}
      </div>

      {/* ── Center ── */}
      {currentFile && (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 4,
            position: "absolute",
            left: "50%",
            transform: "translateX(-50%)",
          }}
        >
          <span
            style={{ ...base, fontFamily: "monospace", color: theme.textMuted }}
          >
            Ln {cursorLine}, Col {cursorCol}
          </span>
        </div>
      )}

      {/* ── Right ── */}
      <div
        style={{ display: "flex", alignItems: "center", gap: 6, flexShrink: 0 }}
      >
        {/* Terminal toggle */}
        <button
          onClick={onToggleTerminal}
          title="Toggle terminal"
          style={{
            background: "transparent",
            border: "none",
            cursor: "pointer",
            display: "inline-flex",
            alignItems: "center",
            padding: "0 2px",
            color: bottomPanelOpen ? theme.accent : theme.textMuted,
          }}
        >
          <TerminalIcon size={12} />
        </button>

        {sep}

        {/* Language */}
        <span
          title="Language mode"
          style={{ ...base, color: theme.accent, cursor: "pointer" }}
        >
          {language || "Plain Text"}
        </span>

        {sep}

        {/* Indentation */}
        <span style={{ ...base, color: theme.textMuted }}>Spaces: 2</span>

        {sep}

        {/* Encoding */}
        <span style={{ ...base, color: theme.textMuted }}>UTF-8</span>

        {sep}

        {/* Line endings */}
        <span style={{ ...base, color: theme.textMuted }}>CRLF</span>

        {sep}

        {/* AI model selector */}
        <select
          value={activeModel || "gpt-4"}
          onChange={(e) => onModelChange?.(e.target.value)}
          title="Active AI model"
          style={{
            background: "transparent",
            border: "none",
            color: theme.accent,
            fontSize: 10,
            cursor: "pointer",
            outline: "none",
            fontFamily: "inherit",
          }}
        >
          {modelOptions.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}

export default StatusBar;
