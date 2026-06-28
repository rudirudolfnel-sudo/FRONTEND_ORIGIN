import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { THEME_LIST, EDITOR_FONTS } from '../themes';

// Import section components
import { AppearanceSection } from './settings/AppearanceSection';
import { EditorSection } from './settings/EditorSection';
import { AISection } from './settings/AISection';
import { APIKeysSection } from './settings/APIKeysSection';
import { NvidiaSection } from './settings/NvidiaSection';
import { HuggingFaceSection } from './settings/HuggingFaceSection';
import { GitHubSection } from './settings/GitHubSection';
import { MemoryServerSection } from './settings/MemoryServerSection';
import { SkillsSection } from './settings/SkillsSection';
import { ModelsSection } from './settings/ModelsSection';
import { DatasetsSection } from './settings/DatasetsSection';
import { TerminalSection } from './settings/TerminalSection';
import { GitSection } from './settings/GitSection';
import { EndpointsSection } from './settings/EndpointsSection';
import { ModelPrioritiesSection } from './settings/ModelPrioritiesSection';
import { KeyboardShortcutsSection } from './settings/KeyboardShortcutsSection';
import { PrivacySection } from './settings/PrivacySection';
import { TokensSection } from './settings/TokensSection';

// Primitive components moved to settings/Primitives.jsx
// Section components moved to separate files in settings/ directory

// ══════════════════════════════════════════════════════════════════════════════
// ─── CATEGORIES CONFIG ────────────────────────────────────────────────────────
// ══════════════════════════════════════════════════════════════════════════════

const CATEGORIES = [
  { id: 'appearance',      emoji: '🎨', label: 'Appearance' },
  { id: 'editor',          emoji: '📝', label: 'Editor' },
  { id: 'ai',              emoji: '🤖', label: 'AI Assistant' },
  { id: 'apikeys',         emoji: '🔑', label: 'API Keys' },
  { id: 'nvidia',          emoji: '⚡', label: 'Nvidia' },
  { id: 'huggingface',     emoji: '🤗', label: 'Hugging Face' },
  { id: 'github',          emoji: '🐙', label: 'GitHub' },
  { id: 'memoryserver',   emoji: '🧠', label: 'Memory Server' },
  { id: 'skills',          emoji: '🛠️', label: 'Skills' },
  { id: 'models',          emoji: '🧠', label: 'Models' },
  { id: 'datasets',        emoji: '📊', label: 'Datasets' },
  { id: 'billing',         emoji: '🔢', label: 'Tokens' },
  { id: 'terminal',        emoji: '🖥️', label: 'Terminal' },
  { id: 'git',             emoji: '🌿', label: 'Git' },
  { id: 'endpoints',       emoji: '🔗', label: 'Endpoints' },
  { id: 'modelpriorities', emoji: '🎯', label: 'Model Priorities' },
  { id: 'keyboard',        emoji: '⌨️', label: 'Keyboard Shortcuts' },
  { id: 'privacy',         emoji: '🔒', label: 'Privacy' },
];

// ══════════════════════════════════════════════════════════════════════════════
// ─── MAIN COMPONENT ───────────────────────────────────────────────────────────
// ══════════════════════════════════════════════════════════════════════════════

