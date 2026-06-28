import React, { useState, useEffect } from "react";
import {
  ChevronRight,
  ChevronDown,
  File,
  Folder,
  FolderOpen,
  RefreshCw,
  FilePlus,
  FolderPlus,
  Pencil,
  Trash2,
  GitBranch,
  GitCommit,
  AlertCircle,
} from "lucide-react";

function FileExplorer({
  theme,
  files,
  onFileSelect,
  onRefresh,
  selectedFile,
  onCreateFile,
  onDeleteFile,
  onRenameFile,
  onOpenWorkspace,
  workspacePath,
  onFetchDirectory,
  gitStatus,
}) {
  const [expandedFolders, setExpandedFolders] = useState({});
  const [contextMenu, setContextMenu] = useState(null); // { x, y, item }
  const [renamingPath, setRenamingPath] = useState(null);
  const [renameValue, setRenameValue] = useState("");
  const [creatingIn, setCreatingIn] = useState(null); // { parentPath, type }
  const [newItemName, setNewItemName] = useState("");
  const [hoveredPath, setHoveredPath] = useState(null);
  const [hoveredCtxBtn, setHoveredCtxBtn] = useState(null);
  const [hoveredHeaderBtn, setHoveredHeaderBtn] = useState(null);
  const [loadedDirectories, setLoadedDirectories] = useState({});
  const [loadingDirectories, setLoadingDirectories] = useState({});
  const [lazyThreshold] = useState(50); // Enable lazy loading for dirs with >50 items

  // Close context menu on any outside click
  useEffect(() => {
    const close = () => setContextMenu(null);
    window.addEventListener("click", close);
    return () => window.removeEventListener("click", close);
  }, []);

  const toggleFolder = async (path) => {
    const isCurrentlyExpanded = expandedFolders[path];
    
    if (!isCurrentlyExpanded) {
      // Expanding - check if we need to lazy load
      const item = findItemByPath(files, path);
      if (item && item.type === 'directory') {
        const childCount = item.children?.length || 0;
        
        // If directory has many children and hasn't been loaded yet, fetch it
        if (childCount > lazyThreshold && !loadedDirectories[path] && onFetchDirectory) {
          setLoadingDirectories(prev => ({ ...prev, [path]: true }));
          try {
            await onFetchDirectory(path);
            setLoadedDirectories(prev => ({ ...prev, [path]: true }));
          } catch (error) {
            console.error('Failed to load directory:', error);
          } finally {
            setLoadingDirectories(prev => ({ ...prev, [path]: false }));
          }
        }
      }
    }
    
    setExpandedFolders((prev) => ({ ...prev, [path]: !prev[path] }));
  };

  const findItemByPath = (items, path) => {
    for (const item of items) {
      if (item.path === path) return item;
      if (item.children) {
        const found = findItemByPath(item.children, path);
        if (found) return found;
      }
    }
    return null;
  };

  const getGitStatus = (path) => {
    if (!gitStatus) return null;
    return gitStatus[path] || null;
  };

  const getGitStatusIcon = (status) => {
    if (!status) return null;
    
    switch (status) {
      case 'modified':
        return <GitCommit size={12} style={{ color: '#f59e0b' }} className="shrink-0" />;
      case 'added':
        return <GitBranch size={12} style={{ color: '#10b981' }} className="shrink-0" />;
      case 'deleted':
        return <AlertCircle size={12} style={{ color: '#ef4444' }} className="shrink-0" />;
      case 'renamed':
        return <GitBranch size={12} style={{ color: '#8b5cf6' }} className="shrink-0" />;
      case 'untracked':
        return <AlertCircle size={12} style={{ color: '#6b7280' }} className="shrink-0" />;
      default:
        return null;
    }
  };

  const handleContextMenu = (e, item) => {
    e.preventDefault();
    e.stopPropagation();
    setContextMenu({ x: e.clientX, y: e.clientY, item });
  };

  const handleStartRename = (item) => {
    setRenamingPath(item.path);
    setRenameValue(item.name);
    setContextMenu(null);
  };

  const handleFinishRename = async () => {
    if (renamingPath && renameValue.trim() && onRenameFile) {
      await onRenameFile(renamingPath, renameValue.trim());
    }
    setRenamingPath(null);
    setRenameValue("");
  };

  const handleDelete = async (item) => {
    if (!window.confirm(`Delete "${item.name}"? This cannot be undone.`))
      return;
    if (onDeleteFile) await onDeleteFile(item.path);
    setContextMenu(null);
  };

  const handleStartCreate = (parentPath, type) => {
    setCreatingIn({ parentPath, type });
    setNewItemName("");
    if (parentPath)
      setExpandedFolders((prev) => ({ ...prev, [parentPath]: true }));
    setContextMenu(null);
  };

  const handleFinishCreate = async () => {
    if (creatingIn && newItemName.trim() && onCreateFile) {
      await onCreateFile(
        creatingIn.parentPath,
        newItemName.trim(),
        creatingIn.type,
      );
    }
    setCreatingIn(null);
    setNewItemName("");
  };

  const renameInputStyle = {
    flex: 1,
    background: theme.inputBg,
    border: `1px solid ${theme.borderFocus}`,
    borderRadius: "4px",
    padding: "0 4px",
    fontSize: "12px",
    outline: "none",
    color: theme.text,
  };

  const renderFileTree = (items, level = 0) => {
    return items.map((item) => {
      const isExpanded = expandedFolders[item.path];
      const isSelected = selectedFile?.path === item.path;
      const isHovered = hoveredPath === item.path;
      const isLoading = loadingDirectories[item.path];
      const gitStatus = getGitStatus(item.path);
      const gitStatusIcon = getGitStatusIcon(gitStatus);
      const paddingLeft = `${level * 16 + 8}px`;

      if (item.type === "directory") {
        const childCount = item.children?.length || 0;
        const shouldLazyLoad = childCount > lazyThreshold && !loadedDirectories[item.path];
        const displayChildren = shouldLazyLoad ? [] : (item.children || []);

        return (
          <div key={item.path}>
            <div
              className="flex items-center gap-2 py-1 px-2 cursor-pointer transition-colors"
              style={{
                paddingLeft,
                background: isHovered ? theme.hover : "transparent",
                color: theme.text,
              }}
              onClick={() => toggleFolder(item.path)}
              onContextMenu={(e) => handleContextMenu(e, item)}
              onMouseEnter={() => setHoveredPath(item.path)}
              onMouseLeave={() => setHoveredPath(null)}
            >
              {isLoading ? (
                <RefreshCw
                  size={14}
                  style={{ color: theme.textFaint }}
                  className="shrink-0 animate-spin"
                />
              ) : isExpanded ? (
                <ChevronDown
                  size={14}
                  style={{ color: theme.textFaint }}
                  className="shrink-0"
                />
              ) : (
                <ChevronRight
                  size={14}
                  style={{ color: theme.textFaint }}
                  className="shrink-0"
                />
              )}
              <Folder
                size={16}
                style={{ color: theme.accent }}
                className="shrink-0"
              />
              {gitStatusIcon}
              {renamingPath === item.path ? (
                <input
                  autoFocus
                  value={renameValue}
                  onChange={(e) => setRenameValue(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleFinishRename();
                    if (e.key === "Escape") setRenamingPath(null);
                  }}
                  onBlur={handleFinishRename}
                  style={renameInputStyle}
                  onClick={(e) => e.stopPropagation()}
                />
              ) : (
                <span className="text-sm truncate">
                  {item.name}
                  {shouldLazyLoad && !isExpanded && (
                    <span style={{ color: theme.textFaint, fontSize: '11px' }}>
                  ({childCount} items)
                </span>
                  )}
                </span>
              )}
            </div>

            {isExpanded && displayChildren && (
              <div>
                {renderFileTree(displayChildren, level + 1)}
                {creatingIn?.parentPath === item.path && (
                  <div
                    className="flex items-center gap-1 py-1"
                    style={{ paddingLeft: `${(level + 1) * 16 + 8}px` }}
                  >
                    {creatingIn.type === "directory" ? (
                      <Folder
                        size={14}
                        style={{ color: theme.accent }}
                        className="shrink-0"
                      />
                    ) : (
                      <File
                        size={14}
                        style={{ color: theme.textMuted }}
                        className="shrink-0"
                      />
                    )}
                    <input
                      autoFocus
                      value={newItemName}
                      onChange={(e) => setNewItemName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") handleFinishCreate();
                        if (e.key === "Escape") setCreatingIn(null);
                      }}
                      onBlur={handleFinishCreate}
                      placeholder={
                        creatingIn.type === "directory"
                          ? "folder name…"
                          : "file name…"
                      }
                      style={renameInputStyle}
                    />
                  </div>
                )}
              </div>
            )}
          </div>
        );
      }

      // File row
      return (
        <div
          key={item.path}
          className="flex items-center gap-2 py-1 px-2 cursor-pointer transition-colors"
          style={{
            paddingLeft,
            background: isSelected
              ? theme.selected
              : isHovered
                ? theme.hover
                : "transparent",
            borderLeft: isSelected
              ? `2px solid ${theme.accent}`
              : "2px solid transparent",
            color: isSelected ? theme.accent : theme.text,
          }}
          onClick={() => onFileSelect(item)}
          onContextMenu={(e) => handleContextMenu(e, item)}
          onMouseEnter={() => setHoveredPath(item.path)}
          onMouseLeave={() => setHoveredPath(null)}
        >
          <File
            size={16}
            style={{ color: isSelected ? theme.accent : theme.textMuted }}
            className="shrink-0"
          />
          {gitStatusIcon}
          {renamingPath === item.path ? (
            <input
              autoFocus
              value={renameValue}
              onChange={(e) => setRenameValue(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleFinishRename();
                if (e.key === "Escape") setRenamingPath(null);
              }}
              onBlur={handleFinishRename}
              style={renameInputStyle}
              onClick={(e) => e.stopPropagation()}
            />
          ) : (
            <span className="text-sm truncate">{item.name}</span>
          )}
        </div>
      );
    });
  };

  const headerBtnStyle = (key) => ({
    padding: "4px",
    borderRadius: "4px",
    background: hoveredHeaderBtn === key ? theme.hover : "transparent",
    border: "none",
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    color: hoveredHeaderBtn === key ? theme.text : theme.textMuted,
    transition: "color 0.15s, background 0.15s",
  });

  return (
    <div
      className="flex-1 overflow-auto relative flex flex-col"
      style={{ background: theme.sidebarBg, color: theme.text }}
    >
      {/* Header */}
      <div
        className="p-2 flex items-center justify-between shrink-0"
        style={{ borderBottom: `1px solid ${theme.border}` }}
      >
        <span
          className="text-xs font-semibold uppercase tracking-wide"
          style={{ color: theme.textMuted }}
        >
          Explorer
        </span>
        <div className="flex items-center gap-0.5">
          <button
            onClick={() => handleStartCreate("", "file")}
            title="New File"
            style={headerBtnStyle("newFile")}
            onMouseEnter={() => setHoveredHeaderBtn("newFile")}
            onMouseLeave={() => setHoveredHeaderBtn(null)}
          >
            <FilePlus size={13} />
          </button>
          <button
            onClick={() => handleStartCreate("", "directory")}
            title="New Folder"
            style={headerBtnStyle("newFolder")}
            onMouseEnter={() => setHoveredHeaderBtn("newFolder")}
            onMouseLeave={() => setHoveredHeaderBtn(null)}
          >
            <FolderPlus size={13} />
          </button>
          <button
            onClick={onRefresh}
            title="Refresh"
            style={headerBtnStyle("refresh")}
            onMouseEnter={() => setHoveredHeaderBtn("refresh")}
            onMouseLeave={() => setHoveredHeaderBtn(null)}
          >
            <RefreshCw size={14} />
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-auto">
        {/* Open Workspace button — shown when no workspace is loaded */}
        {!workspacePath && (
          <div className="p-2">
            <button
              onClick={onOpenWorkspace}
              className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium rounded-lg transition-colors"
              style={{
                color: theme.accent,
                background: theme.accentDim,
                border: `1px solid ${theme.borderFocus}`,
              }}
            >
              <FolderOpen size={14} />
              Open Workspace…
            </button>
          </div>
        )}

        {files && files.length > 0 ? (
          <div className="py-1">
            {/* Root-level new item input */}
            {creatingIn?.parentPath === "" && (
              <div className="flex items-center gap-1 py-1 px-2">
                {creatingIn.type === "directory" ? (
                  <Folder
                    size={14}
                    style={{ color: theme.accent }}
                    className="shrink-0"
                  />
                ) : (
                  <File
                    size={14}
                    style={{ color: theme.textMuted }}
                    className="shrink-0"
                  />
                )}
                <input
                  autoFocus
                  value={newItemName}
                  onChange={(e) => setNewItemName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleFinishCreate();
                    if (e.key === "Escape") setCreatingIn(null);
                  }}
                  onBlur={handleFinishCreate}
                  placeholder={
                    creatingIn.type === "directory"
                      ? "folder name…"
                      : "file name…"
                  }
                  style={renameInputStyle}
                />
              </div>
            )}
            {renderFileTree(files)}
          </div>
        ) : (
          !workspacePath && (
            <div
              className="p-4 text-center text-sm"
              style={{ color: theme.textMuted }}
            >
              <Folder size={32} className="mx-auto mb-2 opacity-30" />
              <p>No workspace loaded</p>
              <p className="text-xs mt-1" style={{ color: theme.textMuted }}>
                Click "Open Workspace" to begin
              </p>
            </div>
          )
        )}
      </div>

      {/* Context menu */}
      {contextMenu && (
        <div
          className="fixed z-50 rounded-lg shadow-xl py-1 min-w-[160px] text-sm"
          style={{
            top: contextMenu.y,
            left: contextMenu.x,
            background: theme.cardBg,
            border: `1px solid ${theme.border}`,
            color: theme.text,
          }}
          onClick={(e) => e.stopPropagation()}
        >
          {contextMenu.item.type === "directory" && (
            <>
              <button
                onClick={() => handleStartCreate(contextMenu.item.path, "file")}
                className="w-full flex items-center gap-2 px-3 py-1.5 text-left transition-colors"
                style={{
                  background:
                    hoveredCtxBtn === "newFile" ? theme.hover : "transparent",
                  color: theme.text,
                }}
                onMouseEnter={() => setHoveredCtxBtn("newFile")}
                onMouseLeave={() => setHoveredCtxBtn(null)}
              >
                <FilePlus size={13} /> New File
              </button>
              <button
                onClick={() =>
                  handleStartCreate(contextMenu.item.path, "directory")
                }
                className="w-full flex items-center gap-2 px-3 py-1.5 text-left transition-colors"
                style={{
                  background:
                    hoveredCtxBtn === "newFolder" ? theme.hover : "transparent",
                  color: theme.text,
                }}
                onMouseEnter={() => setHoveredCtxBtn("newFolder")}
                onMouseLeave={() => setHoveredCtxBtn(null)}
              >
                <FolderPlus size={13} /> New Folder
              </button>
              <div
                style={{
                  borderTop: `1px solid ${theme.border}`,
                  margin: "4px 0",
                }}
              />
            </>
          )}
          <button
            onClick={() => handleStartRename(contextMenu.item)}
            className="w-full flex items-center gap-2 px-3 py-1.5 text-left transition-colors"
            style={{
              background:
                hoveredCtxBtn === "rename" ? theme.hover : "transparent",
              color: theme.text,
            }}
            onMouseEnter={() => setHoveredCtxBtn("rename")}
            onMouseLeave={() => setHoveredCtxBtn(null)}
          >
            <Pencil size={13} /> Rename
          </button>
          <button
            onClick={() => handleDelete(contextMenu.item)}
            className="w-full flex items-center gap-2 px-3 py-1.5 text-left transition-colors"
            style={{
              background:
                hoveredCtxBtn === "delete" ? theme.hover : "transparent",
              color: theme.error,
            }}
            onMouseEnter={() => setHoveredCtxBtn("delete")}
            onMouseLeave={() => setHoveredCtxBtn(null)}
          >
            <Trash2 size={13} /> Delete
          </button>
        </div>
      )}
    </div>
  );
}

export default FileExplorer;
