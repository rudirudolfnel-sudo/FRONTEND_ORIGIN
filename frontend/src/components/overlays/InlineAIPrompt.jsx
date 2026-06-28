import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Wand2, X, Loader } from 'lucide-react';

const SETTINGS_KEY = 'devante-settings';

function getSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

async function callAI(prompt, fileContent, fileName) {
  const s = getSettings();
  const model = s?.ai?.defaultModel || 'gpt-4';

  const isAnthropic = model.startsWith('claude');
  const isGemini = model.startsWith('gemini');
  const isNvidia = s?.nvidia?.models?.includes(model);

  const provider = isAnthropic ? 'anthropic' : isGemini ? 'gemini' : isNvidia ? 'nvidia' : 'openai';

  const apiKey =
    s?.apiKeys?.[isAnthropic ? 'anthropic' : isGemini ? 'gemini' : 'openai'] ||
    (isNvidia ? s?.nvidia?.apiKey : '');

  if (!apiKey) throw new Error(`No API key configured for ${provider}. Add it in Settings → API Keys.`);

  const res = await fetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model,
      provider,
      apiKey,
      messages: [
        {
          role: 'system',
          content: `You are an expert code editor. The user wants you to modify a ${fileName || 'code'} file. Return ONLY the complete modified file content, no explanations, no markdown fences.`,
        },
        {
          role: 'user',
          content: `File: ${fileName}\n\nCurrent content:\n${fileContent?.slice(0, 4000)}\n\nInstruction: ${prompt}\n\nReturn the complete modified file:`,
        },
      ],
    }),
  });

  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'AI request failed');
  return data.content;
}

const QUICK_ACTIONS = [
  { label: '✨ Refactor', prompt: 'Refactor this code for clarity, performance, and best practices.' },
  { label: '🧪 Add Tests', prompt: 'Add comprehensive unit tests for all functions in this file.' },
  { label: '💬 Add Comments', prompt: 'Add clear JSDoc/inline comments to explain all functions and complex logic.' },
  { label: '🐛 Fix Bugs', prompt: 'Identify and fix any bugs, edge cases, and error handling issues.' },
  { label: '⚡ Optimize', prompt: 'Optimize this code for speed and memory efficiency.' },
  { label: '🔒 Secure', prompt: 'Review and fix any security vulnerabilities in this code.' },
];

function InlineAIPrompt({ theme, currentFile, fileContent, onApplyCode, onClose }) {
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const inputRef = useRef(null);

  useEffect(() => { inputRef.current?.focus(); }, []);

  const handleSubmit = async (customPrompt) => {
    const p = customPrompt || prompt;
    if (!p.trim() || loading) return;
    setLoading(true);
    setError(null);
    try {
      const result = await callAI(p, fileContent, currentFile?.name);
      onApplyCode(result);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSubmit(); }
    if (e.key === 'Escape') onClose();
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        style={{
          position: 'fixed', inset: 0, zIndex: 1000,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)',
        }}
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.95, y: 10, opacity: 0 }}
          animate={{ scale: 1, y: 0, opacity: 1 }}
          exit={{ scale: 0.95, y: 10, opacity: 0 }}
          transition={{ duration: 0.15 }}
          style={{
            width: '100%', maxWidth: 520,
            background: theme.cardBg, border: `1px solid ${theme.borderFocus}`,
            borderRadius: 12, overflow: 'hidden', boxShadow: theme.glowStrong,
          }}
          onClick={e => e.stopPropagation()}
        >
          {/* Header */}
          <div style={{
            display: 'flex', alignItems: 'center', gap: 8,
            padding: '12px 16px', borderBottom: `1px solid ${theme.border}`,
          }}>
            <Wand2 size={16} style={{ color: theme.accent }} />
            <span style={{ fontSize: 13, fontWeight: 600, color: theme.text }}>AI Inline Edit</span>
            {currentFile && (
              <span style={{
                fontSize: 11, color: theme.accent,
                background: theme.accentDim, padding: '1px 8px', borderRadius: 10,
              }}>
                {currentFile.name}
              </span>
            )}
            <button
              onClick={onClose}
              style={{ marginLeft: 'auto', color: theme.textMuted, background: 'transparent', border: 'none', cursor: 'pointer', padding: 2 }}
            >
              <X size={14} />
            </button>
          </div>

          {/* Quick actions */}
          <div style={{
            display: 'flex', flexWrap: 'wrap', gap: 6,
            padding: '10px 14px', borderBottom: `1px solid ${theme.border}`,
          }}>
            {QUICK_ACTIONS.map(a => (
              <button
                key={a.label}
                onClick={() => handleSubmit(a.prompt)}
                disabled={loading}
                style={{
                  fontSize: 11, padding: '4px 10px', borderRadius: 6,
                  border: `1px solid ${theme.border}`, background: theme.inputBg,
                  color: theme.textMuted, cursor: loading ? 'wait' : 'pointer',
                  transition: 'border-color 0.1s, color 0.1s',
                  opacity: loading ? 0.6 : 1,
                }}
                onMouseEnter={e => {
                  if (!loading) {
                    e.currentTarget.style.borderColor = theme.accent;
                    e.currentTarget.style.color = theme.text;
                  }
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.borderColor = theme.border;
                  e.currentTarget.style.color = theme.textMuted;
                }}
              >
                {a.label}
              </button>
            ))}
          </div>

          {/* Prompt textarea */}
          <div style={{ padding: '12px 14px' }}>
            <textarea
              ref={inputRef}
              value={prompt}
              onChange={e => setPrompt(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Describe the change you want… (Enter to apply, Shift+Enter for newline)"
              rows={3}
              disabled={loading}
              style={{
                width: '100%', background: theme.inputBg,
                border: `1px solid ${theme.border}`, borderRadius: 8,
                padding: '8px 12px', fontSize: 12, color: theme.text,
                resize: 'none', outline: 'none', fontFamily: 'Inter, sans-serif',
                boxSizing: 'border-box', opacity: loading ? 0.7 : 1,
              }}
            />

            {error && (
              <p style={{ fontSize: 11, color: theme.error || '#f87171', marginTop: 6, marginBottom: 0 }}>
                {error}
              </p>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 10 }}>
              <button
                onClick={onClose}
                style={{
                  padding: '6px 14px', borderRadius: 6, border: 'none',
                  background: theme.hover, color: theme.textMuted,
                  cursor: 'pointer', fontSize: 12,
                }}
              >
                Cancel
              </button>
              <button
                onClick={() => handleSubmit()}
                disabled={loading || !prompt.trim() || !currentFile}
                style={{
                  padding: '6px 16px', borderRadius: 6, border: 'none',
                  background: loading || !prompt.trim() || !currentFile ? theme.border : theme.accent,
                  color: loading || !prompt.trim() || !currentFile ? theme.textMuted : (theme.textInverse || '#fff'),
                  cursor: loading ? 'wait' : (!prompt.trim() || !currentFile) ? 'not-allowed' : 'pointer',
                  fontSize: 12, fontWeight: 600,
                  display: 'flex', alignItems: 'center', gap: 6,
                  boxShadow: loading || !prompt.trim() ? 'none' : theme.glow,
                  transition: 'background 0.15s',
                }}
              >
                {loading ? (
                  <>
                    <Loader size={13} style={{ animation: 'spin 1s linear infinite' }} />
                    Applying…
                  </>
                ) : (
                  '✦ Apply'
                )}
              </button>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

export default InlineAIPrompt;
