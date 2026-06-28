import { useState, useEffect } from 'react';
import { Clock, Play } from 'lucide-react';
import { SectionHeading, SettingRow, TextInput, Toggle } from './Primitives';

export function HuggingFaceSection({ draft, patchRoot, theme }) {
  const [fetchingModels, setFetchingModels] = useState(false);
  const [fetchingDatasets, setFetchingDatasets] = useState(false);
  const [fetchingBuckets, setFetchingBuckets] = useState(false);
  const [fetchingUser, setFetchingUser] = useState(false);
  const [error, setError] = useState(null);
  const [userInfo, setUserInfo] = useState(null);
  const [models, setModels] = useState([]);
  const [datasets, setDatasets] = useState([]);
  const [buckets, setBuckets] = useState([]);

  const hf = draft.huggingface ?? { 
    token: '', 
    enabled: false,
    models: [],
    selectedModel: ''
  };

  const setHF = (updates) =>
    patchRoot('huggingface', { ...hf, ...updates });

  const handleFetchUserInfo = async () => {
    if (!hf.token) {
      setError('Please enter your Hugging Face token first.');
      return;
    }
    setFetchingUser(true);
    setError(null);
    try {
      const res = await fetch('/api/huggingface/whoami', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: hf.token }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to fetch user info');
      }
      const data = await res.json();
      setUserInfo(data);
      setHF({ enabled: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setFetchingUser(false);
    }
  };

  const handleFetchModels = async () => {
    if (!hf.token) {
      setError('Please enter your Hugging Face token first.');
      return;
    }
    setFetchingModels(true);
    setError(null);
    try {
      const res = await fetch('/api/huggingface/models', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          token: hf.token,
          filter: { task: 'text-generation', limit: 50 }
        }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to fetch models');
      }
      const data = await res.json();
      setModels(data.models || []);
      setHF({ models: data.models || [] });
      // Persist models to localStorage
      localStorage.setItem('hf-models', JSON.stringify(data.models || []));
    } catch (err) {
      setError(err.message);
    } finally {
      setFetchingModels(false);
    }
  };

  // Load models from localStorage on mount
  useEffect(() => {
    const savedModels = localStorage.getItem('hf-models');
    if (savedModels && (!hf.models || hf.models.length === 0)) {
      try {
        const parsedModels = JSON.parse(savedModels);
        setModels(parsedModels);
        setHF({ models: parsedModels });
      } catch (e) {
        console.error('Failed to load saved HF models:', e);
      }
    }
  }, []);

  const handleFetchDatasets = async () => {
    if (!hf.token) {
      setError('Please enter your Hugging Face token first.');
      return;
    }
    setFetchingDatasets(true);
    setError(null);
    try {
      const res = await fetch('/api/huggingface/datasets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          token: hf.token,
          filter: { limit: 50 }
        }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to fetch datasets');
      }
      const data = await res.json();
      setDatasets(data.datasets || []);
      setHF({ datasets: data.datasets || [] });
      // Persist datasets to localStorage
      localStorage.setItem('hf-datasets', JSON.stringify(data.datasets || []));
    } catch (err) {
      setError(err.message);
    } finally {
      setFetchingDatasets(false);
    }
  };

  // Load datasets from localStorage on mount
  useEffect(() => {
    const savedDatasets = localStorage.getItem('hf-datasets');
    if (savedDatasets && (!hf.datasets || hf.datasets.length === 0)) {
      try {
        const parsedDatasets = JSON.parse(savedDatas);
        setDatasets(parsedDatas);
        setHF({ datasets: parsedDatasets });
      } catch (e) {
        console.error('Failed to load saved HF datasets:', e);
      }
    }
  }, []);

  const handleFetchBuckets = async () => {
    if (!hf.token) {
      setError('Please enter your Hugging Face token first.');
      return;
    }
    setFetchingBuckets(true);
    setError(null);
    try {
      const res = await fetch('/api/huggingface/buckets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          token: hf.token,
          action: 'list'
        }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to fetch buckets');
      }
      const data = await res.json();
      setBuckets(data.buckets || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setFetchingBuckets(false);
    }
  };

  return (
    <div>
      <SectionHeading
        title="Hugging Face"
        subtitle="Connect to Hugging Face Hub to access models, datasets, and storage buckets."
        theme={theme}
      />

      <SettingRow
        label="HF Token"
        description="Your Hugging Face access token (hf_...). Get it from https://huggingface.co/settings/tokens"
        theme={theme}
      >
        <TextInput
          value={hf.token}
          onChange={v => setHF({ token: v })}
          placeholder="hf_..."
          type="password"
          theme={theme}
        />
      </SettingRow>

      <SettingRow
        label="Enable Integration"
        description="Enable Hugging Face integration in the IDE."
        theme={theme}
      >
        <Toggle
          checked={hf.enabled}
          onChange={v => setHF({ enabled: v })}
          theme={theme}
        />
      </SettingRow>

      {error && (
        <div className="px-4 py-2 mb-3 rounded text-xs" style={{ background: '#fee2e2', color: '#dc2626' }}>
          {error}
        </div>
      )}

      <div className="pt-4 pb-3 flex gap-2">
        <button
          onClick={handleFetchUserInfo}
          disabled={fetchingUser || !hf.token}
          className="flex items-center gap-2 px-4 py-2 rounded text-xs font-semibold transition-opacity disabled:opacity-50"
          style={{ background: '#3b82f6', color: '#fff' }}
        >
          {fetchingUser ? <Clock size={14} className="animate-spin" /> : <Play size={14} />}
          {fetchingUser ? 'Connecting...' : 'Connect Account'}
        </button>
        <button
          onClick={handleFetchModels}
          disabled={fetchingModels || !hf.token}
          className="flex items-center gap-2 px-4 py-2 rounded text-xs font-semibold transition-opacity disabled:opacity-50"
          style={{ background: '#22c55e', color: '#000' }}
        >
          {fetchingModels ? <Clock size={14} className="animate-spin" /> : <Play size={14} />}
          {fetchingModels ? 'Fetching...' : 'Fetch Models'}
        </button>
        <button
          onClick={handleFetchDatasets}
          disabled={fetchingDatasets || !hf.token}
          className="flex items-center gap-2 px-4 py-2 rounded text-xs font-semibold transition-opacity disabled:opacity-50"
          style={{ background: '#f59e0b', color: '#000' }}
        >
          {fetchingDatasets ? <Clock size={14} className="animate-spin" /> : <Play size={14} />}
          {fetchingDatasets ? 'Fetching...' : 'Fetch Datasets'}
        </button>
        <button
          onClick={handleFetchBuckets}
          disabled={fetchingBuckets || !hf.token}
          className="flex items-center gap-2 px-4 py-2 rounded text-xs font-semibold transition-opacity disabled:opacity-50"
          style={{ background: '#8b5cf6', color: '#fff' }}
        >
          {fetchingBuckets ? <Clock size={14} className="animate-spin" /> : <Play size={14} />}
          {fetchingBuckets ? 'Fetching...' : 'Fetch Buckets'}
        </button>
      </div>

      {userInfo && (
        <div className="mt-4 px-4 py-3 rounded" style={{ background: theme.cardBg, border: `1px solid ${theme.border}` }}>
          <p className="text-sm font-medium" style={{ color: theme.text }}>
            Connected as: {userInfo.name || userInfo.username}
          </p>
          <p className="text-xs mt-1" style={{ color: theme.textMuted }}>
            {userInfo.email || ''}
          </p>
        </div>
      )}

      {models.length > 0 && (
        <div className="mt-4">
          <p className="text-xs font-medium mb-2" style={{ color: theme.textMuted }}>
            Available Models ({models.length})
          </p>
          <div className="space-y-1 max-h-60 overflow-y-auto pr-1">
            {models.map((m, i) => (
              <div
                key={i}
                className="px-2.5 py-1.5 rounded text-xs font-mono flex justify-between items-center"
                style={{ background: theme.inputBg, color: theme.text }}
              >
                <span>{m.modelId || m.id}</span>
                <span style={{ fontSize: 9, color: theme.textMuted }}>
                  {m.pipeline_tag || 'text-generation'}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {datasets.length > 0 && (
        <div className="mt-4">
          <p className="text-xs font-medium mb-2" style={{ color: theme.textMuted }}>
            Available Datasets ({datasets.length})
          </p>
          <div className="space-y-1 max-h-60 overflow-y-auto pr-1">
            {datasets.map((d, i) => (
              <div
                key={i}
                className="px-2.5 py-1.5 rounded text-xs font-mono"
                style={{ background: theme.inputBg, color: theme.text }}
              >
                {d.id || d.datasetId}
              </div>
            ))}
          </div>
        </div>
      )}

      {buckets.length > 0 && (
        <div className="mt-4">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <p className="text-xs font-medium" style={{ color: theme.textMuted }}>
              Storage Buckets ({buckets.length})
            </p>
            <span style={{ fontSize: 9, padding: '2px 6px', borderRadius: 4, background: '#22c55e', color: '#000' }}>
              Connected
            </span>
          </div>
          <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
            {buckets.map((b, i) => (
              <div
                key={i}
                className="px-3 py-2 rounded"
                style={{ background: theme.inputBg, border: `1px solid ${theme.border}` }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div>
                    <p className="text-xs font-medium" style={{ color: theme.text }}>
                      {b.name || b.id || b.bucketId || `Bucket ${i + 1}`}
                    </p>
                    <p className="text-xs mt-1" style={{ color: theme.textMuted }}>
                      {b.description || 'Hugging Face Storage Bucket'}
                    </p>
                  </div>
                  <button
                    onClick={() => {
                      console.log('View bucket:', b);
                    }}
                    style={{
                      padding: '4px 800', fontSize: 10,
                      background: theme.accent, color: '#fff',
                      border: 'none', borderRadius: 4,
                      cursor: 'pointer',
                    }}
                  >
                    View Contents
                  </button>
                </div>
              </div>
            ))}
          </div>
          {buckets.length === 0 && !fetchingBuckets && (
            <div className="px-3 py-4 rounded text-center" style={{ background: theme.inputBg }}>
              <p className="text-xs" style={{ color: theme.textMuted }}>
                No buckets available. HF Storage Buckets may be in beta or require additional permissions.
              </p>
            </div>
          )}
        </div>
      )}

      {fetchingBuckets && (
        <div className="mt-4 px-3 py-4 rounded text-center" style={{ background: theme.inputBg }}>
          <p className="text-xs" style={{ color: theme.textMuted }}>
            Fetching buckets...
          </p>
        </div>
      )}

      {/* Resources Summary */}
      {(models.length > 0 || datasets.length > 0 || buckets.length > 0) && (
        <div className="mt-6 px-4 py-3 rounded" style={{ background: theme.cardBg, border: `1px solid ${theme.border}` }}>
          <p className="text-sm font-medium mb-2" style={{ color: theme.text }}>
            Pulled Resources Summary
          </p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
            <div style={{ textAlign: 'center', padding: 8, borderRadius: 4, background: theme.inputBg }}>
              <p className="text-lg font-bold" style={{ color: theme.accent }}>{models.length}</p>
              <p className="text-xs" style={{ color: theme.textMuted }}>Models</p>
            </div>
            <div style={{ textAlign: 'center', padding: 8, borderRadius: 4, background: theme.inputBg }}>
              <p className="text-lg font-bold" style={{ color: '#f59e0b' }}>{datasets.length}</p>
              <p className="text-xs" style={{ color: theme.textMuted }}>Datasets</p>
            </div>
            <div style={{ textAlign: 'center', padding: 8, borderRadius: 4, background: theme.inputBg }}>
              <p className="text-lg font-bold" style={{ color: '#8b5cf6' }}>{buckets.length}</p>
              <p className="text-xs" style={{ color: theme.textMuted }}>Buckets</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
