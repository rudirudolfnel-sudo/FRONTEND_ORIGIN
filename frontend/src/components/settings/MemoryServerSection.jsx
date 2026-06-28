import { useState, useEffect } from 'react';
import { SectionHeading, SettingRow, TextInput, Toggle } from './Primitives';

export function MemoryServerSection({ draft, patch, theme }) {
  const [status, setStatus] = useState('unknown'); // online, offline, unknown
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState(null);

  const checkStatus = async () => {
    try {
      const res = await fetch('http://localhost:3001/api/memory/sessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ workspacePath: 'test', userId: 'test' }),
      });
      setStatus(res.ok ? 'online' : 'offline');
    } catch {
      setStatus('offline');
    }
  };

  const testConnection = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      const start = Date.now();
      const res = await fetch('http://localhost:3001/api/memory/sessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ workspacePath: 'test', userId: 'test' }),
      });
      const duration = Date.now() - start;
      if (res.ok) {
        setTestResult({ success: true, duration, message: 'Connection successful' });
      } else {
        setTestResult({ success: false, duration, message: `Server responded with ${res.status}` });
      }
    } catch (err) {
      setTestResult({ success: false, duration: 0, message: err.message });
    } finally {
      setTesting(false);
    }
  };

  useEffect(() => {
    checkStatus();
    const interval = setInterval(checkStatus, 30000); // Check every 30 seconds
    return () => clearInterval(interval);
  }, []);

  return (
    <div>
      <SectionHeading
        title="Memory Server"
        subtitle="Manage the Memory Server for skills, embeddings, and RAG."
        theme={theme}
      />

      {/* Status Indicator */}
      <div style={{
        padding: 16, borderRadius: 8,
        background: theme.cardBg,
        border: `1px solid ${theme.border}`,
        marginBottom: 16,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
          <div style={{
            width: 12, height: 12, borderRadius: '50%',
            background: status === 'online' ? '#22c55e' : status === 'offline' ? '#ef4444' : '#6b7280',
          }} />
          <span style={{ fontSize: 13, fontWeight: 600, color: theme.text }}>
            Status: {status === 'online' ? 'Online' : status === 'offline' ? 'Offline' : 'Unknown'}
          </span>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            onClick={testConnection}
            disabled={testing}
            style={{
              padding: '8px 16px', fontSize: 11,
              background: theme.accent, color: '#fff',
              border: 'none', borderRadius: 6,
              cursor: testing ? 'not-allowed' : 'pointer',
              opacity: testing ? 0.5 : 1,
            }}
          >
            {testing ? 'Testing...' : 'Test Connection'}
          </button>
          <button
            onClick={checkStatus}
            style={{
              padding: '8px 16px', fontSize: 11,
              background: 'transparent', color: theme.text,
              border: `1px solid ${theme.border}`, borderRadius: 6,
              cursor: 'pointer',
            }}
          >
            Refresh Status
          </button>
          <button
            onClick={async () => {
              try {
                await fetch('/api/restart', { method: 'POST' });
                alert('Restart signal sent. Please wait a moment for the server to restart.');
                setTimeout(checkStatus, 3000);
              } catch {
                alert('Failed to send restart signal. Please restart the server manually.');
              }
            }}
            style={{
              padding: '8px 16px', fontSize: 11,
              background: '#f59e0b', color: '#000',
              border: 'none', borderRadius: 6,
              cursor: 'pointer',
            }}
          >
            Restart Server
          </button>
        </div>
        {testResult && (
          <div style={{
            marginTop: 12, padding: 8, borderRadius: 4,
            background: testResult.success ? 'rgba(34, 197, 94, 0.1)' : 'rgba(239, 68, 68, 0.1)',
            color: testResult.success ? '#22c55e' : '#ef4444',
            fontSize: 11,
          }}>
            {testResult.message} {testResult.duration > 0 && `(${testResult.duration}ms)`}
          </div>
        )}
      </div>

      <SettingRow
        label="Memory Server URL"
        description="URL of the Memory Server instance."
        theme={theme}
      >
        <TextInput
          value={draft.memoryServer?.url || 'http://localhost:3001/api/memory'}
          onChange={v => patch('memoryServer', 'url', v)}
          theme={theme}
        />
      </SettingRow>

      <SettingRow
        label="Auto-connect"
        description="Automatically connect to Memory Server on startup."
        theme={theme}
      >
        <Toggle
          checked={draft.memoryServer?.autoConnect || false}
          onChange={v => patch('memoryServer', 'autoConnect', v)}
          theme={theme}
        />
      </SettingRow>

      <SettingRow
        label="Enable Skills"
        description="Enable skills and knowledge management."
        theme={theme}
      >
        <Toggle
          checked={draft.memoryServer?.enableSkills || false}
          onChange={v => patch('memoryServer', 'enableSkills', v)}
          theme={theme}
        />
      </SettingRow>

      <SettingRow
        label="Enable RAG"
        description="Enable Retrieval-Augmented Generation for project files."
        theme={theme}
      >
        <Toggle
          checked={draft.memoryServer?.enableRAG || false}
          onChange={v => patch('memoryServer', 'enableRAG', v)}
          theme={theme}
        />
      </SettingRow>
    </div>
  );
}
