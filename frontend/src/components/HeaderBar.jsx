import React from 'react';
import { Search, Play, Square, PanelLeft, PanelBottom, Settings, Bot } from 'lucide-react';

function HeaderBar({
  theme,
  workspacePath,
  currentFile,
  openTabs: _openTabs,
  activeTabIdx: _activeTabIdx,
  isAgentRunning,
  aiPanelOpen,
  sidebarOpen,
  bottomPanelOpen,
  onOpenCommandPalette,
  onToggleSidebar,
  onToggleAIPanel,
  onToggleBottomPanel,
  onRunFile,
  onStopAgent,
  onOpenSettings,
}) {
  return (
    <div
      style={{
        height: 36,
        display: 'flex',
        alignItems: 'center',
        padding: '0 8px',
        gap: 8,
        background: theme.menuBgSolid,
        borderBottom: `1px solid ${theme.border}`,
        userSelect: 'none',
      }}
    >
      {/* Left region — breadcrumb path */}
      <div className="flex items-center gap-1" style={{ minWidth: 0, flexShrink: 1 }}>
        {workspacePath || currentFile ? (
          <div className="flex items-center gap-1 text-xs px-2" style={{ color: theme.textMuted }}>
            {workspacePath && (
              <span>{workspacePath.split(/[\\/]/).pop()}</span>
            )}
            {workspacePath && currentFile && (
              <span style={{ color: theme.textFaint }}>/</span>
            )}
            {currentFile && (
              <span style={{ color: theme.text }}>{currentFile.name}</span>
            )}
          </div>
        ) : (
          <span className="text-xs px-2" style={{ color: theme.textFaint }}>
            No workspace open
          </span>
        )}
      </div>

      {/* Center region — command palette trigger */}
      <div className="flex flex-1 items-center justify-center" style={{ minWidth: 0 }}>
        <button
          onClick={onOpenCommandPalette}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            background: theme.inputBg,
            border: `1px solid ${theme.border}`,
            borderRadius: 8,
            padding: '3px 12px',
            color: theme.textMuted,
            fontSize: 12,
            cursor: 'pointer',
            width: '100%',
            maxWidth: 380,
            transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
          }}
          onMouseEnter={e => {
            e.currentTarget.style.borderColor = theme.borderFocus;
            e.currentTarget.style.boxShadow = `0 0 0 2px ${theme.borderFocus}33`;
          }}
          onMouseLeave={e => {
            e.currentTarget.style.borderColor = theme.border;
            e.currentTarget.style.boxShadow = 'none';
          }}
        >
          <Search size={12} />
          <span>Search files, commands… (Ctrl+P)</span>
          <span style={{ marginLeft: 'auto', fontSize: 10, opacity: 0.5 }}>Ctrl+P</span>
        </button>
      </div>

      {/* Right region — action buttons */}
      <div className="flex items-center gap-1" style={{ flexShrink: 0 }}>
        {/* Run file button */}
        <button
          onClick={onRunFile}
          disabled={!currentFile}
          title="Run Active File (Ctrl+F5)"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '4px 6px',
            borderRadius: 4,
            border: 'none',
            background: 'transparent',
            cursor: currentFile ? 'pointer' : 'not-allowed',
            color: currentFile ? theme.accent : theme.textFaint,
            transition: 'all 0.2s ease',
          }}
          onMouseEnter={e => {
            if (currentFile) {
              e.currentTarget.style.background = theme.accentDim;
              e.currentTarget.style.transform = 'scale(1.05)';
            }
          }}
          onMouseLeave={e => {
            e.currentTarget.style.background = 'transparent';
            e.currentTarget.style.transform = 'scale(1)';
          }}
        >
          <Play size={14} />
        </button>

        {/* Agent status indicator */}
        {isAgentRunning && (
          <div
            className="flex items-center gap-1.5 px-2 py-1 rounded"
            style={{
              background: theme.successBg,
              border: `1px solid ${theme.success}`,
            }}
          >
            <span
              className="w-2 h-2 rounded-full animate-pulse"
              style={{ background: theme.success }}
            />
            <span className="text-xs" style={{ color: theme.success }}>
              Agent Running
            </span>
            <button
              onClick={onStopAgent}
              title="Stop Agent"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: 'transparent',
                border: 'none',
                padding: 0,
                cursor: 'pointer',
                color: theme.error,
              }}
            >
              <Square size={10} />
            </button>
          </div>
        )}

        {/* Layout toggle — sidebar */}
        <button
          onClick={onToggleSidebar}
          title="Toggle Sidebar"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '4px 6px',
            borderRadius: 4,
            border: 'none',
            cursor: 'pointer',
            color: sidebarOpen ? theme.accent : theme.textMuted,
            background: sidebarOpen ? theme.accentDim : 'transparent',
            boxShadow: sidebarOpen ? theme.glow : 'none',
            transition: 'all 0.2s ease',
          }}
          onMouseEnter={e => {
            if (!sidebarOpen) {
              e.currentTarget.style.background = `${theme.border}22`;
              e.currentTarget.style.color = theme.text;
            }
          }}
          onMouseLeave={e => {
            if (!sidebarOpen) {
              e.currentTarget.style.background = 'transparent';
              e.currentTarget.style.color = theme.textMuted;
            }
          }}
        >
          <PanelLeft size={15} />
        </button>

        {/* Layout toggle — AI panel */}
        <button
          onClick={onToggleAIPanel}
          title="Toggle AI Panel"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '4px 6px',
            borderRadius: 4,
            border: 'none',
            cursor: 'pointer',
            color: aiPanelOpen ? theme.accent : theme.textMuted,
            background: aiPanelOpen ? theme.accentDim : 'transparent',
            boxShadow: aiPanelOpen ? theme.glow : 'none',
            transition: 'all 0.2s ease',
          }}
          onMouseEnter={e => {
            if (!aiPanelOpen) {
              e.currentTarget.style.background = `${theme.border}22`;
              e.currentTarget.style.color = theme.text;
            }
          }}
          onMouseLeave={e => {
            if (!aiPanelOpen) {
              e.currentTarget.style.background = 'transparent';
              e.currentTarget.style.color = theme.textMuted;
            }
          }}
        >
          <Bot size={15} />
        </button>

        {/* Layout toggle — bottom panel */}
        <button
          onClick={onToggleBottomPanel}
          title="Toggle Bottom Panel"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '4px 6px',
            borderRadius: 4,
            border: 'none',
            cursor: 'pointer',
            color: bottomPanelOpen ? theme.accent : theme.textMuted,
            background: bottomPanelOpen ? theme.accentDim : 'transparent',
            boxShadow: bottomPanelOpen ? theme.glow : 'none',
            transition: 'all 0.2s ease',
          }}
          onMouseEnter={e => {
            if (!bottomPanelOpen) {
              e.currentTarget.style.background = `${theme.border}22`;
              e.currentTarget.style.color = theme.text;
            }
          }}
          onMouseLeave={e => {
            if (!bottomPanelOpen) {
              e.currentTarget.style.background = 'transparent';
              e.currentTarget.style.color = theme.textMuted;
            }
          }}
        >
          <PanelBottom size={15} />
        </button>

        {/* Settings shortcut */}
        <button
          onClick={onOpenSettings}
          title="Settings (Ctrl+,)"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '4px 6px',
            borderRadius: 4,
            border: 'none',
            background: 'transparent',
            cursor: 'pointer',
            color: theme.textMuted,
            transition: 'all 0.2s ease',
          }}
          onMouseEnter={e => {
            e.currentTarget.style.background = `${theme.border}22`;
            e.currentTarget.style.color = theme.text;
          }}
          onMouseLeave={e => {
            e.currentTarget.style.background = 'transparent';
            e.currentTarget.style.color = theme.textMuted;
          }}
        >
          <Settings size={14} />
        </button>
      </div>
    </div>
  );
}

export default HeaderBar;
