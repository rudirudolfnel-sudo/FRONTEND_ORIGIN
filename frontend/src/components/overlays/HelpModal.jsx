import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, BookOpen, Info, GitBranch, Keyboard, ChevronRight } from 'lucide-react';

// ─────────────────────────────────────────────
// DOCS CONTENT
// ─────────────────────────────────────────────

const DOC_SECTIONS = [
  {
    id: 'getting-started',
    title: 'Getting Started',
    icon: '🚀',
    content: [
      {
        heading: 'Open a Workspace',
        body: `Click File → Open Workspace… (or press Ctrl+Shift+O) and select any folder on your machine. The file explorer on the left will populate with your project's directory tree. You can right-click any file or folder to create, rename, or delete items.`,
      },
      {
        heading: 'Configure API Keys',
        body: `Open Settings (Ctrl+,) and navigate to the API Keys section. Paste your keys for the providers you want to use — OpenAI, Anthropic, Groq, Google Gemini, or Nvidia NIM. Keys are stored only in your browser's localStorage and are never sent anywhere except directly to each provider's endpoint via the local backend proxy.`,
      },
      {
        heading: 'Use the AI Chat',
        body: `Press Ctrl+Shift+A (or click the robot icon in the sidebar) to open the AI panel. Select a model from the dropdown, type your question or instruction, and press Enter. You can switch between Standard, Smart (agentic pipeline), and Compare modes using the tabs at the top of the panel.`,
      },
      {
        heading: 'Inline AI Edits (Ctrl+K)',
        body: `With a file open in the editor, press Ctrl+K to open the Inline AI Prompt. Describe the change you want — or click a quick-action chip like "Refactor" or "Fix Bugs" — and the AI will return the complete rewritten file, ready to apply with one click.`,
      },
    ],
  },
  {
    id: 'editor',
    title: 'Editor',
    icon: '📝',
    content: [
      {
        heading: 'Multi-Tab Editing',
        body: `Open files by clicking them in the Explorer or selecting them in the Command Palette (Ctrl+P). Each file opens as a tab at the top of the editor. Tabs show an unsaved indicator (●) when you have pending changes. Middle-click or press the × on a tab to close it.`,
      },
      {
        heading: 'Monaco Editor Features',
        body: `Devante IDE uses the same Monaco engine that powers VS Code. You get full IntelliSense, syntax highlighting for 30+ languages (JS/TS, Python, Rust, Go, C/C++, HTML, CSS, JSON, YAML, Markdown, and more), bracket matching, multi-cursor editing, find & replace, code folding, and minimap navigation.`,
      },
      {
        heading: 'Themes',
        body: `Five hand-crafted themes are included: Midnight (deep navy), Eclipse (cool dark), Aurora (purple haze), Obsidian (neutral dark), and Crimson (red accents). Switch via View → Color Theme or the Settings → Appearance section.`,
      },
      {
        heading: 'Auto-Save',
        body: `Files save automatically after a configurable delay (default 1 second). You can also press Ctrl+S to save the active file immediately, or File → Save All (Ctrl+K S) to save every open tab at once. Disable auto-save in Settings → Editor.`,
      },
      {
        heading: 'Resizable Panels',
        body: `Drag the divider between the sidebar and editor to resize. Drag the divider above the terminal to adjust the bottom panel height. The sidebar can be collapsed entirely with Ctrl+B or View → Toggle Sidebar.`,
      },
    ],
  },
  {
    id: 'ai-features',
    title: 'AI Features',
    icon: '✦',
    content: [
      {
        heading: 'Standard Chat Mode',
        body: `A straightforward chat interface with a chosen model. Supports markdown rendering in responses. Click "Apply to File" on any code block in a response to send that code directly into the currently active editor tab.`,
      },
      {
        heading: 'Smart Mode (Agentic Pipeline)',
        body: `Smart Mode runs a three-stage pipeline: Planner breaks your request into a step-by-step plan, Coder implements each step with actual code, and Reviewer checks the output for bugs and improvements. Each stage is visible as it streams. Ideal for complex multi-file changes.`,
      },
      {
        heading: 'Compare Mode',
        body: `Run two AI models in parallel with the same prompt and see their responses side-by-side. Great for evaluating model quality or gathering diverse approaches before choosing the best one.`,
      },
      {
        heading: 'Apply to File',
        body: `In any chat mode, AI responses that contain code blocks show an "Apply to File" button. Clicking it writes that code into the currently active editor tab, replacing its entire content. A confirmation dialog appears if the file has unsaved changes.`,
      },
      {
        heading: 'Nvidia NIM Integration',
        body: `Add your Nvidia API key in Settings → Nvidia. Devante will automatically fetch the list of available NIM models. Nvidia models appear alongside OpenAI/Anthropic models in all dropdowns and work identically through the backend proxy.`,
      },
    ],
  },
  {
    id: 'terminal',
    title: 'Terminal',
    icon: '💻',
    content: [
      {
        heading: 'Built-in Terminal',
        body: `Press Ctrl+\` or View → Toggle Terminal to open the integrated terminal. It runs your system's default shell (bash, zsh, PowerShell, or cmd depending on your OS) via a Socket.io-powered PTY session on the local Node.js backend.`,
      },
      {
        heading: 'xterm.js Rendering',
        body: `The terminal uses xterm.js with the WebGL renderer addon for hardware-accelerated output. Full ANSI color codes, Unicode, and mouse events are supported. The fit addon automatically resizes the PTY when the panel is resized.`,
      },
      {
        heading: 'Multiple Terminals',
        body: `Open additional terminal sessions with Terminal → New Terminal (Ctrl+\`). Each session is an independent PTY. Use the tabs at the bottom to switch between sessions, and the × button to close one.`,
      },
      {
        heading: 'Terminal: Clear',
        body: `Run the "Terminal: Clear Terminal" command from the Command Palette or type clear in the shell itself. This resets the terminal scroll buffer without ending the session.`,
      },
    ],
  },
  {
    id: 'git',
    title: 'Git Integration',
    icon: '🌿',
    content: [
      {
        heading: 'Source Control Panel',
        body: `Click the Git icon in the sidebar (or press Ctrl+Shift+G) to open the Source Control panel. It shows all modified, added, and deleted files relative to your last commit, grouped by status.`,
      },
      {
        heading: 'Staging Changes',
        body: `Click the + icon next to a file to stage it (git add). Click − to unstage. You can stage all changes at once using the "Stage All" button at the top of the panel.`,
      },
      {
        heading: 'Committing',
        body: `Type your commit message in the input box at the top of the Source Control panel and press Ctrl+Enter or click the Commit button. The commit runs against the HEAD of your current branch.`,
      },
      {
        heading: 'Branch & Remote',
        body: `The current branch name is displayed in the status bar at the bottom left. Full push/pull/branch management beyond stage/commit is best done via the integrated terminal.`,
      },
    ],
  },
  {
    id: 'settings',
    title: 'Settings',
    icon: '⚙️',
    content: [
      {
        heading: '11 Configuration Sections',
        body: `Settings (Ctrl+,) is organized into: Appearance (themes, font size, font family), Editor (tab size, word wrap, minimap, auto-save delay, bracket pair colorization), AI (default model, temperature, max tokens, system prompt), API Keys (OpenAI, Anthropic, Groq, Gemini), Nvidia (API key + model list), Terminal (shell path, font, scrollback lines), Git (user name, email, auto-fetch), Privacy (telemetry opt-out), Keybindings (override defaults), Language (UI language), and About.`,
      },
      {
        heading: 'Persistence',
        body: `All settings are stored in a single JSON object under the devante-settings key in localStorage. They are loaded on startup and applied immediately when changed. No account or cloud sync is required.`,
      },
      {
        heading: 'Keybinding Overrides',
        body: `The Keybindings section lets you reassign any command. Enter the command ID (shown in the Command Palette next to each item) and the new key combination. Changes take effect immediately without a restart.`,
      },
    ],
  },
  {
    id: 'api-providers',
    title: 'API Providers',
    icon: '🔌',
    content: [
      {
        heading: 'OpenAI',
        body: `Supports GPT-4o, GPT-4-turbo, GPT-4, GPT-3.5-turbo and other chat-completion models. Add your sk- key in Settings → API Keys → OpenAI.`,
      },
      {
        heading: 'Anthropic',
        body: `Supports Claude 3 Opus, Sonnet, and Haiku, as well as Claude 3.5 Sonnet. Add your Anthropic API key in Settings → API Keys → Anthropic. Model names begin with "claude-".`,
      },
      {
        heading: 'Groq',
        body: `Groq provides extremely fast inference for open-source models including LLaMA 3, Mixtral, and Gemma. Add your Groq API key in Settings → API Keys → Groq. Model names are passed through the standard /api/chat endpoint.`,
      },
      {
        heading: 'Google Gemini',
        body: `Supports Gemini 1.5 Pro, Gemini 1.5 Flash, and Gemini 1.0 Pro. Add your Google AI Studio API key in Settings → API Keys → Gemini. Model names begin with "gemini-".`,
      },
      {
        heading: 'Nvidia NIM',
        body: `Nvidia's NIM platform provides hosted inference for a wide range of open-source models including LLaMA, Mistral, and Phi. Add your Nvidia API key and the IDE will fetch the available model list automatically. NIM models are namespaced (e.g. "nvidia/llama3-70b-instruct").`,
      },
    ],
  },
];

