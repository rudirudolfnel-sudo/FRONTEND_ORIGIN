import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, FileText, Zap, X } from 'lucide-react';

const COMMANDS = [
  { id: 'file.new', label: 'File: New File', shortcut: 'Ctrl+N' },
  { id: 'file.open-workspace', label: 'File: Open Workspace…', shortcut: 'Ctrl+Shift+O' },
  { id: 'file.save', label: 'File: Save', shortcut: 'Ctrl+S' },
  { id: 'file.save-all', label: 'File: Save All', shortcut: 'Ctrl+K S' },
  { id: 'view.explorer', label: 'View: Show Explorer', shortcut: 'Ctrl+Shift+E' },
  { id: 'view.search', label: 'View: Show Search', shortcut: 'Ctrl+Shift+F' },
  { id: 'view.git', label: 'View: Show Source Control', shortcut: 'Ctrl+Shift+G' },
  { id: 'view.terminal', label: 'View: Toggle Terminal', shortcut: 'Ctrl+`' },
  { id: 'view.ai-panel', label: 'View: Toggle AI Panel', shortcut: 'Ctrl+Shift+A' },
  { id: 'view.command-palette', label: 'View: Open Command Palette', shortcut: 'Ctrl+Shift+P' },
  { id: 'view.zen-mode', label: 'View: Toggle Zen Mode', shortcut: 'Ctrl+K Z' },
  { id: 'view.toggle-sidebar', label: 'View: Toggle Sidebar', shortcut: 'Ctrl+B' },
  { id: 'view.problems', label: 'View: Show Problems', shortcut: 'Ctrl+Shift+M' },
  { id: 'edit.find-in-files', label: 'Edit: Find in Files', shortcut: 'Ctrl+Shift+F' },
  { id: 'edit.format-document', label: 'Edit: Format Document', shortcut: 'Shift+Alt+F' },
  { id: 'agent.new-task', label: 'Agent: Create New Task' },
  { id: 'agent.stop', label: 'Agent: Stop Active Agent' },
  { id: 'agent.open-chat', label: 'Agent: Open AI Chat', shortcut: 'Ctrl+Shift+A' },
  { id: 'run.run-file', label: 'Run: Run Active File', shortcut: 'Ctrl+F5' },
  { id: 'run.start-debug', label: 'Run: Start Debugging', shortcut: 'F5' },
  { id: 'terminal.new', label: 'Terminal: New Terminal', shortcut: 'Ctrl+`' },
  { id: 'terminal.clear', label: 'Terminal: Clear Terminal' },
  { id: 'help.documentation', label: 'Help: Open Documentation' },
  { id: 'help.keyboard-shortcuts', label: 'Help: Keyboard Shortcuts', shortcut: 'Ctrl+K Ctrl+S' },
  { id: 'help.about', label: 'Help: About Devante IDE' },
  { id: 'file.preferences', label: 'Preferences: Open Settings', shortcut: 'Ctrl+,' },
];

function flattenFiles(items, prefix = '') {
  const flat = [];
  if (!items) return flat;
  for (const item of items) {
    if (item.type === 'file') {
      flat.push({ ...item, displayPath: prefix ? `${prefix}/${item.name}` : item.name });
    } else if (item.children) {
      flat.push(...flattenFiles(item.children, prefix ? `${prefix}/${item.name}` : item.name));
    }
  }
  return flat;
}

function fuzzy(str, query) {
  if (!query) return true;
  const s = str.toLowerCase();
  const q = query.toLowerCase();
  let si = 0;
  for (let i = 0; i < q.length; i++) {
    const idx = s.indexOf(q[i], si);
    if (idx < 0) return false;
    si = idx + 1;
  }
  return true;
}

