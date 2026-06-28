import { THEME_LIST } from '../../themes';
import { SectionHeading, SettingRow, Select, NumberInput, Toggle } from './Primitives';

export function AppearanceSection({ draft, patch, theme }) {
  return (
    <div>
      <SectionHeading
        title="Appearance"
        subtitle="Customize the look and feel of Devante IDE."
        theme={theme}
      />

      {/* Theme cards */}
      <div className="mb-6">
        <p className="text-sm font-medium mb-3" style={{ color: theme.text }}>Color Theme</p>
        <div className="grid grid-cols-5 gap-3">
          {THEME_LIST.map(t => {
            const isSelected = draft.appearance.theme === t.id;
            return (
              <button
                key={t.id}
                onClick={() => patch('appearance', 'theme', t.id)}
                className="rounded-lg p-3 text-left transition-all"
                style={{
                  background: t.appBg,
                  border: `2px solid ${isSelected ? t.accent : theme.border}`,
                  boxShadow: isSelected ? t.glow : 'none',
                }}
              >
                <div className="flex gap-1.5 mb-2">
                  {t.preview.map((c, i) => (
                    <div
                      key={i}
                      className="w-3 h-3 rounded-full"
                      style={{ background: c }}
                    />
                  ))}
                </div>
                <p className="text-xs font-medium truncate" style={{ color: t.text }}>
                  {t.label}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      <SettingRow
        label="UI Density"
        description="Controls the spacing density of the interface."
        theme={theme}
      >
        <Select
          value={draft.appearance.uiDensity}
          onChange={v => patch('appearance', 'uiDensity', v)}
          theme={theme}
          options={[
            { value: 'compact', label: 'Compact' },
            { value: 'comfortable', label: 'Comfortable' },
            { value: 'spacious', label: 'Spacious' },
          ]}
        />
      </SettingRow>

      <SettingRow
        label="Font (UI)"
        description="Font family used for the IDE interface elements."
        theme={theme}
      >
        <Select
          value={draft.appearance.fontUI}
          onChange={v => patch('appearance', 'fontUI', v)}
          theme={theme}
          options={[
            { value: 'Inter', label: 'Inter' },
            { value: 'system-ui', label: 'System UI' },
            { value: 'Segoe UI', label: 'Segoe UI' },
          ]}
        />
      </SettingRow>

      <SettingRow
        label="Font Size (UI)"
        description="Base font size for UI elements (11–16 px)."
        theme={theme}
      >
        <NumberInput
          value={draft.appearance.fontSize}
          min={11}
          max={16}
          step={1}
          onChange={v => patch('appearance', 'fontSize', v)}
          theme={theme}
        />
      </SettingRow>

      <SettingRow
        label="Sidebar Position"
        description="Position of the file explorer sidebar."
        theme={theme}
      >
        <Select
          value={draft.appearance.sidebarPosition}
          onChange={v => patch('appearance', 'sidebarPosition', v)}
          theme={theme}
          options={[
            { value: 'left', label: 'Left' },
            { value: 'right', label: 'Right' },
          ]}
        />
      </SettingRow>

      <SettingRow
        label="Show Animations"
        description="Enable motion animations and transitions throughout the IDE."
        theme={theme}
      >
        <Toggle
          checked={draft.appearance.animations}
          onChange={v => patch('appearance', 'animations', v)}
          theme={theme}
        />
      </SettingRow>
    </div>
  );
}
