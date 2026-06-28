import { useState, useEffect } from 'react';
import { SectionHeading, SettingRow, TextInput, Toggle } from './Primitives';

export function ModelsSection({ draft, patchRoot, theme }) {
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState(null);
  const [models, setModels] = useState([]);
  const [hfModels, setHfModels] = useState([]);
  const [hfLoading, setHfLoading] = useState(false);
  const [hfError, setHfError] = useState(null);

  const modelsConfig = draft.models ?? {
    enabled: false,
    apiUrl: 'http://localhost:3001/api/memory/models',
    activeModels: [],
  };

  const hfToken = draft.huggingface?.token;

  const updateModelsConfig = (updates) =>
    patchRoot('models', { ...modelsConfig, ...updates });

  const testConnection = async () => {
    setTesting(true);
    setTestResult(null);
    const startTime = Date.now();
    try {
      const res = await fetch(modelsConfig.apiUrl);
      const duration = Date.now() - startTime;
      if (res.ok) {
        const data = await res.json();
        setModels(data.models || []);
        setTestResult({ success: true, message: 'Connection successful', duration });
      } else {
        setTestResult({ success: false, message: 'Connection failed', duration });
      }
    } catch (err) {
      const duration = Date.now() - startTime;
      setTestResult({ success: false, message: err.message, duration });
    } finally {
      setTesting(false);
    }
  };

  const fetchHfModels = async () => {
    if (!hfToken) return;
    setHfLoading(true);
    setHfError(null);
    try {
      const res = await fetch('/api/huggingface/models', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: hfToken, filter: { limit: 50 } }),
      });
      if (!res.ok) throw new Error('Failed to fetch HF models');
      const data = await res.json();
      setHfModels(data.models || []);
      // Persist models to localStorage
      localStorage.setItem('models-section-list', JSON.stringify(data.models || []));
    } catch (err) {
      setHfError(err.message);
    } finally {
      setHfLoading(false);
    }
  };

  useEffect(() => {
    // Load models from localStorage on mount
    const savedModels = localStorage.getItem('models-section-list');
    if (savedModels) {
      try {
        const parsedModels = JSON.parse(savedModels);
        setHfModels(parsedModels);
      } catch (e) {
        console.error('Failed to load saved models section:', e);
      }
    }
    // Fetch fresh models if token exists
    if (hfToken) {
      fetchHfModels();
    }
  }, [hfToken]);

  const toggleHfModel = (modelId) => {
    const activeModels = modelsConfig.activeModels || [];
    const isActive = activeModels.includes(modelId);
    const updated = isActive
      ? activeModels.filter(id => id !== modelId)
      : [...activeModels, modelId];
    updateModelsConfig({ activeModels: updated });
  };

  return (
    <div>
      <SectionHeading
        title="Models"
        subtitle="Configure and manage AI models for your agent."
        theme={theme}
      />

      <SettingRow
        label="Enable Models"
        description="Enable model management and selection."
        theme={theme}
      >
        <Toggle
          checked={modelsConfig.enabled}
          onChange={v => updateModelsConfig({ enabled: v })}
          theme={theme}
        />
      </SettingRow>

      <SettingRow
        label="Models API URL"
        description="URL of the Models API endpoint."
        theme={theme}
      >
        <TextInput
          value={modelsConfig.apiUrl}
          onChange={v => updateModelsConfig({ apiUrl: v })}
          theme={theme}
        />
      </SettingRow>

      <div style={{ padding: '16px 0' }}>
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

      {models.length > 0 && (
        <div style={{ marginTop: 16 }}>
          <p className="text-xs font-medium mb-2" style={{ color: theme.textMuted }}>
            Available Models ({models.length})
          </p>
          <div className="space-y-1 max-h-60 overflow-y-auto">
            {models.map((model, i) => (
              <div
                key={i}
                className="px-3 py-2 rounded flex justify-between items-center"
                style={{ background: theme.inputBg, border: `1px solid ${theme.border}` }}
              >
                <div>
                  <p className="text-xs font-medium" style={{ color: theme.text }}>
                    {model.name || model.id}
                  </p>
                  <p className="text-xs" style={{ color: theme.textMuted }}>
                    {model.description || 'No description'}
                  </p>
                </div>
                <button
                  onClick={() => {
                    console.log('Remove model:', model);
                  }}
                  style={{
                    padding: '4px 8px', fontSize: 10,
                    background: '#ef4444', color: '#fff',
                    border: 'none', borderRadius: 4,
                    cursor: 'pointer',
                  }}
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Hugging Face Models */}
      <div style={{ marginTop: 24, paddingTop: 16, borderTop: `1px solid ${theme.border}` }}>
        <p className="text-xs font-medium mb-2" style={{ color: theme.text }}>
          Hugging Face Models
        </p>
        {hfError && (
          <div style={{
            padding: '8px', borderRadius: 4,
            background: 'rgba(239, 68, 68, 0.1)',
            color: '#ef4444', fontSize: 11, marginBottom: 8,
          }}>
            {hfError}
          </div>
        )}
        {hfLoading ? (
          <div style={{ fontSize: 11, color: theme.textMuted }}>Loading HF models...</div>
        ) : hfModels.length > 0 ? (
          <div className="space-y-1 max-h-60 overflow-y-auto">
            {hfModels.slice(0, 20).map((model, i) => {
              const isActive = (modelsConfig.activeModels || []).includes(model.id);
              return (
                <div
                  key={i}
                  className="px-3 py-2 rounded flex justify-between items-center"
                  style={{ 
                    background: isActive ? 'rgba(34, 197, 94, 0.1)' : theme.inputBg,
                    border: `1px solid ${isActive ? '#22c55e' : theme.border}`,
                  }}
                >
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p className="text-xs font-medium truncate" style={{ color: theme.text }}>
                      {model.id}
                    </p>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginTop: 2 }}>
                      <div style={{
                        width: 6, height: 6, borderRadius: '50%',
                        background: '#22c55e',
                      }} />
                      <p className="text-xs" style={{ color: theme.textMuted }}>
                        Online
                      </p>
                    </div>
                  </div>
                  <Toggle
                    checked={isActive}
                    onChange={() => toggleHfModel(model.id)}
                    theme={theme}
                  />
                </div>
              );
            })}
          </div>
        ) : (
          <div style={{ fontSize: 11, color: theme.textMuted }}>
            {hfToken ? 'No HF models available' : 'Configure Hugging Face token to see models'}
          </div>
        )}
      </div>
    </div>
  );
}