// ─────────────────────────────────────────────
// KEYBOARD SHORTCUTS
// ─────────────────────────────────────────────

const SHORTCUT_GROUPS = [
  {
    group: 'General',
    shortcuts: [
      { key: 'Ctrl+Shift+P', action: 'Open Command Palette' },
      { key: 'Ctrl+P', action: 'Quick Open File' },
      { key: 'Ctrl+,', action: 'Open Settings' },
      { key: 'Ctrl+B', action: 'Toggle Sidebar' },
      { key: 'Ctrl+K Z', action: 'Toggle Zen Mode' },
      { key: 'Ctrl+Shift+M', action: 'Toggle Problems Panel' },
    ],
  },
  {
    group: 'File',
    shortcuts: [
      { key: 'Ctrl+N', action: 'New File' },
      { key: 'Ctrl+Shift+O', action: 'Open Workspace' },
      { key: 'Ctrl+S', action: 'Save Active File' },
      { key: 'Ctrl+K S', action: 'Save All Files' },
      { key: 'Ctrl+W', action: 'Close Active Tab' },
      { key: 'Ctrl+Shift+T', action: 'Reopen Closed Tab' },
    ],
  },
  {
    group: 'Editor',
    shortcuts: [
      { key: 'Ctrl+Z', action: 'Undo' },
      { key: 'Ctrl+Y', action: 'Redo' },
      { key: 'Ctrl+X', action: 'Cut Line' },
      { key: 'Ctrl+C', action: 'Copy' },
      { key: 'Ctrl+V', action: 'Paste' },
      { key: 'Ctrl+A', action: 'Select All' },
      { key: 'Ctrl+F', action: 'Find' },
      { key: 'Ctrl+H', action: 'Find & Replace' },
      { key: 'Ctrl+G', action: 'Go to Line' },
      { key: 'Shift+Alt+F', action: 'Format Document' },
      { key: 'Ctrl+/', action: 'Toggle Line Comment' },
      { key: 'Ctrl+Shift+/', action: 'Toggle Block Comment' },
      { key: 'Alt+Up/Down', action: 'Move Line Up/Down' },
      { key: 'Shift+Alt+Up/Down', action: 'Copy Line Up/Down' },
      { key: 'Ctrl+D', action: 'Select Next Occurrence' },
      { key: 'Ctrl+Shift+L', action: 'Select All Occurrences' },
      { key: 'Alt+Click', action: 'Add Cursor' },
      { key: 'Ctrl+K', action: 'AI Inline Edit (Ctrl+K)' },
    ],
  },
  {
    group: 'View',
    shortcuts: [
      { key: 'Ctrl+Shift+E', action: 'Show Explorer' },
      { key: 'Ctrl+Shift+F', action: 'Show Search / Find in Files' },
      { key: 'Ctrl+Shift+G', action: 'Show Source Control' },
      { key: 'Ctrl+Shift+A', action: 'Toggle AI Panel' },
      { key: 'Ctrl+`', action: 'Toggle Terminal' },
      { key: 'Ctrl+=', action: 'Zoom In' },
      { key: 'Ctrl+-', action: 'Zoom Out' },
      { key: 'Ctrl+0', action: 'Reset Zoom' },
    ],
  },
  {
    group: 'AI',
    shortcuts: [
      { key: 'Ctrl+Shift+A', action: 'Open AI Chat Panel' },
      { key: 'Ctrl+K', action: 'Inline AI Prompt' },
      { key: 'Enter', action: 'Submit AI Message' },
      { key: 'Shift+Enter', action: 'New Line in AI Input' },
    ],
  },
  {
    group: 'Terminal',
    shortcuts: [
      { key: 'Ctrl+`', action: 'Toggle Terminal' },
      { key: 'Ctrl+Shift+`', action: 'New Terminal' },
      { key: 'Ctrl+C', action: 'Interrupt Running Process' },
      { key: 'Ctrl+L', action: 'Clear Terminal' },
    ],
  },
  {
    group: 'Run & Debug',
    shortcuts: [
      { key: 'F5', action: 'Start Debugging' },
      { key: 'Ctrl+F5', action: 'Run Without Debugging' },
      { key: 'Shift+F5', action: 'Stop' },
      { key: 'F9', action: 'Toggle Breakpoint' },
      { key: 'F10', action: 'Step Over' },
      { key: 'F11', action: 'Step Into' },
    ],
  },
];

