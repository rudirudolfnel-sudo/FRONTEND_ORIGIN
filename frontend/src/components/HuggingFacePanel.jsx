import React, { useState, useEffect } from 'react';
import { io } from 'socket.io-client';
import { 
  Database, 
  FileText, 
  Cpu, 
  Download, 
  Trash2, 
  CheckCircle, 
  XCircle, 
  Loader2,
  RefreshCw,
  Plus,
  Search
} from 'lucide-react';

function HuggingFacePanel({ theme, settings }) {
  const [activeTab, setActiveTab] = useState('models');
  const [models, setModels] = useState([]);
  const [datasets, setDatasets] = useState([]);
  const [activeResources, setActiveResources] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');

  const hfToken = settings?.huggingface?.token;

  useEffect(() => {
    if (hfToken) {
      fetchModels();
      fetchDatasets();
      fetchActiveResources();
    }
  }, [hfToken]);

  // Socket.io for real-time Memory Server updates
  useEffect(() => {
    const socket = io('http://localhost:3001');

    socket.on('memory:skill:updated', (data) => {
      console.log('HuggingFacePanel: Skill updated via socket:', data);
      // Refresh active resources when skills are updated
      fetchActiveResources();
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  const fetchModels = async () => {
    try {
      setLoading(true);
      setError(null);
      if (!hfToken) {
        setError('Hugging Face token not configured in settings');
        return;
      }
      const res = await fetch('/api/huggingface/models', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: hfToken, filter: { limit: 50 } }),
      });
      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error || 'Failed to fetch models');
      }
      const data = await res.json();
      setModels(data.models || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchDatasets = async () => {
    try {
      setLoading(true);
      setError(null);
      if (!hfToken) {
        setError('Hugging Face token not configured in settings');
        return;
      }
      const res = await fetch('/api/huggingface/datasets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: hfToken, filter: { limit: 50 } }),
      });
      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error || 'Failed to fetch datasets');
      }
      const data = await res.json();
      setDatasets(data.datasets || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchActiveResources = async () => {
    try {
      const res = await fetch('/api/huggingface/status');
      if (!res.ok) return;
      const data = await res.json();
      setActiveResources(data.resources || []);
    } catch (err) {
      console.error('Error fetching active resources:', err);
    }
  };

  const importResource = async (type, resourceId) => {
    try {
      setLoading(true);
      const res = await fetch('/api/huggingface/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token: hfToken,
          type,
          resourceId,
        }),
      });
      if (!res.ok) throw new Error('Failed to import resource');
      const data = await res.json();
      alert(`${type.charAt(0).toUpperCase() + type.slice(1)} imported successfully!`);
      fetchActiveResources();
    } catch (err) {
      alert(`Failed to import: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const removeResource = async (id) => {
    try {
      const res = await fetch(`/api/huggingface/resource/${id}`, {
        method: 'DELETE',
      });
      if (!res.ok) throw new Error('Failed to remove resource');
      alert('Resource removed successfully');
      fetchActiveResources();
    } catch (err) {
      alert(`Failed to remove: ${err.message}`);
    }
  };

  const filteredModels = models.filter(m => 
    m.id?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    m.modelId?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredDatasets = datasets.filter(d => 
    d.id?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    d.datasetId?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const isImported = (type, resourceId) => {
    return activeResources.some(r => r.type === type && r.resourceId === resourceId);
  };

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column', background: theme.appBg }}>
      {/* Header */}
      <div style={{
        padding: '12px 16px',
        borderBottom: `1px solid ${theme.border}`,
        background: theme.cardBg,
      }}>
        <h2 style={{ fontSize: 13, fontWeight: 600, color: theme.text, margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
          <Database size={16} />
          Hugging Face
        </h2>
      </div>

      {/* Tabs */}
      <div style={{
        display: 'flex',
        borderBottom: `1px solid ${theme.border}`,
        background: theme.cardBg,
      }}>
        {[
          { id: 'models', label: 'Models', icon: Cpu },
          { id: 'datasets', label: 'Datasets', icon: FileText },
          { id: 'active', label: 'Active', icon: CheckCircle },
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            style={{
              flex: 1,
              padding: '10px 16px',
              fontSize: 11,
              background: activeTab === tab.id ? theme.selected : 'transparent',
              color: activeTab === tab.id ? theme.text : theme.textMuted,
              border: 'none',
              borderBottom: activeTab === tab.id ? `2px solid ${theme.accent}` : 'none',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              fontWeight: activeTab === tab.id ? 600 : 400,
            }}
          >
            <tab.icon size={14} />
            {tab.label}
          </button>
        ))}
      </div>

      {/* Search Bar */}
      <div style={{
        padding: '12px 16px',
        borderBottom: `1px solid ${theme.border}`,
      }}>
        <div style={{ position: 'relative' }}>
          <Search size={14} style={{
            position: 'absolute', left: 10, top: '50%',
            transform: 'translateY(-50%)', color: theme.textMuted,
          }} />
          <input
            type="text"
            placeholder={`Search ${activeTab}...`}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              width: '100%',
              padding: '8px 12px 8px 32px',
              fontSize: 11,
              background: theme.inputBg,
              border: `1px solid ${theme.border}`,
              borderRadius: 6,
              color: theme.text,
              outline: 'none',
            }}
          />
        </div>
      </div>

      {/* Content */}
      <div style={{ flex: 1, overflow: 'auto', padding: '12px 16px' }}>
        {!hfToken ? (
          <div style={{ textAlign: 'center', padding: 40, color: theme.textMuted }}>
            <Database size={32} style={{ marginBottom: 12, opacity: 0.5 }} />
            <p style={{ fontSize: 12, margin: 0 }}>Configure Hugging Face in Settings to connect</p>
          </div>
        ) : loading ? (
          <div style={{ textAlign: 'center', padding: 40, color: theme.textMuted }}>
            <Loader2 size={24} className="animate-spin" />
            <p style={{ fontSize: 11, marginTop: 8 }}>Loading...</p>
          </div>
        ) : activeTab === 'models' ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            {filteredModels.length === 0 ? (
              <div style={{ textAlign: 'center', padding: 20, color: theme.textMuted }}>
                <p style={{ fontSize: 11, margin: 0 }}>No models found</p>
              </div>
            ) : (
              filteredModels.slice(0, 30).map((model, i) => (
                <div
                  key={i}
                  style={{
                    padding: 10,
                    borderRadius: 6,
                    background: theme.cardBg,
                    border: `1px solid ${theme.border}`,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Cpu size={14} style={{ color: theme.textMuted }} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <p style={{ fontSize: 11, fontWeight: 600, color: theme.text, margin: 0 }}>
                        {model.modelId || model.id}
                      </p>
                      <p style={{ fontSize: 9, color: theme.textMuted, margin: 0 }}>
                        {model.pipeline_tag || 'No pipeline'}
                      </p>
                    </div>
                    {isImported('model', model.modelId || model.id) ? (
                      <CheckCircle size={16} style={{ color: '#22c55e' }} />
                    ) : (
                      <button
                        onClick={() => importResource('model', model.modelId || model.id)}
                        style={{
                          padding: '4px 8px',
                          fontSize: 9,
                          background: theme.accent,
                          color: '#fff',
                          border: 'none',
                          borderRadius: 4,
                          cursor: 'pointer',
                        }}
                      >
                        Import
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        ) : activeTab === 'datasets' ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            {filteredDatasets.length === 0 ? (
              <div style={{ textAlign: 'center', padding: 20, color: theme.textMuted }}>
                <p style={{ fontSize: 11, margin: 0 }}>No datasets found</p>
              </div>
            ) : (
              filteredDatasets.slice(0, 30).map((dataset, i) => (
                <div
                  key={i}
                  style={{
                    padding: 10,
                    borderRadius: 6,
                    background: theme.cardBg,
                    border: `1px solid ${theme.border}`,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <FileText size={14} style={{ color: theme.textMuted }} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <p style={{ fontSize: 11, fontWeight: 600, color: theme.text, margin: 0 }}>
                        {dataset.datasetId || dataset.id}
                      </p>
                      <p style={{ fontSize: 9, color: theme.textMuted, margin: 0 }}>
                        {dataset.tags?.[0] || 'No tags'}
                      </p>
                    </div>
                    {isImported('dataset', dataset.datasetId || dataset.id) ? (
                      <CheckCircle size={16} style={{ color: '#22c55e' }} />
                    ) : (
                      <button
                        onClick={() => importResource('dataset', dataset.datasetId || dataset.id)}
                        style={{
                          padding: '4px 8px',
                          fontSize: 9,
                          background: theme.accent,
                          color: '#fff',
                          border: 'none',
                          borderRadius: 4,
                          cursor: 'pointer',
                        }}
                      >
                        Import
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            {activeResources.length === 0 ? (
              <div style={{ textAlign: 'center', padding: 20, color: theme.textMuted }}>
                <p style={{ fontSize: 11, margin: 0 }}>No active resources</p>
                <p style={{ fontSize: 10, marginTop: 4 }}>Import models or datasets to use them</p>
              </div>
            ) : (
              activeResources.map((resource, i) => (
                <div
                  key={i}
                  style={{
                    padding: 10,
                    borderRadius: 6,
                    background: theme.cardBg,
                    border: `1px solid ${theme.border}`,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    {resource.type === 'model' ? (
                      <Cpu size={14} style={{ color: theme.accent }} />
                    ) : (
                      <FileText size={14} style={{ color: theme.accent }} />
                    )}
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <p style={{ fontSize: 11, fontWeight: 600, color: theme.text, margin: 0 }}>
                        {resource.name}
                      </p>
                      <p style={{ fontSize: 9, color: theme.textMuted, margin: 0 }}>
                        {resource.type}
                      </p>
                    </div>
                    <button
                      onClick={() => removeResource(resource.id)}
                      style={{
                        padding: '4px 8px',
                        fontSize: 9,
                        background: 'transparent',
                        color: '#ef4444',
                        border: `1px solid ${theme.border}`,
                        borderRadius: 4,
                        cursor: 'pointer',
                      }}
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* Footer */}
      <div style={{
        padding: '8px 16px',
        borderTop: `1px solid ${theme.border}`,
        background: theme.cardBg,
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
      }}>
        <span style={{ fontSize: 10, color: theme.textMuted }}>
          {activeResources.length} active resources
        </span>
        <button
          onClick={() => {
            fetchModels();
            fetchDatasets();
            fetchActiveResources();
          }}
          disabled={loading}
          style={{
            padding: '4px 8px',
            fontSize: 9,
            background: 'transparent',
            color: theme.text,
            border: `1px solid ${theme.border}`,
            borderRadius: 4,
            cursor: loading ? 'not-allowed' : 'pointer',
          }}
        >
          <RefreshCw size={12} />
        </button>
      </div>
    </div>
  );
}

export default HuggingFacePanel;
