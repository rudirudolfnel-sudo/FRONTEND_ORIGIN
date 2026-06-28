import { useState } from 'react';
import { SectionHeading } from './Primitives';

export function EndpointsSection({ draft, patchRoot, theme }) {
  const [newName, setNewName] = useState('');
  const [newUrl, setNewUrl] = useState('');
  const [newKey, setNewKey] = useState('');

  const endpoints = draft.customEndpoints ?? [];

  const addEndpoint = () => {
    if (!newName.trim() || !newUrl.trim()) return;
    patchRoot('customEndpoints', [
      ...endpoints,
      {
        id: Date.now(),
        name: newName.trim(),
        url: newUrl.trim(),
        key: newKey.trim(),
      },
    ]);
    setNewName('');
    setNewUrl('');
    setNewKey('');
  };

  const removeEndpoint = (id) => {
    patchRoot('customEndpoints', endpoints.filter(e => e.id !== id));
  };

  const inputStyle = {
    background: theme.inputBg,
    color: theme.text,
    borderColor: theme.border,
  };

  return (
    <div>
      <SectionHeading
        title="Custom Endpoints"
        subtitle="Add OpenAI-compatible API endpoints for private, local, or self-hosted models."
        theme={theme}
      />

      {/* Add endpoint form */}
      <div
        className="rounded-lg p-4 mb-5 border"
        style={{ background: theme.cardBg, borderColor: theme.border }}
      >
        <p className="text-xs font-semibold tracking-wide mb-3" style={{ color: theme.textMuted }}>
          ADD ENDPOINT
        </p>
        <div className="space-y-2.5">
          <div>
            <label className="block text-xs mb-1" style={{ color: theme.textMuted }}>Name</label>
            <input
              type="text"
              value={newName}
              onChange={e => setNewName(e.target.value)}
              placeholder="My Local LLM"
              className="w-full rounded px-2 py-1.5 text-xs border focus:outline-none settings-input"
              style={inputStyle}
            />
          </div>
          <div>
            <label className="block text-xs mb-1" style={{ color: theme.textMuted }}>Base URL</label>
            <input
              type="text"
              value={newUrl}
              onChange={e => setNewUrl(e.target.value)}
              placeholder="http://localhost:11434/v1"
              className="w-full rounded px-2 py-1.5 text-xs border focus:outline-none settings-input"
              style={inputStyle}
            />
          </div>
          <div>
            <label className="block text-xs mb-1" style={{ color: theme.textMuted }}>
              API Key <span style={{ color: theme.textFaint }}>(optional)</span>
            </label>
            <input
              type="password"
              value={newKey}
              onChange={e => setNewKey(e.target.value)}
              placeholder="sk-..."
              className="w-full rounded px-2 py-1.5 text-xs border focus:outline-none settings-input"
              style={inputStyle}
            />
          </div>
          <button
            onClick={addEndpoint}
            disabled={!newName.trim() || !newUrl.trim()}
            className="px-4 py-1.5 rounded text-xs font-semibold mt-1 transition-opacity disabled:opacity-40"
            style={{ background: theme.accent, color: theme.textInverse }}
          >
            + Add Endpoint
          </button>
        </div>
      </div>

      {/* Endpoint list */}
      {endpoints.length === 0 ? (
        <p className="text-xs text-center py-8" style={{ color: theme.textFaint }}>
          No custom endpoints configured yet.
        </p>
      ) : (
        <div className="space-y-2">
          {endpoints.map((ep, i) => (
            <div
              key={ep.id ?? i}
              className="flex items-center justify-between px-4 py-3 rounded-lg border"
              style={{ background: theme.cardBg, borderColor: theme.border }}
            >
              <div className="flex-1 min-w-0 pr-4">
                <p className="text-sm font-medium truncate" style={{ color: theme.text }}>
                  {ep.name}
                </p>
                <p className="text-xs truncate mt-0.5" style={{ color: theme.textMuted }}>
                  {ep.url}
                </p>
                {ep.key && (
                  <p className="text-xs mt-0.5 font-mono" style={{ color: theme.textFaint }}>
                    Key: {ep.key.slice(0, 8)}••••••••
                  </p>
                )}
              </div>
              <button
                onClick={() => removeEndpoint(ep.id ?? i)}
                className="px-2.5 py-1 rounded text-xs font-medium shrink-0 transition-opacity hover:opacity-75"
                style={{ background: theme.errorBg, color: theme.error }}
              >
                Remove
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
