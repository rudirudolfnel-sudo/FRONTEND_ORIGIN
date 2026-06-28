import { EDITOR_FONTS } from '../../themes';
import { SectionHeading, SettingRow, Select, Slider, NumberInput, Toggle } from './Primitives';

export function TerminalSection({ draft, patch, theme }) {
  return (
    <div>
      <SectionHeading
        title="Terminal"
        subtitle="Configure the integrated terminal emulator."
        theme={theme}
      />

      <SettingRow
        label="Shell"
        description="Shell program to use in the integrated terminal."
        theme={theme}
      >
        <Select
          value={draft.terminal.shell}
          onChange={v => patch('terminal', 'shell', v)}
          theme={theme}
          options={[
            { value: 'auto', label: 'Auto-detect' },
            { value: 'cmd', label: 'Command Prompt' },
            { value: 'powershell', label: 'PowerShell' },
            { value: 'bash', label: 'Bash' },
            { value: 'zsh', label: 'Zsh' },
          ]}
        />
      </SettingRow>

      <SettingRow
        label="Font Family"
        description="Monospace font used in the terminal."
        theme={theme}
      >
        <Select
          value={draft.terminal.fontFamily}
          onChange={v => patch('terminal', 'fontFamily', v)}
          theme={theme}
          options={EDITOR_FONTS}
        />
      </SettingRow>

      <SettingRow
        label="Font Size"
        description="Terminal font size in pixels (10–20)."
        theme={theme}
      >
        <Slider
          value={draft.terminal.fontSize}
          min={10}
          max={20}
          step={1}
          onChange={v => patch('terminal', 'fontSize', v)}
          theme={theme}
        />
      </SettingRow>

      <SettingRow
        label="Cursor Style"
        description="Visual shape of the terminal cursor."
        theme={theme}
      >
        <Select
          value={draft.terminal.cursorStyle}
          onChange={v => patch('terminal', 'cursorStyle', v)}
          theme={theme}
          options={[
            { value: 'bar', label: 'Bar (|)' },
            { value: 'block', label: 'Block' },
            { value: 'underline', label: 'Underline' },
          ]}
        />
      </SettingRow>

      <SettingRow
        label="Cursor Blink"
        description="Animate the terminal cursor with a blinking effect."
        theme={theme}
      >
        <Toggle
          checked={draft.terminal.cursorBlink}
          onChange={v => patch('terminal', 'cursorBlink', v)}
          theme={theme}
        />
      </SettingRow>

      <SettingRow
        label="Scroll History"
        description="Number of lines to retain in the terminal scroll buffer."
        theme={theme}
      >
        <NumberInput
          value={draft.terminal.scrollback}
          min={1000}
          max={100000}
          step={1000}
          onChange={v => patch('terminal', 'scrollback', v)}
          theme={theme}
        />
      </SettingRow>

      <SettingRow
        label="Copy on Select"
        description="Automatically copy text to clipboard when selected in the terminal."
        theme={theme}
      >
        <Toggle
          checked={draft.terminal.copyOnSelect}
          onChange={v => patch('terminal', 'copyOnSelect', v)}
          theme={theme}
        />
      </SettingRow>

      <SettingRow
        label="Bell"
        description="Play a sound or visual flash on the terminal bell character."
        theme={theme}
      >
        <Toggle
          checked={draft.terminal.bellEnabled}
          onChange={v => patch('terminal', 'bellEnabled', v)}
          theme={theme}
        />
      </SettingRow>
    </div>
  );
}