export default function FullSettingsPanel({ theme, settings, onSave, onClose }) {
  const [activeCategory, setActiveCategory] = useState('appearance');
  const [draft, setDraft] = useState(() => JSON.parse(JSON.stringify(settings)));
  const [showSavedToast, setShowSavedToast] = useState(false);

  // Patch a nested settings key: patch('editor', 'fontSize', 14)
  const patch = (section, key, value) => {
    setDraft(prev => ({
      ...prev,
      [section]: { ...prev[section], [key]: value },
    }));
  };

  // Patch a top-level key: patchRoot('nvidia', { ...nvidia, apiKey: 'x' })
  const patchRoot = (key, value) =>
    setDraft(prev => ({ ...prev, [key]: value }));

  const handleSave = () => {
    onSave(draft);
    setShowSavedToast(true);
    setTimeout(() => setShowSavedToast(false), 3000);
  };

  const handleExit = () => {
    onClose();
  };

  const renderContent = () => {
    const props = { draft, patch, patchRoot, theme };
    switch (activeCategory) {
      case 'appearance':      return <AppearanceSection {...props} />;
      case 'editor':          return <EditorSection {...props} />;
      case 'ai':              return <AISection {...props} />;
      case 'apikeys':         return <APIKeysSection {...props} />;
      case 'nvidia':          return <NvidiaSection {...props} />;
      case 'huggingface':     return <HuggingFaceSection {...props} />;
      case 'github':          return <GitHubSection {...props} />;
      case 'memoryserver':   return <MemoryServerSection {...props} />;
      case 'skills':          return <SkillsSection {...props} />;
      case 'models':          return <ModelsSection {...props} />;
      case 'datasets':        return <DatasetsSection {...props} />;
      case 'billing':         return <TokensSection {...props} />;
      case 'terminal':        return <TerminalSection {...props} />;
      case 'git':             return <GitSection {...props} />;
      case 'endpoints':       return <EndpointsSection {...props} />;
      case 'modelpriorities': return <ModelPrioritiesSection {...props} />;
      case 'keyboard':        return <KeyboardShortcutsSection {...props} />;
      case 'privacy':         return <PrivacySection {...props} />;
      default:                return null;
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex flex-col"
      style={{ background: theme.appBg }}
    >
      {/* ── Header ── */}
      <div
        className="h-24 flex items-center justify-between px-8 border-b shrink-0"
        style={{ 
          borderColor: theme.border, 
          background: theme.menuBgSolid,
          borderBottomWidth: '3px'
        }}
      >
        <div className="flex items-center gap-4">
          <span className="text-3xl">⚙️</span>
          <h1 className="text-lg font-bold" style={{ color: theme.text }}>
            Settings
          </h1>
        </div>
        <div className="flex gap-4">
          <button
            onClick={handleExit}
            className="px-6 py-4 rounded text-sm font-semibold transition-all hover:scale-105"
            style={{ 
              background: theme.hover, 
              color: theme.text,
              border: `2px solid ${theme.border}`,
              minWidth: '100px'
            }}
          >
            Exit
          </button>
          <button
            onClick={handleSave}
            className="px-8 py-4 rounded text-sm font-bold transition-all hover:scale-105"
            style={{
              background: theme.accent,
              color: theme.textInverse,
              boxShadow: theme.glow,
              border: `2px solid ${theme.accent}`,
              minWidth: '140px'
            }}
          >
            Save
          </button>
        </div>
      </div>

      {/* ── Body ── */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left sidebar */}
        <nav
          className="shrink-0 flex flex-col py-2 border-r overflow-y-auto"
          style={{
            width: 220,
            background: theme.sidebarBg,
            borderColor: theme.border,
          }}
        >
          {CATEGORIES.map(cat => {
            const isActive = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => setActiveCategory(cat.id)}
                className="flex items-center gap-2.5 w-full px-4 py-2.5 text-left text-xs transition-colors border-l-2"
                style={{
                  background: isActive ? theme.selected : 'transparent',
                  borderLeftColor: isActive ? theme.accent : 'transparent',
                  color: isActive ? theme.text : theme.textMuted,
                  fontWeight: isActive ? 600 : 400,
                }}
              >
                <span className="text-base leading-none select-none">{cat.emoji}</span>
                <span>{cat.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Right content */}
        <main
          className="flex-1 overflow-y-auto"
          style={{ background: theme.appBg }}
        >
          <div className="max-w-2xl mx-auto px-8 py-8">
            {renderContent()}
          </div>
        </main>
      </div>

      {/* Toast notification */}
      {showSavedToast && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 20 }}
          className="fixed bottom-8 left-1/2 transform -translate-x-1/2 px-6 py-3 rounded-lg shadow-lg"
          style={{
            background: theme.success,
            color: '#fff',
            zIndex: 100,
          }}
        >
          Settings saved
        </motion.div>
      )}
    </motion.div>
  );
}
