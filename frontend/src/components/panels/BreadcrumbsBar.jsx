import React from 'react';
import { ChevronRight } from 'lucide-react';

function BreadcrumbsBar({ theme, workspacePath, currentFile }) {
  if (!workspacePath && !currentFile) return null;

  const workspaceName = workspacePath ? workspacePath.split(/[\\/]/).pop() : null;
  const fileParts = currentFile
    ? currentFile.path.replace(/\\/g, '/').split('/').filter(Boolean)
    : [];

  return (
    <div
      style={{
        height: 24,
        display: 'flex',
        alignItems: 'center',
        paddingLeft: 12,
        paddingRight: 12,
        gap: 2,
        borderBottom: `1px solid ${theme.border}`,
        background: theme.tabBarBg,
        flexShrink: 0,
        overflow: 'hidden',
        userSelect: 'none',
      }}
    >
      {workspaceName && (
        <>
          <span style={{ fontSize: 11, color: theme.textMuted }}>{workspaceName}</span>
          {fileParts.length > 0 && (
            <ChevronRight size={11} style={{ color: theme.textFaint, flexShrink: 0 }} />
          )}
        </>
      )}
      {fileParts.map((part, i) => (
        <React.Fragment key={i}>
          <span
            style={{
              fontSize: 11,
              color: i === fileParts.length - 1 ? theme.text : theme.textMuted,
              fontWeight: i === fileParts.length - 1 ? 500 : 400,
              maxWidth: 160,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {part}
          </span>
          {i < fileParts.length - 1 && (
            <ChevronRight size={11} style={{ color: theme.textFaint, flexShrink: 0 }} />
          )}
        </React.Fragment>
      ))}
    </div>
  );
}

export default BreadcrumbsBar;
