import { SectionHeading } from './Primitives';

const SHORTCUT_LABELS = {
  save: 'Save File',
  newFile: 'New File',
  openFile: 'Open File',
  find: 'Find',
  replace: 'Find & Replace',
  findInFiles: 'Find in Files',
  toggleTerminal: 'Toggle Terminal',
  toggleSidebar: 'Toggle Sidebar',
  toggleAIPanel: 'Toggle AI Panel',
  commandPalette: 'Command Palette',
  goToFile: 'Go to File',
  goToLine: 'Go to Line',
  closetab: 'Close Tab',
  nextTab: 'Next Tab',
  prevTab: 'Previous Tab',
};

export function KeyboardShortcutsSection({ draft, theme }) {
  const shortcuts = draft.keyboardShortcuts ?? {};

  return (
    <div>
      <SectionHeading
        title="Keyboard Shortcuts"
        subtitle="View all keyboard shortcuts for Devante IDE."
        theme={theme}
      />

      <div
        className="mb-4 px-3 py-2.5 rounded text-xs font-medium"
        style={{ background: theme.warningBg, color: theme.warning }}
      >
        ⌨️ Custom keybinding editor coming soon — shortcuts are currently read-only.
      </div>

      <div className="rounded-lg border overflow-hidden" style={{ borderColor: theme.border }}>
        <table className="w-full text-xs border-collapse">
          <thead>
            <tr style={{ background: theme.cardBg, borderBottom: `1px solid ${theme.border}` }}>
              <th
                className="text-left px-4 py-2.5 font-medium"
                style={{ color: theme.textMuted }}
              >
                Action
              </th>
              <th
                className="text-right px-4 py-2.5 font-medium"
                style={{ color: theme.textMuted }}
              >
                Shortcut
              </th>
            </tr>
          </thead>
          <tbody>
            {Object.entries(shortcuts).map(([key, binding], i) => (
              <tr
                key={key}
                style={{
                  background: i % 2 === 0 ? 'transparent' : theme.hover,
                  borderTop: `1px solid ${theme.border}`,
                }}
              >
                <td className="px-4 py-2.5" style={{ color: theme.text }}>
                  {SHORTCUT_LABELS[key] ?? key}
                </td>
                <td className="px-4 py-2.5 text-right">
                  <span
                    className="inline-flex items-center px-2 py-0.5 rounded font-mono"
                    style={{
                      background: theme.cardBg,
                      color: theme.accent,
                      border: `1px solid ${theme.border}`,
                      fontSize: '0.7rem',
                    }}
                  >
                    {binding}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
