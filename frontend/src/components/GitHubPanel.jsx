import React, { useState, useEffect } from 'react';
import { 
  User, 
  GitBranch, 
  Download, 
  Upload, 
  RefreshCw, 
  CheckCircle, 
  XCircle, 
  Loader2,
  Plus,
  FolderOpen,
  AlertCircle
} from 'lucide-react';

function GitHubPanel({ theme, settings, currentProject, isCommitting }) {
  const [account, setAccount] = useState(null);
  const [repos, setRepos] = useState([]);
  const [gitStatus, setGitStatus] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [showCloneModal, setShowCloneModal] = useState(false);
  const [selectedRepo, setSelectedRepo] = useState(null);
  const [clonePath, setClonePath] = useState('');

  const githubToken = settings?.github?.token;
  const githubUsername = settings?.github?.username;
  const githubEnabled = settings?.github?.enabled;
  const selectedRepoName = settings?.github?.selectedRepo;

  // Fetch GitHub account info
  useEffect(() => {
    if (githubToken) {
      fetchGitHubAccount();
      fetchRepos();
    }
  }, [githubToken]);

  // Fetch Git status for current project
  useEffect(() => {
    if (currentProject?.path) {
      fetchGitStatus();
    }
  }, [currentProject]);

  const fetchGitHubAccount = async () => {
    try {
      setLoading(true);
      const res = await fetch(`/api/github/user?token=${githubToken}`);
      if (!res.ok) throw new Error('Failed to fetch GitHub account');
      const data = await res.json();
      setAccount(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchRepos = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/github/repos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: githubToken, username: githubUsername }),
      });
      if (!res.ok) throw new Error('Failed to fetch repositories');
      const data = await res.json();
      setRepos(data.repos || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchGitStatus = async () => {
    try {
      if (!currentProject?.path) return;
      const res = await fetch(`/api/github/status?repoPath=${encodeURIComponent(currentProject.path)}`);
      if (!res.ok) return;
      const data = await res.json();
      setGitStatus(data);
    } catch (err) {
      console.error('Error fetching git status:', err);
    }
  };

  const handleClone = async (repo) => {
    try {
      setLoading(true);
      const res = await fetch('/api/github/clone', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token: githubToken,
          repo: repo.full_name,
          localPath: clonePath,
        }),
      });
      if (!res.ok) throw new Error('Failed to clone repository');
      const data = await res.json();
      alert(`Repository cloned successfully to: ${data.path}`);
      setShowCloneModal(false);
      // Refresh projects list
      window.location.reload();
    } catch (err) {
      alert(`Failed to clone: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleCommit = async () => {
    const message = prompt('Enter commit message:');
    if (!message) return;

    try {
      setLoading(true);
      const res = await fetch('/api/github/commit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          repoPath: currentProject?.path,
          message,
        }),
      });
      if (!res.ok) throw new Error('Failed to commit');
      alert('Changes committed successfully');
      fetchGitStatus();
    } catch (err) {
      alert(`Failed to commit: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handlePush = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/github/push', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          repoPath: currentProject?.path,
          branch: gitStatus?.branch,
        }),
      });
      if (!res.ok) throw new Error('Failed to push');
      alert('Changes pushed successfully');
      fetchGitStatus();
    } catch (err) {
      alert(`Failed to push: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handlePull = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/github/pull', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          repoPath: currentProject?.path,
          branch: gitStatus?.branch,
        }),
      });
      if (!res.ok) throw new Error('Failed to pull');
      alert('Changes pulled successfully');
      fetchGitStatus();
    } catch (err) {
      alert(`Failed to pull: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column', background: theme.appBg }}>
      {/* Header */}
      <div style={{
        padding: '12px 16px',
        borderBottom: `1px solid ${theme.border}`,
        background: theme.cardBg,
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
      }}>
        <h2 style={{ fontSize: 13, fontWeight: 600, color: theme.text, margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
          <GitBranch size={16} />
          GitHub
        </h2>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {/* GitHub enabled indicator */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: 4,
            padding: '4px 8px',
            borderRadius: 4,
            background: githubEnabled ? 'rgba(34, 197, 94, 0.1)' : 'rgba(239, 68, 68, 0.1)',
            border: `1px solid ${githubEnabled ? '#22c55e' : '#ef4444'}`,
          }}>
            <div style={{
              width: 6, height: 6, borderRadius: '50%',
              background: githubEnabled ? '#22c55e' : '#ef4444',
            }} />
            <span style={{ fontSize: 10, color: githubEnabled ? '#22c55e' : '#ef4444' }}>
              {githubEnabled ? 'Enabled' : 'Disabled'}
            </span>
          </div>
          {/* Committing indicator */}
          {isCommitting && (
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: 4,
              padding: '4px 8px',
              borderRadius: 4,
              background: 'rgba(59, 130, 246, 0.1)',
              border: '1px solid #3b82f6',
            }}>
              <Loader2 size={10} style={{ animation: 'spin 1s linear infinite' }} />
              <span style={{ fontSize: 10, color: '#3b82f6' }}>
                Committing...
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Account Section */}
      {account ? (
        <div style={{
          padding: '12px 16px',
          borderBottom: `1px solid ${theme.border}`,
          display: 'flex',
          alignItems: 'center',
          gap: 12,
        }}>
          <button
            onClick={() => window.open(`https://github.com/${account.username}`, '_blank')}
            style={{
              background: 'none',
              border: 'none',
              padding: 0,
              cursor: 'pointer',
              borderRadius: '50%',
              transition: 'opacity 0.2s',
            }}
            onMouseEnter={(e) => e.currentTarget.style.opacity = '0.8'}
            onMouseLeave={(e) => e.currentTarget.style.opacity = '1'}
            title="View GitHub Profile"
          >
            <img
              src={account.avatarUrl}
              alt={account.username}
              style={{
                width: 32, height: 32,
                borderRadius: '50%',
                objectFit: 'cover',
              }}
            />
          </button>
          <div style={{ flex: 1, minWidth: 0 }}>
            <p style={{ fontSize: 12, fontWeight: 600, color: theme.text, margin: 0 }}>
              {account.name || account.username}
            </p>
            <p style={{ fontSize: 10, color: theme.textMuted, margin: 0 }}>
              @{account.username} • {account.publicRepos} repos
            </p>
          </div>
          <div style={{
            padding: '4px 8px',
            borderRadius: 4,
            background: 'rgba(34, 197, 94, 0.1)',
            color: '#22c55e',
            fontSize: 9,
            fontWeight: 600,
          }}>
            Connected
          </div>
        </div>
      ) : (
        <div style={{
          padding: '12px 16px',
          borderBottom: `1px solid ${theme.border}`,
          textAlign: 'center',
        }}>
          <p style={{ fontSize: 11, color: theme.textMuted, margin: 0 }}>
            Configure GitHub in Settings to connect
          </p>
        </div>
      )}

      {/* Repositories Section */}
      {account && (
        <div style={{ flex: 1, overflow: 'auto', padding: '12px 16px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <h3 style={{ fontSize: 11, fontWeight: 600, color: theme.text, margin: 0 }}>
              Your Repositories ({repos.length})
            </h3>
            <button
              onClick={fetchRepos}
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

          {loading ? (
            <div style={{ textAlign: 'center', padding: 20, color: theme.textMuted }}>
              <Loader2 size={20} className="animate-spin" />
            </div>
          ) : repos.length === 0 ? (
            <div style={{ textAlign: 'center', padding: 20, color: theme.textMuted }}>
              <p style={{ fontSize: 11, margin: 0 }}>No repositories found</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              {repos.slice(0, 20).map((repo) => (
                <div
                  key={repo.id}
                  style={{
                    padding: 8,
                    borderRadius: 6,
                    background: theme.cardBg,
                    border: `1px solid ${theme.border}`,
                    cursor: 'pointer',
                  }}
                  onClick={() => {
                    setSelectedRepo(repo);
                    setShowCloneModal(true);
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <FolderOpen size={14} style={{ color: theme.textMuted }} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <p style={{ fontSize: 11, fontWeight: 600, color: theme.text, margin: 0 }}>
                        {repo.name}
                      </p>
                      <p style={{ fontSize: 9, color: theme.textMuted, margin: 0 }}>
                        {repo.description || 'No description'}
                      </p>
                    </div>
                    <Download size={12} style={{ color: theme.accent }} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Current Project Git Status */}
      {currentProject && gitStatus && (
        <div style={{
          padding: '12px 16px',
          borderTop: `1px solid ${theme.border}`,
          background: theme.cardBg,
        }}>
          <h3 style={{ fontSize: 11, fontWeight: 600, color: theme.text, margin: '0 0 8px' }}>
            Current Project
          </h3>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
            <GitBranch size={12} style={{ color: theme.textMuted }} />
            <span style={{ fontSize: 10, color: theme.text }}>
              {gitStatus.branch}
            </span>
            {gitStatus.ahead > 0 && (
              <span style={{
                padding: '2px 6px',
                borderRadius: 4,
                background: 'rgba(234, 179, 8, 0.1)',
                color: '#eab308',
                fontSize: 8,
              }}>
                +{gitStatus.ahead}
              </span>
            )}
            {gitStatus.behind > 0 && (
              <span style={{
                padding: '2px 6px',
                borderRadius: 4,
                background: 'rgba(239, 68, 68, 0.1)',
                color: '#ef4444',
                fontSize: 8,
              }}>
                -{gitStatus.behind}
              </span>
            )}
          </div>

          {gitStatus.hasUncommittedChanges && (
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              marginBottom: 8,
              padding: 6,
              borderRadius: 4,
              background: 'rgba(239, 68, 68, 0.1)',
            }}>
              <AlertCircle size={12} style={{ color: '#ef4444' }} />
              <span style={{ fontSize: 10, color: '#ef4444' }}>
                Uncommitted changes
              </span>
            </div>
          )}

          <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
            {gitStatus.hasUncommittedChanges && (
              <button
                onClick={handleCommit}
                disabled={loading}
                style={{
                  padding: '6px 10px',
                  fontSize: 9,
                  background: theme.accent,
                  color: '#fff',
                  border: 'none',
                  borderRadius: 4,
                  cursor: loading ? 'not-allowed' : 'pointer',
                }}
              >
                Commit
              </button>
            )}
            {gitStatus.behind > 0 && (
              <button
                onClick={handlePull}
                disabled={loading}
                style={{
                  padding: '6px 10px',
                  fontSize: 9,
                  background: 'transparent',
                  color: theme.text,
                  border: `1px solid ${theme.border}`,
                  borderRadius: 4,
                  cursor: loading ? 'not-allowed' : 'pointer',
                }}
              >
                Pull
              </button>
            )}
            {gitStatus.ahead > 0 && (
              <button
                onClick={handlePush}
                disabled={loading}
                style={{
                  padding: '6px 10px',
                  fontSize: 9,
                  background: 'transparent',
                  color: theme.text,
                  border: `1px solid ${theme.border}`,
                  borderRadius: 4,
                  cursor: loading ? 'not-allowed' : 'pointer',
                }}
              >
                Push
              </button>
            )}
            <button
              onClick={fetchGitStatus}
              disabled={loading}
              style={{
                padding: '6px 10px',
                fontSize: 9,
                background: 'transparent',
                color: theme.text,
                border: `1px solid ${theme.border}`,
                borderRadius: 4,
                cursor: loading ? 'not-allowed' : 'pointer',
              }}
            >
              Refresh
            </button>
          </div>
        </div>
      )}

      {/* Clone Modal */}
      {showCloneModal && selectedRepo && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(0, 0, 0, 0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
        }}>
          <div style={{
            background: theme.cardBg,
            borderRadius: 8,
            padding: 20,
            width: 400,
            border: `1px solid ${theme.border}`,
          }}>
            <h3 style={{ fontSize: 14, fontWeight: 600, color: theme.text, margin: '0 0 16px' }}>
              Clone Repository
            </h3>
            <p style={{ fontSize: 11, color: theme.textMuted, margin: '0 0 12px' }}>
              {selectedRepo.full_name}
            </p>
            <div style={{ marginBottom: 16 }}>
              <label style={{ fontSize: 11, color: theme.text, display: 'block', marginBottom: 4 }}>
                Local Path
              </label>
              <input
                type="text"
                value={clonePath}
                onChange={(e) => setClonePath(e.target.value)}
                placeholder={`C:/Users/${githubUsername}/projects/${selectedRepo.name}`}
                style={{
                  width: '100%',
                  padding: '8px',
                  fontSize: 11,
                  background: theme.inputBg,
                  border: `1px solid ${theme.border}`,
                  borderRadius: 4,
                  color: theme.text,
                  outline: 'none',
                }}
              />
            </div>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <button
                onClick={() => setShowCloneModal(false)}
                style={{
                  padding: '8px 16px',
                  fontSize: 11,
                  background: 'transparent',
                  color: theme.text,
                  border: `1px solid ${theme.border}`,
                  borderRadius: 4,
                  cursor: 'pointer',
                }}
              >
                Cancel
              </button>
              <button
                onClick={() => handleClone(selectedRepo)}
                disabled={loading}
                style={{
                  padding: '8px 16px',
                  fontSize: 11,
                  background: theme.accent,
                  color: '#fff',
                  border: 'none',
                  borderRadius: 4,
                  cursor: loading ? 'not-allowed' : 'pointer',
                }}
              >
                {loading ? <Loader2 size={12} className="animate-spin" /> : 'Clone'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default GitHubPanel;