function CommandPalette({ theme, files, openTabs: _openTabs, onSelectFile, onCommand, onClose }) {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(0);
  const inputRef = useRef(null);
  const listRef = useRef(null);

  useEffect(() => { inputRef.current?.focus(); }, []);

  const flatFiles = flattenFiles(files);

  const matchedFiles = query
    ? flatFiles.filter(f => fuzzy(f.displayPath || f.name, query)).slice(0, 8)
    : flatFiles.slice(0, 5);

  const matchedCmds = query
    ? COMMANDS.filter(c => fuzzy(c.label, query)).slice(0, 10)
    : COMMANDS.slice(0, 8);

  const allItems = [
    ...matchedFiles.map(f => ({ kind: 'file', data: f })),
    ...matchedCmds.map(c => ({ kind: 'cmd', data: c })),
  ];

  useEffect(() => { setSelected(0); }, [query]);

  const selectItem = useCallback((item) => {
    if (!item) return;
    if (item.kind === 'file') { onSelectFile(item.data); onClose(); }
    else { onCommand(item.data.id); onClose(); }
  }, [onSelectFile, onCommand, onClose]);

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') { onClose(); return; }
    if (e.key === 'ArrowDown') { e.preventDefault(); setSelected(p => Math.min(p + 1, allItems.length - 1)); }
    if (e.key === 'ArrowUp') { e.preventDefault(); setSelected(p => Math.max(p - 1, 0)); }
    if (e.key === 'Enter') { selectItem(allItems[selected]); }
  };

  // Scroll selected item into view
  useEffect(() => {
    if (!listRef.current) return;
    const el = listRef.current.querySelector('[data-selected="true"]');
    if (el) el.scrollIntoView({ block: 'nearest' });
  }, [selected]);

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        style={{
          position: 'fixed', inset: 0, zIndex: 1000,
          display: 'flex', justifyContent: 'center', paddingTop: '12vh',
          background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)',
        }}
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.96, y: -8, opacity: 0 }}
          animate={{ scale: 1, y: 0, opacity: 1 }}
          exit={{ scale: 0.96, y: -8, opacity: 0 }}
          transition={{ duration: 0.15 }}
          style={{
            width: '100%', maxWidth: 600, height: 'fit-content', maxHeight: '70vh',
            background: theme.cardBg, border: `1px solid ${theme.borderFocus}`,
            borderRadius: 12, overflow: 'hidden', boxShadow: theme.glowStrong,
            display: 'flex', flexDirection: 'column',
          }}
          onClick={e => e.stopPropagation()}
        >
          {/* Search input */}
          <div style={{
            display: 'flex', alignItems: 'center', gap: 10,
            padding: '10px 14px', borderBottom: `1px solid ${theme.border}`,
          }}>
            <Search size={16} style={{ color: theme.accent, flexShrink: 0 }} />
            <input
              ref={inputRef}
              value={query}
              onChange={e => setQuery(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Search files and commands…"
              style={{
                flex: 1, background: 'transparent', border: 'none', outline: 'none',
                fontSize: 14, color: theme.text, fontFamily: 'Inter, sans-serif',
              }}
            />
            <button
              onClick={onClose}
              style={{ color: theme.textMuted, background: 'transparent', border: 'none', cursor: 'pointer', padding: 2 }}
            >
              <X size={14} />
            </button>
          </div>

          {/* Results list */}
          <div ref={listRef} style={{ overflowY: 'auto', flex: 1, padding: '4px 0' }}>
            {matchedFiles.length > 0 && (
              <>
                <div style={{
                  fontSize: 10, fontWeight: 600, letterSpacing: '0.08em',
                  color: theme.textFaint, padding: '6px 14px 3px', textTransform: 'uppercase',
                }}>
                  Files
                </div>
                {matchedFiles.map((f, i) => (
                  <div
                    key={f.path || f.name}
                    data-selected={selected === i}
                    onMouseEnter={() => setSelected(i)}
                    onClick={() => { onSelectFile(f); onClose(); }}
                    style={{
                      display: 'flex', alignItems: 'center', gap: 10,
                      padding: '7px 14px', cursor: 'pointer', fontSize: 13,
                      background: selected === i ? theme.selected : 'transparent',
                      borderLeft: selected === i ? `2px solid ${theme.accent}` : '2px solid transparent',
                      transition: 'background 0.08s',
                    }}
                  >
                    <FileText size={14} style={{ flexShrink: 0, color: selected === i ? theme.accent : theme.textMuted }} />
                    <span style={{ flex: 1, color: theme.text }}>{f.name}</span>
                    <span style={{ fontSize: 10, color: theme.textFaint, fontFamily: 'monospace' }}>{f.displayPath}</span>
                  </div>
                ))}
              </>
            )}

            {matchedCmds.length > 0 && (
              <>
                <div style={{
                  fontSize: 10, fontWeight: 600, letterSpacing: '0.08em',
                  color: theme.textFaint, padding: '6px 14px 3px', textTransform: 'uppercase', marginTop: 4,
                }}>
                  Commands
                </div>
                {matchedCmds.map((c, i) => {
                  const idx = matchedFiles.length + i;
                  return (
                    <div
                      key={c.id}
                      data-selected={selected === idx}
                      onMouseEnter={() => setSelected(idx)}
                      onClick={() => { onCommand(c.id); onClose(); }}
                      style={{
                        display: 'flex', alignItems: 'center', gap: 10,
                        padding: '7px 14px', cursor: 'pointer', fontSize: 13,
                        background: selected === idx ? theme.selected : 'transparent',
                        borderLeft: selected === idx ? `2px solid ${theme.accent}` : '2px solid transparent',
                        transition: 'background 0.08s',
                      }}
                    >
                      <Zap size={14} style={{ flexShrink: 0, color: selected === idx ? theme.accent : theme.textMuted }} />
                      <span style={{ flex: 1, color: theme.text }}>{c.label}</span>
                      {c.shortcut && (
                        <span style={{
                          fontSize: 10, color: theme.textFaint, fontFamily: 'monospace',
                          background: theme.border, padding: '1px 6px', borderRadius: 4,
                        }}>
                          {c.shortcut}
                        </span>
                      )}
                    </div>
                  );
                })}
              </>
            )}

            {allItems.length === 0 && (
              <div style={{ padding: 24, textAlign: 'center', color: theme.textMuted, fontSize: 13 }}>
                No results for "{query}"
              </div>
            )}
          </div>

          {/* Footer hints */}
          <div style={{
            padding: '6px 14px', borderTop: `1px solid ${theme.border}`,
            display: 'flex', gap: 16, fontSize: 10, color: theme.textFaint,
          }}>
            <span>↑↓ navigate</span>
            <span>Enter select</span>
            <span>Esc close</span>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

export default CommandPalette;
