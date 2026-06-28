import { useState, useEffect } from 'react';
import { SectionHeading, SettingRow, TextInput, Toggle } from './Primitives';

export function DatasetsSection({ draft, patchRoot, theme }) {
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState(null);
  const [datasets, setDatasets] = useState([]);
  const [hfDatasets, setHfDatasets] = useState([]);
  const [hfLoading, setHfLoading] = useState(false);
  const [hfError, setHfError] = useState(null);

  const datasetsConfig = draft.datasets ?? {
    enabled: false,
    apiUrl: 'http://localhost:3001/api/memory/datasets',
    activeDatasets: [],
  };

  const hfToken = draft.huggingface?.token;

  const updateDatasetsConfig = (updates) =>
    patchRoot('datasets', { ...datasetsConfig, ...updates });

  const testConnection = async () => {
    setTesting(true);
    setTestResult(null);
    const startTime = Date.now();
    try {
      const res = await fetch(datasetsConfig.apiUrl);
      const duration = Date.now() - startTime;
      if (res.ok) {
        const data = await res.json();
        setDatasets(data.datasets || []);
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

  const fetchHfDatasets = async () => {
    if (!hfToken) return;
    setHfLoading(true);
    setHfError(null);
    try {
      const res = await fetch('/api/huggingface/datasets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: hfToken, filter: { limit: 50 } }),
      });
      if (!res.ok) throw new Error('Failed to fetch HF datasets');
      const data = await res.json();
      setHfDatasets(data.datasets || []);
    } catch (err) {
      setHfError(err.message);
    } finally {
      setHfLoading(false);
    }
  };

  useEffect(() => {
    if (hfToken) {
      fetchHfDatasets();
    }
  }, [hfToken]);

  const toggleHfDataset = (datasetId) => {
    const activeDatasets = datasetsConfig.activeDatasets || [];
    const isActive = activeDatasets.includes(datasetId);
    const updated = isActive
      ? activeDatasets.filter(id => id !== datasetId)
      : [...activeDatasets, datasetId];
    updateDatasetsConfig({ activeDatasets: updated });
  };

  return (
    <div>
      <SectionHeading
        title="Datasets"
        subtitle="Configure and manage datasets for your agent."
        theme={theme}
      />

      <SettingRow
        label="Enable Datasets"
        description="Enable dataset management and selection."
        theme={theme}
      >
        <Toggle
          checked={datasetsConfig.enabled}
          onChange={v => updateDatasetsConfig({ enabled: v })}
          theme={theme}
        />
      </SettingRow>

      <SettingRow
        label="Datasets API URL"
        description="URL of the Datasets API endpoint."
        theme={theme}
      >
        <TextInput
          value={datasetsConfig.apiUrl}
          onChange={v => updateDatasetsConfig({ apiUrl: v })}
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

      {datasets.length > 0 && (
        <div style={{ marginTop: 16 }}>
          <p className="text-xs font-medium mb-2" style={{ color: theme.textMuted }}>
            Available Datasets ({datasets.length})
          </p>
          <div className="space-y-1 max-h-60 overflow-y-auto">
            {datasets.map((dataset, i) => (
              <div
                key={i}
                className="px-3 py-2 rounded flex justify-between items-center"
                style={{ background: theme.inputBg, border: `1px solid ${theme.border}` }}
              >
                <div>
                  <p className="text-xs font-medium" style={{ color: theme.text }}>
                    {dataset.name || dataset.id}
                  </p>
                  <p className="text-xs" style={{ color: theme.textMuted }}>
                    {dataset.description || 'No description'}
                  </p>
                </div>
                <button
                  onClick={() => {
                    console.log('Remove dataset:', dataset);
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

      {/* Hugging Face Datasets */}
      <div style={{ marginTop: 24, paddingTop: 16, borderTop: `1px solid ${theme.border}` }}>
        <p className="text-xs font-medium mb-2" style={{ color: theme.text }}>
          Hugging Face Datasets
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
          <div style={{ fontSize: 11, color: theme.textMuted }}>Loading HF datasets...</div>
        ) : hfDatasets.length > 0 ? (
          <div className="space-y-1 max-h-60 overflow-y-auto">
            {hfDatasets.slice(0, 20).map((dataset, i) => {
              const isActive = (datasetsConfig.activeDatasets || []).includes(dataset.id);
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
                      {dataset.id}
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
                    onChange={() => toggleHfDataset(dataset.id)}
                    theme={theme}
                  />
                </div>
              );
            })}
          </div>
        ) : (
          <div style={{ fontSize: 11, color: theme.textMuted }}>
            {hfToken ? 'No HF datasets available' : 'Configure Hugging Face token to see datasets'}
          </div>
        )}
      </div>
    </div>
  );
}
