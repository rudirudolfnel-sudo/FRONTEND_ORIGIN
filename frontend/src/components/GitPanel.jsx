import React, { useState, useEffect, useCallback } from "react";
import {
  GitBranch,
  GitCommit,
  Plus,
  Minus,
  RefreshCw,
  Check,
  AlertCircle,
} from "lucide-react";
import { debounce } from "../utils/debounce";

function GitPanel({ theme, workspacePath }) {
  const [gitStatus, setGitStatus] = useState(null);
  const [branch, setBranch] = useState(null);
  const [commitMsg, setCommitMsg] = useState("");
  const [loading, setLoading] = useState(false);
  const [committing, setCommitting] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  const fetchStatus = useCallback(async () => {
    if (!workspacePath) return;
    try {
      setLoading(true);
      setError(null);
      const res = await fetch("/api/git/status");
      if (!res.ok) {
        const d = await res.json();
        setError(d.error || "Git error");
        setGitStatus(null);
        return;
      }
      const d = await res.json();
      setGitStatus(d.status);
      setBranch(d.branch);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [workspacePath]);

  const debouncedFetchStatus = useCallback(debounce(fetchStatus, 1000), [fetchStatus]);

  useEffect(() => {
    fetchStatus();
    const interval = setInterval(debouncedFetchStatus, 10000);
    return () => {
      clearInterval(interval);
      debouncedFetchStatus.cancel();
    };
  }, [fetchStatus, debouncedFetchStatus]);

  const handleStage = async (file) => {
    try {
      await fetch("/api/git/stage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ files: [file] }),
      });
      fetchStatus();
    } catch {}
  };

  const handleUnstage = async (file) => {
    try {
      await fetch("/api/git/unstage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ files: [file] }),
      });
      fetchStatus();
    } catch {}
  };

  const handleStageAll = async () => {
    try {
      await fetch("/api/git/stage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      fetchStatus();
    } catch {}
  };

  const handleCommit = async () => {
    if (!commitMsg.trim()) return;
    setCommitting(true);
    setError(null);
    try {
      const res = await fetch("/api/git/commit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: commitMsg.trim() }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || "Commit failed");
      setCommitMsg("");
      setSuccess("Committed successfully");
      setTimeout(() => setSuccess(null), 3000);
      fetchStatus();
    } catch (err) {
      setError(err.message);
    } finally {
      setCommitting(false);
    }
  };

  // ---------------------------------------------------------------------------
  // Empty workspace state
  // ---------------------------------------------------------------------------

  if (!workspacePath) {
    return (
      <div
        className="flex flex-col items-center justify-center h-full p-6 text-center"
        style={{ color: theme.textFaint }}
      >
        <GitBranch
          size={36}
          className="mb-3 opacity-30"
          style={{ color: theme.textFaint }}
        />
        <p className="text-sm">Open a workspace to view git status</p>
      </div>
    );
  }

  // ---------------------------------------------------------------------------
  // Error state (no status at all)
  // ---------------------------------------------------------------------------

  if (error && !gitStatus) {
    return (
      <div
        className="flex flex-col items-center justify-center h-full p-6 text-center"
        style={{ color: theme.textMuted }}
      >
        <AlertCircle
          size={36}
          className="mb-3 opacity-70"
          style={{ color: theme.warning }}
        />
        <p className="text-sm">{error}</p>
        <button
          onClick={fetchStatus}
          className="mt-3 text-xs transition-opacity hover:opacity-70"
          style={{ color: theme.accent }}
        >
          Retry
        </button>
      </div>
    );
  }

  const staged = gitStatus ? [...(gitStatus.staged || [])] : [];
  const modified = gitStatus
    ? [...(gitStatus.modified || []), ...(gitStatus.not_added || [])]
    : [];
  const allChanges = staged.length + modified.length;

  return (
    <div className="flex flex-col h-full text-sm" style={{ color: theme.text }}>
      {/* Header */}
      <div
        className="flex items-center justify-between px-3 py-2.5 shrink-0"
        style={{ borderBottom: `1px solid ${theme.border}` }}
      >
        <div className="flex items-center gap-2">
          <GitBranch size={14} style={{ color: theme.success }} />
          <span className="font-semibold" style={{ color: theme.text }}>
            {branch || "—"}
          </span>
          {allChanges > 0 && (
            <span
              className="text-xs px-1.5 py-0.5 rounded-full font-bold"
              style={{
                background: theme.accentDim,
                color: theme.accent,
              }}
            >
              {allChanges}
            </span>
          )}
        </div>
        <button
          onClick={fetchStatus}
          disabled={loading}
          className="p-1 rounded transition-colors hover:opacity-70"
          title="Refresh"
          style={{ color: theme.textMuted }}
        >
          <RefreshCw size={13} className={loading ? "animate-spin" : ""} />
        </button>
      </div>

      <div className="flex-1 overflow-auto">
        {/* Commit box */}
        <div
          className="p-3"
          style={{ borderBottom: `1px solid ${theme.border}` }}
        >
          <textarea
            value={commitMsg}
            onChange={(e) => setCommitMsg(e.target.value)}
            placeholder="Commit message…"
            rows={2}
            className="w-full rounded-lg px-2.5 py-1.5 text-xs resize-none focus:outline-none transition-colors mb-2"
            style={{
              background: theme.inputBg,
              border: `1px solid ${theme.border}`,
              color: theme.text,
            }}
            onFocus={(e) => (e.target.style.borderColor = theme.borderFocus)}
            onBlur={(e) => (e.target.style.borderColor = theme.border)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && e.ctrlKey) handleCommit();
            }}
          />
          <div className="flex gap-2">
            <button
              onClick={handleStageAll}
              disabled={modified.length === 0}
              title="Stage all changes"
              className="flex items-center gap-1 px-2.5 py-1 rounded text-xs transition-all disabled:opacity-40 hover:opacity-80"
              style={{
                background: theme.cardBg,
                color: theme.textMuted,
                border: `1px solid ${theme.border}`,
              }}
            >
              <Plus size={11} /> Stage All
            </button>
            <button
              onClick={handleCommit}
              disabled={committing || !commitMsg.trim() || staged.length === 0}
              className="flex-1 flex items-center justify-center gap-1 px-2.5 py-1 rounded text-xs font-semibold transition-all"
              style={
                committing || !commitMsg.trim() || staged.length === 0
                  ? {
                      background: theme.border,
                      color: theme.textFaint,
                      cursor: "not-allowed",
                    }
                  : {
                      background: theme.accent,
                      color: "#fff",
                      boxShadow: theme.glow,
                    }
              }
            >
              {committing ? (
                <span
                  className="w-3 h-3 border-2 border-t-transparent rounded-full animate-spin"
                  style={{
                    borderColor: `#fff transparent transparent transparent`,
                  }}
                />
              ) : (
                <>
                  <GitCommit size={11} /> Commit
                </>
              )}
            </button>
          </div>

          {error && (
            <p className="text-xs mt-1.5" style={{ color: theme.error }}>
              {error}
            </p>
          )}
          {success && (
            <p
              className="text-xs mt-1.5 flex items-center gap-1"
              style={{ color: theme.success }}
            >
              <Check size={11} /> {success}
            </p>
          )}
        </div>

        {/* Staged files */}
        {staged.length > 0 && (
          <div>
            <p
              className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-widest"
              style={{ background: theme.cardBg, color: theme.textMuted }}
            >
              Staged ({staged.length})
            </p>
            {staged.map((f) => (
              <div
                key={f}
                className="flex items-center justify-between px-3 py-1.5 group transition-colors"
                style={{ cursor: "default" }}
                onMouseEnter={(e) =>
                  (e.currentTarget.style.background = theme.hover)
                }
                onMouseLeave={(e) =>
                  (e.currentTarget.style.background = "transparent")
                }
              >
                <span
                  className="text-xs truncate font-mono"
                  style={{ color: theme.gitAdded }}
                >
                  {f}
                </span>
                <button
                  onClick={() => handleUnstage(f)}
                  title="Unstage"
                  className="opacity-0 group-hover:opacity-100 p-0.5 rounded transition-all"
                  style={{ color: theme.textMuted }}
                >
                  <Minus size={11} />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Modified / unstaged files */}
        {modified.length > 0 && (
          <div>
            <p
              className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-widest"
              style={{ background: theme.cardBg, color: theme.textMuted }}
            >
              Changes ({modified.length})
            </p>
            {modified.map((f) => (
              <div
                key={f}
                className="flex items-center justify-between px-3 py-1.5 group transition-colors"
                style={{ cursor: "default" }}
                onMouseEnter={(e) =>
                  (e.currentTarget.style.background = theme.hover)
                }
                onMouseLeave={(e) =>
                  (e.currentTarget.style.background = "transparent")
                }
              >
                <span
                  className="text-xs truncate font-mono"
                  style={{ color: theme.gitModified }}
                >
                  {f}
                </span>
                <button
                  onClick={() => handleStage(f)}
                  title="Stage this file"
                  className="opacity-0 group-hover:opacity-100 p-0.5 rounded transition-all"
                  style={{ color: theme.textMuted }}
                >
                  <Plus size={11} />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Clean state */}
        {gitStatus && allChanges === 0 && (
          <div
            className="flex flex-col items-center justify-center py-12"
            style={{ color: theme.textFaint }}
          >
            <Check
              size={22}
              className="mb-2"
              style={{ color: theme.success }}
            />
            <p className="text-xs">No changes to commit</p>
          </div>
        )}
      </div>
    </div>
  );
}

export default GitPanel;