// ─────────────────────────────────────────────
// RELEASE NOTES
// ─────────────────────────────────────────────

const RELEASES = [
  {
    version: 'v1.0.0',
    date: 'June 2025',
    tag: 'Initial Release',
    changes: [
      '5 hand-crafted color themes: Midnight, Eclipse, Aurora, Obsidian, Crimson',
      'Multi-tab Monaco editor with language detection for 30+ file types',
      'Real AI integration: OpenAI, Anthropic, Groq, Gemini, and Nvidia NIM',
      'Smart Mode: Planner → Coder → Reviewer agentic pipeline',
      'Compare Mode: run two AI models in parallel, responses side-by-side',
      'Apply to File: one-click code application from any AI response code block',
      'Inline AI Prompt (Ctrl+K): quick-edit any file with natural language',
      'Nvidia NIM integration with automatic model list fetching',
      'Full xterm.js terminal with WebGL rendering and ANSI color support',
      'Git panel: stage, unstage, commit with visual diff indicators',
      'File operations: create, rename, delete via right-click context menu',
      'Per-section settings UI with 11 configuration categories',
      'Auto-save with configurable delay (default 1 second)',
      'Ctrl+S save, Ctrl+K S save all, per-tab unsaved indicator',
      'Resizable sidebar and bottom panel via drag handles',
      'Full menu bar: 9 menus covering File, Edit, View, Run, Terminal, Agent, Git, Help',
      'Command Palette (Ctrl+P) with fuzzy file + command search',
      'Problems, Output, and Debug Console bottom panels',
      'HeaderBar with breadcrumb path and quick-action icons',
      'Error boundaries for crash recovery without full page reload',
      'Path traversal security validation on all backend file operations',
      'CORS-restricted backend — only localhost origins accepted',
      'Socket.io real-time PTY terminal sessions',
      'Framer Motion animations throughout — overlays, panels, transitions',
    ],
  },
];

