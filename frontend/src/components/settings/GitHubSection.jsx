import { useState, useEffect } from 'react';
import { Clock, Play } from 'lucide-react';
import { SectionHeading, SettingRow, TextInput, Toggle, NumberInput } from './Primitives';

export function GitHubSection({ draft, patchRoot, theme }) {
  const [fetchingRepos, setFetchingRepos] = useState(false);
  const [fetchingUser, setFetchingUser] = useState(false);
  const [error, setError] = useState(null);
  const [userInfo, setUserInfo] = useState(null);
  const [repos, setRepos] = useState([]);

  const github = draft.github ?? { 
    token: '', 
    enabled: false,
    username: '',
    selectedRepo: '',
    autoCommit: false,
    autoCommitInterval: 2, // minutes
  };

  const setGitHub = (updates) =>
    patchRoot('github', { ...github, ...updates });

  const handleFetchUserInfo = async () => {
    if (!github.token) {
      setError('Please enter your GitHub token first.');
      return;
    }
    setFetchingUser(true);
    setError(null);
    try {
      const res = await fetch('/api/github/whoami', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: github.token }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to fetch user info');
      }
      const data = await res.json();
      setUserInfo(data);
      setGitHub({ enabled: true, username: data.login });
    } catch (err) {
      setError(err.message);
    } finally {
      setFetchingUser(false);
    }
  };

  const handleFetchRepos = async () => {
    if (!github.token) {
      setError('Please enter your GitHub token first.');
      return;
    }
    setFetchingRepos(true);
    setError(null);
    try {
      const res = await fetch('/api/github/repos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          token: github.token,
          username: github.username || undefined,
        }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to fetch repositories');
      }
      const data = await res.json();
      setRepos(data.repos || []);
      setGitHub({ repos: data.repos || [] });
      // Persist repos to localStorage
      localStorage.setItem('github-repos', JSON.stringify(data.repos || []));
    } catch (err) {
      setError(err.message);
    } finally {
      setFetchingRepos(false);
    }
  };

  // Load repos from localStorage on mount
  useEffect(() => {
    const savedRepos = localStorage.getItem('github-repos');
    if (savedRepos && (!github.repos || github.repos.length === 0)) {
      try {
        const parsedRepos = JSON.parse(savedRepos);
        setRepos(parsedRepos);
        setGitHub({ repos: parsedRepos });
      } catch (e) {
        console.error('Failed to load saved GitHub repos:', e);
      }
    }
  }, []);

  return (
    <div>
      <SectionHeading
        title="GitHub"
        subtitle="Connect to and ingest GitHub repositories as skills for AI agents."
        theme={theme}
      />

      <SettingRow
        label="GitHub Token"
        description="Your GitHub personal access token (classic or fine-grained). Get it from https://github.com/settings/tokens"
        theme={theme}
      >
        <TextInput
          value={github.token}
          onChange={v => setGitHub({ token: v })}
          placeholder="ghp_..."
          type="password"
          theme={theme}
        />
      </SettingRow>

      <SettingRow
        label="Username (optional)"
        description="GitHub username to fetch public repositories from."
        theme={theme}
      >
        <TextInput
          value={github.username}
          onChange={v => setGitHub({ username: v })}
          placeholder="username"
          theme={theme}
        />
      </SettingRow>

      <SettingRow
        label="Enable Integration"
        description="Enable GitHub integration in the IDE."
        theme={theme}
      >
        <Toggle
          checked={github.enabled}
          onChange={v => setGitHub({ enabled: v })}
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
          disabled={fetchingUser || !github.token}
          className="flex items-center gap-2 px-4 py-2 rounded text-xs font-semibold transition-opacity disabled:opacity-50"
          style={{ background: '#3b82f6', color: '#fff' }}
        >
          {fetchingUser ? <Clock size={14} className="animate-spin" /> : <Play size={14} />}
          {fetchingUser ? 'Connecting...' : 'Connect Account'}
        </button>
        <button
          onClick={handleFetchRepos}
          disabled={fetchingRepos || !github.token}
          className="flex items-center gap-2 px-4 py-2 rounded text-xs font-semibold transition-opacity disabled:opacity-50"
          style={{ background: '#22c55e', color: '#000' }}
        >
          {fetchingRepos ? <Clock size={14} className="animate-spin" /> : <Play size={14} />}
          {fetchingRepos ? 'Fetching...' : 'Fetch Repositories'}
        </button>
      </div>

      {userInfo && (
        <div className="mt-4 px-4 py-3 rounded" style={{ background: theme.cardBg, border: `1px solid ${theme.border}` }}>
          <p className="text-sm font-medium" style={{ color: theme.text }}>
            Connected as: {userInfo.login}
          </p>
          <p className="text-xs mt-1" style={{ color: theme.textMuted }}>
            {userInfo.name || ''}
          </p>
          <p className="text-xs mt-1" style={{ color: theme.textMuted }}>
            Public repos: {userInfo.public_repos}
          </p>
        </div>
      )}

      {repos.length > 0 && (
        <div className="mt-4">
          <p className="text-xs font-medium mb-2" style={{ color: theme.textMuted }}>
            Select Active Repository
          </p>
          <div className="space-y-1 max-h-60 overflow-y-auto pr-1">
            {repos.slice(0, 15).map((repo, i) => {
              const isSelected = github.selectedRepo === repo.full_name;
              return (
                <div
                  key={i}
                  className="px-2.5 py-2 rounded text-xs cursor-pointer"
                  onClick={() => setGitHub({ selectedRepo: repo.full_name })}
                  style={{ 
                    background: isSelected ? 'rgba(34, 197, 94, 0.1)' : theme.inputBg,
                    border: `1px solid ${isSelected ? '#22c55e' : theme.border}`,
                    color: theme.text
                  }}
                >
                  <div className="flex justify-between items-center">
                    <div className="font-medium">{repo.full_name}</div>
                    {isSelected && (
                      <div style={{
                        width: 8, height: 8, borderRadius: '50%',
                        background: '#22c55e',
                      }} />
                    )}
                  </div>
                  <div className="text-xs mt-0.5" style={{ color: theme.textMuted }}>
                    {repo.description || 'No description'}
                  </div>
                  <div className="flex gap-2 mt-1 text-xs" style={{ color: theme.textMuted }}>
                    <span>★ {repo.stargazers_count}</span>
                    <span>⑂ {repo.forks_count}</span>
                    <span>{repo.language || 'Unknown'}</span>
                  </div>
                </div>
              );
            })}
            {repos.length > 15 && (
              <p className="text-xs px-2.5" style={{ color: theme.textMuted }}>
                ...and {repos.length - 15} more
              </p>
            )}
          </div>
        </div>
      )}

      {/* Auto-commit settings */}
      <div style={{ marginTop: 24, paddingTop: 16, borderTop: `1px solid ${theme.border}` }}>
        <SettingRow
          label="Auto-commit"
          description="Automatically commit changes to the selected repository"
          theme={theme}
        >
          <Toggle
            checked={github.autoCommit}
            onChange={v => setGitHub({ autoCommit: v })}
            theme={theme}
          />
        </SettingRow>

        <SettingRow
          label="Auto-commit interval (minutes)"
          description="How often to auto-commit changes"
          theme={theme}
        >
          <NumberInput
            value={github.autoCommitInterval}
            min={1}
            max={60}
            step={1}
            onChange={v => setGitHub({ autoCommitInterval: v })}
            theme={theme}
          />
        </SettingRow>
      </div>
    </div>
  );
}
