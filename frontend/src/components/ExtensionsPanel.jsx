import React, { useState, useEffect } from 'react';
import { Search, Download, Star, ExternalLink, Loader2, RefreshCw } from 'lucide-react';

function ExtensionsPanel({ theme }) {
  const [extensions, setExtensions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSource, setSelectedSource] = useState('all'); // all, marketplace, openvsx
  const [error, setError] = useState(null);
  const [installing, setInstalling] = useState(null);

  const fetchExtensions = async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        search: searchQuery,
        source: selectedSource,
        limit: '50',
      });
      const res = await fetch(`/api/extensions?${params}`);
      if (!res.ok) throw new Error('Failed to fetch extensions');
      const data = await res.json();
      setExtensions(data.extensions || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchExtensions();
  }, [selectedSource]);

  const handleSearch = (e) => {
    setSearchQuery(e.target.value);
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchExtensions();
  };

  const handleInstall = async (ext) => {
    setInstalling(ext.id);
    try {
      // Download and install extension to client project
      const res = await fetch('/api/extensions/install', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          id: ext.id,
          vsixUrl: ext.vsixUrl,
          source: ext.source,
        }),
      });
      if (!res.ok) throw new Error('Failed to install extension');
      const data = await res.json();
      alert(`Extension "${ext.displayName}" installed successfully!`);
    } catch (err) {
      alert(`Failed to install extension: ${err.message}`);
    } finally {
      setInstalling(null);
    }
  };

  const filteredExtensions = extensions.filter(ext =>
    (ext.name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
    (ext.displayName || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
    (ext.description || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
    (ext.publisher || '').toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <div style={{
        padding: '12px 16px',
        borderBottom: `1px solid ${theme.border}`,
        background: theme.cardBg,
      }}>
        <h2 style={{ fontSize: 13, fontWeight: 600, color: theme.text, margin: 0 }}>
          Extensions Marketplace
        </h2>
        <p style={{ fontSize: 11, color: theme.textMuted, marginTop: 4 }}>
          Browse and install extensions from Visual Studio Marketplace and Open VSX
        </p>
      </div>

      {/* Search and Filter Bar */}
      <div style={{
        padding: '12px 16px',
        borderBottom: `1px solid ${theme.border}`,
        background: theme.appBg,
      }}>
        <form onSubmit={handleSearchSubmit} style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
          <div style={{ flex: 1, position: 'relative' }}>
            <Search size={14} style={{
              position: 'absolute', left: 10, top: '50%',
              transform: 'translateY(-50%)', color: theme.textMuted,
            }} />
            <input
              type="text"
              placeholder="Search extensions..."
              value={searchQuery}
              onChange={handleSearch}
              style={{
                width: '100%',
                padding: '8px 12px 8px 32px',
                fontSize: 12,
                background: theme.inputBg,
                border: `1px solid ${theme.border}`,
                borderRadius: 6,
                color: theme.text,
                outline: 'none',
              }}
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            style={{
              padding: '8px 12px',
              fontSize: 11,
              background: theme.accent,
              color: '#fff',
              border: 'none',
              borderRadius: 6,
              cursor: loading ? 'not-allowed' : 'pointer',
              opacity: loading ? 0.5 : 1,
            }}
          >
            {loading ? <Loader2 size={14} className="animate-spin" /> : 'Search'}
          </button>
          <button
            type="button"
            onClick={fetchExtensions}
            disabled={loading}
            style={{
              padding: '8px 12px',
              fontSize: 11,
              background: 'transparent',
              color: theme.text,
              border: `1px solid ${theme.border}`,
              borderRadius: 6,
              cursor: loading ? 'not-allowed' : 'pointer',
            }}
          >
            <RefreshCw size={14} />
          </button>
        </form>

        {/* Source Filter */}
        <div style={{ display: 'flex', gap: 8 }}>
          {[
            { value: 'all', label: 'All Sources' },
            { value: 'marketplace', label: 'Marketplace' },
            { value: 'openvsx', label: 'Open VSX' },
          ].map(source => (
            <button
              key={source.value}
              onClick={() => setSelectedSource(source.value)}
              style={{
                padding: '4px 10px',
                fontSize: 10,
                background: selectedSource === source.value ? theme.accent : 'transparent',
                color: selectedSource === source.value ? '#fff' : theme.textMuted,
                border: selectedSource === source.value ? 'none' : `1px solid ${theme.border}`,
                borderRadius: 4,
                cursor: 'pointer',
              }}
            >
              {source.label}
            </button>
          ))}
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div style={{
          padding: '12px 16px',
          background: 'rgba(239, 68, 68, 0.1)',
          color: '#ef4444',
          fontSize: 11,
        }}>
          {error}
        </div>
      )}

      {/* Extensions List */}
      <div style={{ flex: 1, overflow: 'auto', padding: '12px 16px' }}>
        {loading ? (
          <div style={{
            display: 'flex', flexDirection: 'column',
            alignItems: 'center', justifyContent: 'center',
            height: '100%', color: theme.textMuted,
          }}>
            <Loader2 size={24} className="animate-spin" />
            <p style={{ fontSize: 11, marginTop: 8 }}>Loading extensions...</p>
          </div>
        ) : filteredExtensions.length === 0 ? (
          <div style={{
            textAlign: 'center', padding: 40,
            color: theme.textMuted,
          }}>
            <Search size={32} style={{ marginBottom: 12, opacity: 0.5 }} />
            <p style={{ fontSize: 12, margin: 0 }}>No extensions found</p>
            <p style={{ fontSize: 11, marginTop: 4 }}>
              Try adjusting your search or filters
            </p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            {filteredExtensions.map((ext, i) => (
              <div
                key={i}
                style={{
                  padding: 8,
                  borderRadius: 6,
                  background: theme.cardBg,
                  border: `1px solid ${theme.border}`,
                  cursor: 'pointer',
                  transition: 'all 0.2s',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = theme.accent;
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = theme.border;
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  {/* Icon */}
                  {ext.icon ? (
                    <button
                      onClick={() => ext.homepage && window.open(ext.homepage, '_blank')}
                      style={{
                        background: 'none',
                        border: 'none',
                        padding: 0,
                        cursor: ext.homepage ? 'pointer' : 'default',
                        borderRadius: 3,
                        transition: 'opacity 0.2s',
                      }}
                      onMouseEnter={(e) => ext.homepage && (e.currentTarget.style.opacity = '0.8')}
                      onMouseLeave={(e) => ext.homepage && (e.currentTarget.style.opacity = '1')}
                      title={ext.homepage ? 'Visit Extension Homepage' : ext.displayName}
                    >
                      <img
                        src={ext.icon}
                        alt={ext.displayName}
                        style={{
                          width: 24, height: 24,
                          borderRadius: 3,
                          objectFit: 'cover',
                          flexShrink: 0,
                        }}
                      />
                    </button>
                  ) : (
                    <div style={{
                      width: 24, height: 24,
                      borderRadius: 3,
                      background: theme.inputBg,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: theme.textMuted,
                      fontSize: 12,
                      flexShrink: 0,
                    }}>
                      🧩
                    </div>
                  )}

                  {/* Content */}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <h3 style={{
                        fontSize: 11, fontWeight: 600,
                        color: theme.text, margin: 0,
                        whiteSpace: 'nowrap', overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}>
                        {ext.displayName}
                      </h3>
                      <span style={{
                        fontSize: 8, padding: '1px 4px',
                        borderRadius: 3,
                        background: ext.source === 'marketplace' ? '#0078d4' : '#8b5cf6',
                        color: '#fff',
                        flexShrink: 0,
                      }}>
                        {ext.source === 'marketplace' ? 'MP' : 'OV'}
                      </span>
                    </div>
                    <p style={{
                      fontSize: 9, color: theme.textMuted,
                      margin: 0,
                      whiteSpace: 'nowrap', overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}>
                      {ext.publisherDisplayName || ext.publisher} • v{ext.version}
                    </p>
                  </div>

                  {/* Stats */}
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexShrink: 0 }}>
                    {ext.downloads > 0 && (
                      <span style={{ fontSize: 9, color: theme.textMuted }}>
                        <Download size={10} style={{ display: 'inline', marginRight: 2 }} />
                        {(ext.downloads / 1000000).toFixed(1)}M
                      </span>
                    )}
                    {ext.rating > 0 && (
                      <span style={{ fontSize: 9, color: theme.textMuted }}>
                        <Star size={10} style={{ display: 'inline', marginRight: 2, fill: '#f59e0b' }} />
                        {ext.rating.toFixed(1)}
                      </span>
                    )}
                  </div>

                  {/* Action Buttons */}
                  <div style={{ display: 'flex', gap: 4, flexShrink: 0 }}>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        window.open(
                          ext.source === 'marketplace'
                            ? `https://marketplace.visualstudio.com/items?itemName=${ext.id}`
                            : `https://open-vsx.org/extension/${ext.publisher}/${ext.name}`,
                          '_blank'
                        );
                      }}
                      style={{
                        padding: '4px 8px',
                        fontSize: 9,
                        background: 'transparent',
                        color: theme.text,
                        border: `1px solid ${theme.border}`,
                        borderRadius: 3,
                        cursor: 'pointer',
                      }}
                    >
                      View
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleInstall(ext);
                      }}
                      disabled={installing === ext.id}
                      style={{
                        padding: '4px 8px',
                        fontSize: 9,
                        background: theme.accent,
                        color: '#fff',
                        border: 'none',
                        borderRadius: 3,
                        cursor: installing === ext.id ? 'not-allowed' : 'pointer',
                        opacity: installing === ext.id ? 0.5 : 1,
                      }}
                    >
                      {installing === ext.id ? <Loader2 size={10} className="animate-spin" /> : 'Install'}
                    </button>
                  </div>
                </div>
              </div>
            ))}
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
          {filteredExtensions.length} extensions
        </span>
        <span style={{ fontSize: 10, color: theme.textMuted }}>
          Powered by VS Marketplace & Open VSX
        </span>
      </div>
    </div>
  );
}

export default ExtensionsPanel;
