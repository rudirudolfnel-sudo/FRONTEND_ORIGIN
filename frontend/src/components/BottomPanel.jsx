import React from 'react';
import { X, AlertCircle, AlignLeft, Bug, Terminal as TerminalIcon } from 'lucide-react';
import ProblemsPanel from './panels/ProblemsPanel';
import OutputPanel from './panels/OutputPanel';
import DebugConsole from './panels/DebugConsole';
import TerminalPanel from './TerminalPanel';

const TABS = [
  { id: 'problems', label: 'Problems', Icon: AlertCircle },
  { id: 'output', label: 'Output', Icon: AlignLeft },
  { id: 'debug', label: 'Debug Console', Icon: Bug },
  { id: 'terminal', label: 'Terminal', Icon: TerminalIcon },
];

function BottomPanel({ theme, activeTab, onTabChange, problems, outputLog, workspacePath, onClose }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', background: theme.panelBg }}>
      {/* Tab bar */}
      <div style={{
        display: 'flex', alignItems: 'center', height: 34,
        borderBottom: `1px solid ${theme.border}`, background: theme.tabBarBg,
        paddingLeft: 8, gap: 0, userSelect: 'none',
      }}>
        {TABS.map(tab => (
          <button key={tab.id} onClick={() => onTabChange(tab.id)}
            style={{
              height: '100%', padding: '0 14px', fontSize: 11, border: 'none',
              background: 'transparent', cursor: 'pointer',
              color: activeTab === tab.id ? theme.text : theme.textMuted,
              borderBottom: activeTab === tab.id ? `2px solid ${theme.accent}` : '2px solid transparent',
              display: 'flex', alignItems: 'center', gap: 5,
            }}>
            <tab.Icon size={12} />
            {tab.label}
            {tab.id === 'problems' && problems.length > 0 && (
              <span style={{
                background: problems.some(p => p.type === 'error') ? theme.error : theme.warning,
                color: '#fff', fontSize: 9, borderRadius: 9, padding: '0 5px',
                minWidth: 16, textAlign: 'center',
              }}>
                {problems.length}
              </span>
            )}
          </button>
        ))}
        <button onClick={onClose} title="Close Panel"
          style={{
            marginLeft: 'auto', marginRight: 4, color: theme.textMuted,
            background: 'transparent', border: 'none', cursor: 'pointer', padding: '4px 6px',
          }}>
          <X size={14} />
        </button>
      </div>

      {/* Content */}
      <div style={{ flex: 1, overflow: 'hidden' }}>
        {activeTab === 'problems' && <ProblemsPanel theme={theme} problems={problems} />}
        {activeTab === 'output' && <OutputPanel theme={theme} outputLog={outputLog} />}
        {activeTab === 'debug' && <DebugConsole theme={theme} />}
        {activeTab === 'terminal' && (
          <TerminalPanel theme={theme} workspacePath={workspacePath} />
        )}
      </div>
    </div>
  );
}

export default BottomPanel;
