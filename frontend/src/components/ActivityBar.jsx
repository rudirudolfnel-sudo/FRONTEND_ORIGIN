import React, { useState } from "react";
import {
  FolderOpen,
  Search,
  GitBranch,
  Bug,
  Puzzle,
  Database,
  Bot,
  Sparkles,
  Settings,
} from "lucide-react";

function ActivityBtn({
  icon: Icon,
  label,
  isActive,
  isAccent2,
  theme,
  onClick,
  size = 18,
}) {
  const [hovered, setHovered] = useState(false);
  return (
    <div
      className="relative"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <button
        onClick={onClick}
        style={{
          width: 48,
          height: 44,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          position: "relative",
          color: isActive
            ? theme.accent
            : isAccent2
              ? theme.accent2
              : hovered
                ? theme.text
                : theme.textMuted,
          boxShadow: isActive
            ? theme.glow
            : isAccent2
              ? theme.accent2Dim || "none"
              : hovered
                ? `0 0 12px ${theme.border}33`
                : "none",
          transition: "all 0.2s cubic-bezier(0.4, 0, 0.2, 1)",
          background: hovered ? `${theme.border}22` : "transparent",
          border: "none",
          cursor: "pointer",
          borderRadius: 4,
        }}
      >
        {isActive && (
          <span
            style={{
              position: "absolute",
              left: 0,
              top: "25%",
              bottom: "25%",
              width: 3,
              borderRadius: "0 2px 2px 0",
              background: theme.accent,
              boxShadow: theme.glowStrong,
              transition: "all 0.2s ease",
            }}
          />
        )}
        <Icon size={size} style={{ transition: "transform 0.2s ease", transform: hovered ? "scale(1.1)" : "scale(1)" }} />
      </button>
      {hovered && (
        <div
          style={{
            position: "absolute",
            left: "100%",
            top: "50%",
            transform: "translateY(-50%)",
            marginLeft: 8,
            background: theme.cardBg,
            color: theme.text,
            border: `1px solid ${theme.border}`,
            borderRadius: 6,
            padding: "4px 10px",
            fontSize: 11,
            whiteSpace: "nowrap",
            pointerEvents: "none",
            zIndex: 200,
            boxShadow: "0 4px 16px rgba(0,0,0,0.4)",
            animation: "fadeIn 0.15s ease",
          }}
        >
          {label}
        </div>
      )}
    </div>
  );
}

function Separator({ theme }) {
  return (
    <div style={{ height: 1, background: theme.border, margin: "4px 10px" }} />
  );
}

export default function ActivityBar({
  theme,
  activeView,
  onViewChange,
  aiPanelOpen,
  onToggleAI,
  onOpenSettings,
}) {
  const handleViewClick = (view) => {
    onViewChange(activeView === view ? null : view);
  };

  return (
    <div
      style={{
        width: 48,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        background: theme.activityBg,
        borderRight: `1px solid ${theme.border}`,
        flexShrink: 0,
        paddingTop: 4,
        paddingBottom: 4,
      }}
    >
      {/* Primary views */}
      <ActivityBtn
        icon={FolderOpen}
        label="Explorer (Ctrl+Shift+E)"
        isActive={activeView === "explorer"}
        theme={theme}
        onClick={() => handleViewClick("explorer")}
      />
      <ActivityBtn
        icon={Search}
        label="Search (Ctrl+Shift+F)"
        isActive={activeView === "search"}
        theme={theme}
        onClick={() => handleViewClick("search")}
      />
      <ActivityBtn
        icon={GitBranch}
        label="GitHub"
        isActive={activeView === "github"}
        theme={theme}
        onClick={() => handleViewClick("github")}
      />
      <ActivityBtn
        icon={Database}
        label="Hugging Face"
        isActive={activeView === "huggingface"}
        theme={theme}
        onClick={() => handleViewClick("huggingface")}
      />
      <ActivityBtn
        icon={Bug}
        label="Run & Debug (Ctrl+Shift+D)"
        isActive={activeView === "run-debug"}
        theme={theme}
        onClick={() => handleViewClick("run-debug")}
      />
      <ActivityBtn
        icon={Puzzle}
        label="Extensions (Ctrl+Shift+X)"
        isActive={activeView === "extensions"}
        theme={theme}
        onClick={() => handleViewClick("extensions")}
      />

      <Separator theme={theme} />

      {/* AI / Agent tools */}
      <ActivityBtn
        icon={Database}
        label="AI Context Manager"
        isActive={activeView === "ai-context"}
        theme={theme}
        onClick={() => handleViewClick("ai-context")}
      />
      <ActivityBtn
        icon={Bot}
        label="Agent Command Center"
        isActive={activeView === "agent"}
        theme={theme}
        onClick={() => handleViewClick("agent")}
      />

      <Separator theme={theme} />

      {/* Bottom group — pushed to bottom */}
      <div style={{ flex: 1 }} />

      <ActivityBtn
        icon={Sparkles}
        label="AI Assistant (Ctrl+Shift+A)"
        isActive={false}
        isAccent2={aiPanelOpen}
        theme={theme}
        onClick={onToggleAI}
      />
      <ActivityBtn
        icon={Settings}
        label="Settings (Ctrl+,)"
        isActive={false}
        theme={theme}
        onClick={onOpenSettings}
      />
    </div>
  );
}
