import { useState, useEffect } from 'react';
import { CheckCircle, XCircle, Clock, Play } from 'lucide-react';
import { SectionHeading, SettingRow, TextInput } from './Primitives';

export function NvidiaSection({ draft, patchRoot, theme }) {
  const [fetching, setFetching] = useState(false);
  const [fetchError, setFetchError] = useState(null);
  const [testing, setTesting] = useState(false);
  const [status, setStatus] = useState('idle'); // idle, connected, error, offline
  const [lastCheckTime, setLastCheckTime] = useState(null);

  const nvidia = draft.nvidia ?? { apiKey: '', baseUrl: 'https://integrate.api.nvidia.com/v1', models: [], selectedModel: '' };

  const setNvidia = (updates) =>
    patchRoot('nvidia', { ...nvidia, ...updates });

  const handleFetchModels = async () => {
    setFetching(true);
    setFetchError(null);
    try {
      const res = await fetch('/api/nvidia/models', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          apiKey: nvidia.apiKey,
          baseUrl: nvidia.baseUrl,
        }),
      });
      if (!res.ok) {
        const msg = await res.text().catch(() => `HTTP ${res.status}`);
        throw new Error(msg || `HTTP ${res.status}`);
      }
      const data = await res.json();
      const modelIds = data.models ?? [];
      setNvidia({ 
        models: modelIds,
        selectedModel: modelIds.length > 0 ? modelIds[0] : ''
      });
      setStatus('connected');
      setLastCheckTime(new Date().toISOString());
      // Persist models to localStorage
      localStorage.setItem('nvidia-models', JSON.stringify(modelIds));
      localStorage.setItem('nvidia-status', 'connected');
      localStorage.setItem('nvidia-last-check', new Date().toISOString());
    } catch (err) {
      setFetchError(err.message);
      setStatus('error');
      localStorage.setItem('nvidia-status', 'error');
    } finally {
      setFetching(false);
    }
  };

  // Periodic health check to maintain connection status
  useEffect(() => {
    if (!nvidia.apiKey) return;

    const healthCheck = async () => {
      try {
        const res = await fetch('/api/nvidia/test', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            apiKey: nvidia.apiKey,
            baseUrl: nvidia.baseUrl,
          }),
        });
        const data = await res.json();
        if (data.success) {
          setStatus('connected');
          setLastCheckTime(new Date().toISOString());
          localStorage.setItem('nvidia-status', 'connected');
          localStorage.setItem('nvidia-last-check', new Date().toISOString());
        } else {
          setStatus('error');
          localStorage.setItem('nvidia-status', 'error');
        }
      } catch (err) {
        setStatus('offline');
        localStorage.setItem('nvidia-status', 'offline');
      }
    };

    // Load saved status on mount
    const savedStatus = localStorage.getItem('nvidia-status');
    const savedLastCheck = localStorage.getItem('nvidia-last-check');
    if (savedStatus) setStatus(savedStatus);
    if (savedLastCheck) setLastCheckTime(savedLastCheck);

    // Initial health check
    healthCheck();

    // Set up periodic health check every 5 minutes
    const interval = setInterval(healthCheck, 5 * 60 * 1000);

    return () => clearInterval(interval);
  }, [nvidia.apiKey, nvidia.baseUrl]);

  // Load models from localStorage on mount
  useEffect(() => {
    const savedModels = localStorage.getItem('nvidia-models');
    if (savedModels && (!nvidia.models || nvidia.models.length === 0)) {
      try {
        const parsedModels = JSON.parse(savedModels);
        setNvidia({ 
          models: parsedModels,
          selectedModel: parsedModels.length > 0 ? parsedModels[0] : ''
        });
      } catch (e) {
        console.error('Failed to load saved models:', e);
      }
    }
  }, []);

  const handleTestConnection = async () => {
    if (!nvidia.apiKey) {
      setFetchError('Please enter your Nvidia API key first.');
      return;
    }
    setTesting(true);
    setStatus('idle');
    try {
      const res = await fetch('/api/nvidia/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          apiKey: nvidia.apiKey,
          baseUrl: nvidia.baseUrl,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setStatus('connected');
      } else {
        setStatus(res.status === 500 ? 'offline' : 'error');
        setFetchError(data.error || 'Connection failed');
      }
    } catch (err) {
      setStatus('offline');
      setFetchError(err.message);
    } finally {
      setTesting(false);
    }
  };

  const getStatusIcon = () => {
    switch (status) {
      case 'connected':
        return <CheckCircle size={16} style={{ color: '#22c55e' }} />;
      case 'error':
        return <XCircle size={16} style={{ color: '#ef4444' }} />;
      case 'offline':
        return <XCircle size={16} style={{ color: '#ef4444' }} />;
      default:
        return <Clock size={16} style={{ color: '#eab308' }} />;
    }
  };

  const getStatusColor = () => {
    switch (status) {
      case 'connected': return '#22c55e';
      case 'error': return '#ef4444';
      case 'offline': return '#ef4444';
      default: return '#eab308';
    }
  };

  return (
    <div>
      <SectionHeading
        title="Nvidia NIM"
        subtitle="Enter your Nvidia API key to connect your account and use Nvidia inference models in Devante IDE."
        theme={theme}
      />

      <SettingRow
        label="Nvidia API Key"
        description="Your Nvidia personal API key (starts with nvapi-)."
        theme={theme}
      >
        <TextInput
          value={nvidia.apiKey}
          onChange={v => setNvidia({ apiKey: v })}
          placeholder="nvapi-..."
          type="password"
          theme={theme}
        />
      </SettingRow>

      <SettingRow
        label="Endpoint Base URL"
        description="Nvidia NIM inference base endpoint URL."
        theme={theme}
      >
        <TextInput
          value={nvidia.baseUrl}
          onChange={v => setNvidia({ baseUrl: v })}
          placeholder="https://integrate.api.nvidia.com/v1"
          theme={theme}
          wide
        />
      </SettingRow>

      {/* Model selection dropdown - permanently visible */}
      <div className="py-3 border-b" style={{ borderColor: theme.border }}>
        <p className="text-sm font-medium" style={{ color: theme.text }}>Available Models</p>
        <p className="text-xs mt-0.5 mb-2" style={{ color: theme.textMuted }}>
          Models stay visible after fetching. Click "Fetch All Models" to load or refresh.
        </p>
        {nvidia.models && nvidia.models.length > 0 ? (
          <select
            value={nvidia.selectedModel || ''}
            onChange={e => setNvidia({ selectedModel: e.target.value })}
            className="w-full rounded px-3 py-2 text-xs border focus:outline-none settings-input"
            style={{
              background: theme.inputBg,
              color: theme.text,
              borderColor: theme.border,
            }}
          >
            {nvidia.models.map((model) => (
              <option key={model} value={model}>
                {model}
              </option>
            ))}
          </select>
        ) : (
          <div
            className="w-full rounded px-3 py-2 text-xs border"
            style={{
              background: theme.inputBg,
              color: theme.textMuted,
              borderColor: theme.border,
            }}
          >
            No models loaded. Click "Fetch All Models" button.
          </div>
        )}
      </div>

      {/* Action buttons */}
      <div className="pt-4 pb-3 flex gap-2">
        <button
          onClick={handleFetchModels}
          disabled={fetching || !nvidia.apiKey}
          className="flex items-center gap-2 px-4 py-2 rounded text-xs font-semibold transition-opacity disabled:opacity-50"
          style={{ background: '#22c55e', color: '#000' }}
        >
          {fetching ? (
            <>
              <svg className="animate-spin w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none">
                <circle
                  className="opacity-25"
                  cx="12" cy="12" r="10"
                  stroke="currentColor" strokeWidth="4"
                />
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                />
              </svg>
              Fetching…
            </>
          ) : (
            '⚡ Fetch All Models'
          )}
        </button>
        <button
          onClick={handleTestConnection}
          disabled={testing || !nvidia.apiKey}
          className="flex items-center gap-2 px-4 py-2 rounded text-xs font-semibold transition-opacity disabled:opacity-50"
          style={{ background: '#3b82f6', color: '#fff' }}
        >
          {testing ? (
            <>
              <svg className="animate-spin w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none">
                <circle
                  className="opacity-25"
                  cx="12" cy="12" r="10"
                  stroke="currentColor" strokeWidth="4"
                />
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                />
              </svg>
              Testing…
            </>
          ) : (
            <>
              <Play size={14} />
              Test Connection
            </>
          )}
        </button>
      </div>

      {/* Connection status indicator */}
      <div className="pb-3 flex items-center gap-2">
        <div
          className="w-3 h-3 rounded-full"
          style={{ background: getStatusColor() }}
        />
        <span className="text-xs" style={{ color: theme.textMuted }}>
          {status === 'connected' ? 'Connected' :
           status === 'error' ? 'Connection Error' :
           status === 'offline' ? 'Offline' : 'Not Tested'}
          {lastCheckTime && (
            <span style={{ marginLeft: 8, opacity: 0.7 }}>
              (Last check: {new Date(lastCheckTime).toLocaleTimeString()})
            </span>
          )}
        </span>
      </div>

      {fetchError && (
        <p
          className="pb-3 text-xs px-3 py-2 rounded"
          style={{ background: theme.errorBg, color: theme.error }}
        >
          Error: {fetchError}
        </p>
      )}

      {/* Loaded models list */}
      {nvidia.models && nvidia.models.length > 0 && (
        <div className="pt-1">
          <p className="text-xs font-medium mb-2" style={{ color: theme.textMuted }}>
            Loaded Models ({nvidia.models.length})
          </p>
          <div className="space-y-1 max-h-52 overflow-y-auto pr-1">
            {nvidia.models.map((m, i) => (
              <div
                key={i}
                className="px-2.5 py-1.5 rounded text-xs font-mono"
                style={{ background: theme.hover, color: theme.text }}
              >
                {m}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
