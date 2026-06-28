import React, { useState, useRef, useEffect } from 'react';
import { ChevronRight } from 'lucide-react';

function DebugConsole({ theme }) {
  const [history, setHistory] = useState([
    { type: 'info', text: 'Devante IDE Debug Console' },
    { type: 'info', text: 'Type an expression to evaluate. Variables and breakpoints connect here during active debug sessions.' },
    { type: 'muted', text: '> No active debug session.' },
  ]);
  const [input, setInput] = useState('');
  const [cmdHistory, setCmdHistory] = useState([]);
  const [cmdIdx, setCmdIdx] = useState(-1);
  const bottomRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [history]);

  const handleSubmit = () => {
    if (!input.trim()) return;
    const cmd = input.trim();
    setCmdHistory(prev => [cmd, ...prev]);
    setCmdIdx(-1);
    setHistory(prev => [
      ...prev,
      { type: 'input', text: cmd },
      { type: 'output', text: evalMock(cmd) },
    ]);
    setInput('');
  };

  const evalMock = (cmd) => {
    if (cmd === 'clear') { setHistory([]); return ''; }
    if (cmd.startsWith('typeof ')) return `"${typeof undefined}"`;
    if (cmd === 'help') return 'Available: clear, typeof, history, version';
    if (cmd === 'version') return '"Devante IDE v1.0.0"';
    if (cmd === 'history') return cmdHistory.slice(0, 10).join('\n');
    return `⚠ No active debug session. Start debugging to evaluate expressions.`;
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') { handleSubmit(); return; }
    if (e.key === 'ArrowUp') {
      const idx = Math.min(cmdIdx + 1, cmdHistory.length - 1);
      setCmdIdx(idx);
      setInput(cmdHistory[idx] || '');
    }
    if (e.key === 'ArrowDown') {
      const idx = Math.max(cmdIdx - 1, -1);
      setCmdIdx(idx);
      setInput(idx >= 0 ? cmdHistory[idx] : '');
    }
  };

  const colorFor = (type) => {
    if (type === 'error') return theme.error;
    if (type === 'info') return theme.info;
    if (type === 'input') return theme.accent;
    if (type === 'muted') return theme.textFaint;
    return theme.text;
  };

  return (
    <div
      style={{ height: '100%', display: 'flex', flexDirection: 'column', fontFamily: 'JetBrains Mono, monospace' }}
      onClick={() => inputRef.current?.focus()}
    >
      <div style={{ flex: 1, overflowY: 'auto', padding: '8px 12px' }}>
        {history.map((h, i) => h.text ? (
          <div key={i} style={{ fontSize: 11, lineHeight: 1.7, color: colorFor(h.type) }}>
            {h.type === 'input' && <span style={{ color: theme.accent, marginRight: 6 }}>›</span>}
            {h.text}
          </div>
        ) : null)}
        <div ref={bottomRef} />
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '6px 10px', borderTop: `1px solid ${theme.border}` }}>
        <ChevronRight size={12} style={{ color: theme.accent }} />
        <input
          ref={inputRef}
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Evaluate expression…"
          style={{
            flex: 1, background: 'transparent', border: 'none', outline: 'none',
            fontSize: 11, color: theme.text, fontFamily: 'inherit',
          }}
        />
      </div>
    </div>
  );
}

export default DebugConsole;