// ─────────────────────────────────────────────
// SUB-COMPONENTS
// ─────────────────────────────────────────────

function DocsView({ theme }) {
  const [activeSection, setActiveSection] = useState(DOC_SECTIONS[0].id);
  const section = DOC_SECTIONS.find(s => s.id === activeSection);

  return (
    <div style={{ display: 'flex', height: '100%', overflow: 'hidden' }}>
      {/* Left nav */}
      <div style={{
        width: 200, flexShrink: 0, borderRight: `1px solid ${theme.border}`,
        overflowY: 'auto', padding: '8px 0',
      }}>
        {DOC_SECTIONS.map(s => (
          <button
            key={s.id}
            onClick={() => setActiveSection(s.id)}
            style={{
              width: '100%', textAlign: 'left', padding: '8px 16px',
              background: activeSection === s.id ? theme.selected : 'transparent',
              borderLeft: activeSection === s.id ? `2px solid ${theme.accent}` : '2px solid transparent',
              border: 'none', cursor: 'pointer', fontSize: 13,
              color: activeSection === s.id ? theme.text : theme.textMuted,
              display: 'flex', alignItems: 'center', gap: 8,
              transition: 'background 0.1s',
            }}
          >
            <span>{s.icon}</span>
            <span>{s.title}</span>
            {activeSection === s.id && <ChevronRight size={12} style={{ marginLeft: 'auto', color: theme.accent }} />}
          </button>
        ))}
      </div>

      {/* Content */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '24px 32px' }}>
        <h2 style={{ margin: '0 0 20px', fontSize: 20, fontWeight: 700, color: theme.text, display: 'flex', alignItems: 'center', gap: 10 }}>
          <span>{section.icon}</span>
          <span>{section.title}</span>
        </h2>
        {section.content.map((item, i) => (
          <div key={i} style={{ marginBottom: 24 }}>
            <h3 style={{ margin: '0 0 6px', fontSize: 14, fontWeight: 600, color: theme.accent }}>{item.heading}</h3>
            <p style={{ margin: 0, fontSize: 13, color: theme.textMuted, lineHeight: 1.7 }}>{item.body}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function AboutView({ theme }) {
  const TECH_STACK = [
    { label: 'Frontend', value: 'React 19' },
    { label: 'Editor', value: 'Monaco Editor' },
    { label: 'Terminal', value: 'xterm.js' },
    { label: 'Backend', value: 'Node.js + Express' },
    { label: 'Realtime', value: 'Socket.io' },
    { label: 'Animations', value: 'Framer Motion' },
    { label: 'Icons', value: 'Lucide React' },
    { label: 'Styling', value: 'Inline styles (theme system)' },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 40, gap: 20, textAlign: 'center' }}>
      {/* Logo */}
      <div style={{
        fontSize: 52, fontWeight: 900, letterSpacing: '-2px', lineHeight: 1,
        background: `linear-gradient(135deg, ${theme.accent}, ${theme.accentDim || theme.accent}aa)`,
        WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
        backgroundClip: 'text',
      }}>
        Devante IDE
      </div>

      <div style={{ fontSize: 13, color: theme.accent, fontWeight: 600, letterSpacing: '0.1em', textTransform: 'uppercase' }}>
        AI-Powered Development Environment
      </div>

      <div style={{
        display: 'inline-block', padding: '4px 14px', borderRadius: 20,
        background: theme.border, fontSize: 12, color: theme.textMuted,
      }}>
        Version 1.0.0
      </div>

      {/* Tech stack */}
      <div style={{
        width: '100%', maxWidth: 400,
        background: theme.inputBg, border: `1px solid ${theme.border}`,
        borderRadius: 10, overflow: 'hidden', marginTop: 8,
      }}>
        <div style={{ padding: '8px 16px', borderBottom: `1px solid ${theme.border}`, fontSize: 11, fontWeight: 600, color: theme.textFaint, textTransform: 'uppercase', letterSpacing: '0.08em' }}>
          Built With
        </div>
        {TECH_STACK.map((t, i) => (
          <div key={t.label} style={{
            display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            padding: '7px 16px', fontSize: 12,
            borderBottom: i < TECH_STACK.length - 1 ? `1px solid ${theme.border}` : 'none',
          }}>
            <span style={{ color: theme.textMuted }}>{t.label}</span>
            <span style={{ color: theme.text, fontWeight: 500 }}>{t.value}</span>
          </div>
        ))}
      </div>

      {/* Attribution */}
      <div style={{ fontSize: 12, color: theme.textFaint, lineHeight: 1.8 }}>
        <p style={{ margin: 0 }}>License: ISC</p>
        <p style={{ margin: 0 }}>Based on <strong style={{ color: theme.textMuted }}>ARIA IDE</strong> by Mohammed Awais (AM)</p>
      </div>

      {/* Links */}
      <div style={{ display: 'flex', gap: 12 }}>
        {[
          { label: '📁 GitHub', href: 'https://github.com' },
          { label: '📖 Documentation', href: '#' },
        ].map(link => (
          <a
            key={link.label}
            href={link.href}
            target="_blank"
            rel="noreferrer"
            style={{
              padding: '7px 16px', borderRadius: 8, fontSize: 12, fontWeight: 500,
              border: `1px solid ${theme.border}`, color: theme.text,
              textDecoration: 'none', background: theme.inputBg,
              transition: 'border-color 0.1s',
            }}
            onMouseEnter={e => { e.currentTarget.style.borderColor = theme.accent; }}
            onMouseLeave={e => { e.currentTarget.style.borderColor = theme.border; }}
          >
            {link.label}
          </a>
        ))}
      </div>
    </div>
  );
}

function ReleasesView({ theme }) {
  return (
    <div style={{ padding: '24px 32px', overflowY: 'auto', height: '100%', boxSizing: 'border-box' }}>
      {RELEASES.map(release => (
        <div key={release.version}>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 12, marginBottom: 16 }}>
            <h2 style={{ margin: 0, fontSize: 22, fontWeight: 800, color: theme.text }}>{release.version}</h2>
            <span style={{
              fontSize: 11, padding: '2px 10px', borderRadius: 12,
              background: theme.accentDim || `${theme.accent}22`, color: theme.accent, fontWeight: 600,
            }}>
              {release.tag}
            </span>
            <span style={{ fontSize: 12, color: theme.textFaint, marginLeft: 'auto' }}>{release.date}</span>
          </div>
          <ul style={{ margin: 0, padding: 0, listStyle: 'none' }}>
            {release.changes.map((c, i) => (
              <li key={i} style={{
                display: 'flex', alignItems: 'flex-start', gap: 10,
                padding: '6px 0', fontSize: 13, color: theme.textMuted, lineHeight: 1.5,
                borderBottom: i < release.changes.length - 1 ? `1px solid ${theme.border}` : 'none',
              }}>
                <span style={{ color: theme.accent, flexShrink: 0, marginTop: 1 }}>•</span>
                <span>{c}</span>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

function ShortcutsView({ theme }) {
  return (
    <div style={{ padding: '20px 24px', overflowY: 'auto', height: '100%', boxSizing: 'border-box' }}>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
        {SHORTCUT_GROUPS.map(group => (
          <div key={group.group}>
            <div style={{
              fontSize: 11, fontWeight: 700, letterSpacing: '0.08em',
              color: theme.accent, textTransform: 'uppercase', marginBottom: 10,
            }}>
              {group.group}
            </div>
            <div style={{
              background: theme.inputBg, border: `1px solid ${theme.border}`,
              borderRadius: 8, overflow: 'hidden',
            }}>
              {group.shortcuts.map((s, i) => (
                <div key={s.key} style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  padding: '7px 12px', fontSize: 12,
                  borderBottom: i < group.shortcuts.length - 1 ? `1px solid ${theme.border}` : 'none',
                }}>
                  <span style={{ color: theme.textMuted }}>{s.action}</span>
                  <kbd style={{
                    fontSize: 10, fontFamily: 'monospace', color: theme.textFaint,
                    background: theme.border, padding: '2px 7px', borderRadius: 4,
                    whiteSpace: 'nowrap', flexShrink: 0, marginLeft: 8,
                  }}>
                    {s.key}
                  </kbd>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// MAIN COMPONENT
// ─────────────────────────────────────────────

const MODE_META = {
  docs:      { label: 'Documentation', icon: <BookOpen size={15} /> },
  about:     { label: 'About',         icon: <Info size={15} /> },
  releases:  { label: 'Release Notes', icon: <GitBranch size={15} /> },
  shortcuts: { label: 'Shortcuts',     icon: <Keyboard size={15} /> },
};

function HelpModal({ theme, mode: initialMode, onClose }) {
  const [mode, setMode] = useState(initialMode || 'docs');

  const renderContent = () => {
    switch (mode) {
      case 'docs':      return <DocsView theme={theme} />;
      case 'about':     return <AboutView theme={theme} />;
      case 'releases':  return <ReleasesView theme={theme} />;
      case 'shortcuts': return <ShortcutsView theme={theme} />;
      default:          return <DocsView theme={theme} />;
    }
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        style={{
          position: 'fixed', inset: 0, zIndex: 1000,
          background: 'rgba(0,0,0,0.65)', backdropFilter: 'blur(6px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          padding: 24,
        }}
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.96, opacity: 0, y: 12 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.96, opacity: 0, y: 12 }}
          transition={{ duration: 0.18 }}
          style={{
            width: '100%', maxWidth: 900, height: '80vh',
            background: theme.cardBg, border: `1px solid ${theme.borderFocus}`,
            borderRadius: 14, overflow: 'hidden',
            boxShadow: theme.glowStrong,
            display: 'flex', flexDirection: 'column',
          }}
          onClick={e => e.stopPropagation()}
        >
          {/* Header / tab bar */}
          <div style={{
            display: 'flex', alignItems: 'center',
            borderBottom: `1px solid ${theme.border}`,
            padding: '0 16px',
            flexShrink: 0,
          }}>
            <span style={{ fontSize: 13, fontWeight: 700, color: theme.text, marginRight: 16, padding: '12px 0' }}>
              Help
            </span>
            <div style={{ display: 'flex', flex: 1, gap: 2 }}>
              {Object.entries(MODE_META).map(([key, meta]) => (
                <button
                  key={key}
                  onClick={() => setMode(key)}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 6,
                    padding: '10px 14px', fontSize: 12, fontWeight: 500,
                    background: 'transparent', border: 'none', cursor: 'pointer',
                    color: mode === key ? theme.accent : theme.textMuted,
                    borderBottom: mode === key ? `2px solid ${theme.accent}` : '2px solid transparent',
                    transition: 'color 0.1s',
                    marginBottom: -1,
                  }}
                >
                  {meta.icon}
                  {meta.label}
                </button>
              ))}
            </div>
            <button
              onClick={onClose}
              style={{
                color: theme.textMuted, background: 'transparent',
                border: 'none', cursor: 'pointer', padding: 6, borderRadius: 6,
                display: 'flex', alignItems: 'center',
              }}
            >
              <X size={16} />
            </button>
          </div>

          {/* Body */}
          <div style={{ flex: 1, overflow: 'hidden' }}>
            <AnimatePresence mode="wait">
              <motion.div
                key={mode}
                initial={{ opacity: 0, x: 8 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -8 }}
                transition={{ duration: 0.12 }}
                style={{ height: '100%' }}
              >
                {renderContent()}
              </motion.div>
            </AnimatePresence>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

export default HelpModal;
