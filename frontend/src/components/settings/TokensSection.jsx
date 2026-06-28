import { SectionHeading } from './Primitives';

export function TokensSection({ draft, patch, theme }) {
  const tokenUsage = draft.tokenUsage || { used: 0, limit: 8192 };
  const pct = tokenUsage.limit > 0 ? Math.min((tokenUsage.used / tokenUsage.limit) * 100, 100) : 0;
  const barColor = pct > 85 ? theme.error : pct > 60 ? theme.warning : theme.success;

  const handleResetUsage = () => {
    patch('tokenUsage', 'used', 0);
  };

  return (
    <div>
      <SectionHeading
        title="Tokens"
        subtitle="Monitor your token usage across all AI models."
        theme={theme}
      />

      {/* Token usage display */}
      <div className="py-3 border-b" style={{ borderColor: theme.border }}>
        <p className="text-sm font-medium mb-4" style={{ color: theme.text }}>Token Usage</p>
        
        <div className="mb-4">
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
            <span style={{ fontSize: 12, color: theme.text, fontWeight: 600 }}>Context Window</span>
            <span style={{ fontSize: 11, fontFamily: 'monospace', color: theme.textMuted }}>
              {tokenUsage.used.toLocaleString()} / {tokenUsage.limit.toLocaleString()}
            </span>
          </div>
          <div style={{ height: 12, borderRadius: 6, background: theme.border, overflow: 'hidden' }}>
            <div
              style={{
                height: '100%', width: `${pct}%`, background: barColor,
                borderRadius: 6, boxShadow: `0 0 12px ${barColor}80`,
                transition: 'width 0.3s ease',
              }}
            />
          </div>
          <div style={{ marginTop: 4, fontSize: 11, color: theme.textFaint }}>{pct.toFixed(1)}% used</div>
        </div>

        <div className="space-y-2">
          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: `1px solid ${theme.border}` }}>
            <span style={{ fontSize: 12, color: theme.textMuted }}>Tokens Used</span>
            <span style={{ fontSize: 12, fontFamily: 'monospace', color: theme.text }}>{tokenUsage.used.toLocaleString()}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: `1px solid ${theme.border}` }}>
            <span style={{ fontSize: 12, color: theme.textMuted }}>Tokens Remaining</span>
            <span style={{ fontSize: 12, fontFamily: 'monospace', color: theme.success }}>{(tokenUsage.limit - tokenUsage.used).toLocaleString()}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: `1px solid ${theme.border}` }}>
            <span style={{ fontSize: 12, color: theme.textMuted }}>Context Limit</span>
            <span style={{ fontSize: 12, fontFamily: 'monospace', color: theme.textMuted }}>{tokenUsage.limit.toLocaleString()}</span>
          </div>
        </div>

        <button
          onClick={handleResetUsage}
          className="mt-4 px-4 py-2 rounded text-xs font-semibold transition-opacity hover:opacity-90"
          style={{ background: theme.hover, color: theme.text, border: `1px solid ${theme.border}` }}
        >
          Reset Token Usage
        </button>
      </div>
    </div>
  );
}
