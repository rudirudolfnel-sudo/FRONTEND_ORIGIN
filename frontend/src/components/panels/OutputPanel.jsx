import React from 'react';

function OutputPanel({ theme, outputLog }) {
  const bottomRef = React.useRef(null);
  const [autoScroll, setAutoScroll] = React.useState(true);
  const [source, setSource] = React.useState('Devante IDE');

  React.useEffect(() => {
    if (autoScroll && bottomRef.current) {
      bottomRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [outputLog, autoScroll]);

  const defaultLog = `[Devante IDE] v1.0.0 - Initialised
[Devante IDE] Backend connected on port 3001
[Devante IDE] File system watching enabled
[Devante IDE] AI proxy ready (OpenAI · Anthropic · Groq · Gemini · Nvidia)
[Devante IDE] Monaco Editor loaded - JetBrains Mono font active
[Devante IDE] xterm.js terminal initialised
[Devante IDE] Theme system loaded - 5 themes available
[Devante IDE] Ready.`;

  const displayLog = outputLog || defaultLog;

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      {/* Source selector + auto-scroll toggle */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '4px 10px', borderBottom: `1px solid ${theme.border}` }}>
        <select value={source} onChange={e => setSource(e.target.value)}
          style={{
            background: theme.inputBg, color: theme.text, border: `1px solid ${theme.border}`,
            borderRadius: 4, fontSize: 10, padding: '2px 6px',
          }}>
          <option>Devante IDE</option>
          <option>Language Server</option>
          <option>Git</option>
          <option>AI Agent</option>
        </select>
        <label style={{
          fontSize: 10, color: theme.textMuted, display: 'flex', alignItems: 'center',
          gap: 4, marginLeft: 'auto', cursor: 'pointer',
        }}>
          <input type="checkbox" checked={autoScroll} onChange={e => setAutoScroll(e.target.checked)} />
          Auto-scroll
        </label>
      </div>

      {/* Log */}
      <pre style={{
        flex: 1, overflowY: 'auto', margin: 0, padding: '8px 12px',
        fontFamily: 'JetBrains Mono, monospace', fontSize: 11,
        color: theme.textMuted, lineHeight: 1.6, whiteSpace: 'pre-wrap', wordBreak: 'break-all',
      }}>
        {displayLog}
        <div ref={bottomRef} />
      </pre>
    </div>
  );
}

export default OutputPanel;
