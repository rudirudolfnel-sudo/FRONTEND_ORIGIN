import React, { useState } from 'react';
import { CheckCircle } from 'lucide-react';

function ProblemsPanel({ theme, problems }) {
  const [filter, setFilter] = useState('');
  const [selected, setSelected] = useState(null);
  const [typeFilter, setTypeFilter] = useState('all');

  const filtered = problems.filter(p => {
    if (typeFilter !== 'all' && p.type !== typeFilter) return false;
    if (filter && !p.message.toLowerCase().includes(filter.toLowerCase()) && !p.file?.toLowerCase().includes(filter.toLowerCase())) return false;
    return true;
  });

  const errorCount = problems.filter(p => p.type === 'error').length;
  const warnCount = problems.filter(p => p.type === 'warning').length;
  const infoCount = problems.filter(p => p.type === 'info').length;

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      {/* Filter bar */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '6px 10px', borderBottom: `1px solid ${theme.border}` }}>
        {[
          { id: 'error', label: `Errors ${errorCount}`, color: theme.error },
          { id: 'warning', label: `Warnings ${warnCount}`, color: theme.warning },
          { id: 'info', label: `Info ${infoCount}`, color: theme.info },
        ].map(f => (
          <button key={f.id} onClick={() => setTypeFilter(typeFilter === f.id ? 'all' : f.id)}
            style={{
              fontSize: 10, padding: '2px 8px', borderRadius: 12, border: 'none', cursor: 'pointer',
              background: typeFilter === f.id ? f.color + '33' : 'transparent',
              color: typeFilter === f.id ? f.color : theme.textMuted,
            }}>
            {f.label}
          </button>
        ))}
        <input
          value={filter}
          onChange={e => setFilter(e.target.value)}
          placeholder="Filter…"
          style={{
            marginLeft: 'auto', background: theme.inputBg, border: `1px solid ${theme.border}`,
            borderRadius: 4, padding: '2px 8px', fontSize: 11, color: theme.text,
            outline: 'none', width: 140,
          }}
        />
      </div>

      {/* List */}
      <div style={{ flex: 1, overflowY: 'auto' }}>
        {filtered.length === 0 ? (
          <div style={{
            display: 'flex', flexDirection: 'column', alignItems: 'center',
            justifyContent: 'center', height: '100%', color: theme.success, opacity: 0.6,
          }}>
            <CheckCircle size={28} style={{ marginBottom: 8 }} />
            <span style={{ fontSize: 12 }}>No problems detected</span>
          </div>
        ) : (
          filtered.map((p, i) => (
            <div key={i} onClick={() => setSelected(i)}
              style={{
                display: 'flex', alignItems: 'flex-start', gap: 8, padding: '6px 12px',
                cursor: 'pointer', fontSize: 11,
                background: selected === i ? theme.selected : 'transparent',
                borderLeft: selected === i ? `2px solid ${theme.accent}` : '2px solid transparent',
              }}>
              <span style={{
                color: p.type === 'error' ? theme.error : p.type === 'warning' ? theme.warning : theme.info,
                marginTop: 1,
              }}>
                {p.type === 'error' ? '✕' : p.type === 'warning' ? '⚠' : 'ℹ'}
              </span>
              <span style={{ flex: 1, color: theme.text }}>{p.message}</span>
              {p.file && (
                <span style={{
                  color: theme.textFaint, fontFamily: 'JetBrains Mono, monospace',
                  fontSize: 10, whiteSpace: 'nowrap',
                }}>
                  {p.file}{p.line != null ? `:${p.line}:${p.col || 0}` : ''}
                </span>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export default ProblemsPanel;
