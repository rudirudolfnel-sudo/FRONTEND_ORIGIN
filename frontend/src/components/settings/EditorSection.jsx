import { EDITOR_FONTS } from '../../themes';
import { SectionHeading, SettingRow, Select, NumberInput, Slider, Toggle } from './Primitives';

export function EditorSection({ draft, patch, theme }) {
  return (
    <div>
      <SectionHeading
        title="Editor"
        subtitle="Configure Monaco editor behavior and appearance."
        theme={theme}
      />

      <SettingRow
        label="Font Family"
        description="Font used in the code editor."
        theme={theme}
      >
        <Select
          value={draft.editor.fontFamily}
          onChange={v => patch('editor', 'fontFamily', v)}
          theme={theme}
          options={EDITOR_FONTS}
        />
      </SettingRow>

      <SettingRow
        label="Font Size"
        description="Editor font size in pixels (10–24)."
        theme={theme}
      >
        <Slider
          value={draft.editor.fontSize}
          min={10}
          max={24}
          step={1}
          onChange={v => patch('editor', 'fontSize', v)}
          theme={theme}
        />
      </SettingRow>

      <SettingRow
        label="Line Height"
        description="Line height multiplier (1.2–2.0)."
        theme={theme}
      >
        <Slider
          value={draft.editor.lineHeight}
          min={1.2}
          max={2.0}
          step={0.05}
          onChange={v => patch('editor', 'lineHeight', Math.round(v * 100) / 100)}
          theme={theme}
        />
      </SettingRow>

      <SettingRow
        label="Tab Size"
        description="Number of spaces inserted when Tab is pressed."
        theme={theme}
      >
        <Select
          value={String(draft.editor.tabSize)}
          onChange={v => patch('editor', 'tabSize', Number(v))}
          theme={theme}
          options={[
            { value: '2', label: '2 spaces' },
            { value: '4', label: '4 spaces' },
            { value: '8', label: '8 spaces' },
          ]}
        />
      </SettingRow>

      <SettingRow
        label="Word Wrap"
        description="Controls how long lines are wrapped in the editor."
        theme={theme}
      >
        <Select
          value={draft.editor.wordWrap}
          onChange={v => patch('editor', 'wordWrap', v)}
          theme={theme}
          options={[
            { value: 'off', label: 'Off' },
            { value: 'on', label: 'On' },
            { value: 'wordWrapColumn', label: 'At column' },
          ]}
        />
      </SettingRow>

      <SettingRow
        label="Auto Save"
        description="When files are automatically saved."
        theme={theme}
      >
        <Select
          value={draft.editor.autoSave}
          onChange={v => patch('editor', 'autoSave', v)}
          theme={theme}
          options={[
            { value: 'off', label: 'Off' },
            { value: 'afterDelay', label: 'After Delay' },
            { value: 'onFocusChange', label: 'On Focus Change' },
            { value: 'onWindowChange', label: 'On Window Change' },
          ]}
        />
      </SettingRow>

      {draft.editor.autoSave === 'afterDelay' && (
        <SettingRow
          label="Auto Save Delay"
          description="Milliseconds of inactivity before the file is saved automatically."
          theme={theme}
        >
          <NumberInput
            value={draft.editor.autoSaveDelay}
            min={100}
            max={10000}
            step={100}
            onChange={v => patch('editor', 'autoSaveDelay', v)}
            theme={theme}
          />
        </SettingRow>
      )}

      <SettingRow
        label="Format on Save"
        description="Run the configured code formatter when saving a file."
        theme={theme}
      >
        <Toggle
          checked={draft.editor.formatOnSave}
          onChange={v => patch('editor', 'formatOnSave', v)}
          theme={theme}
        />
      </SettingRow>

      <SettingRow
        label="Line Numbers"
        description="Controls display of line numbers in the gutter."
        theme={theme}
      >
        <Select
          value={draft.editor.lineNumbers}
          onChange={v => patch('editor', 'lineNumbers', v)}
          theme={theme}
          options={[
            { value: 'on', label: 'On' },
            { value: 'off', label: 'Off' },
            { value: 'relative', label: 'Relative' },
          ]}
        />
      </SettingRow>

      <SettingRow
        label="Show Minimap"
        description="Display a scrollable code overview minimap on the right edge."
        theme={theme}
      >
        <Toggle
          checked={draft.editor.minimap}
          onChange={v => patch('editor', 'minimap', v)}
          theme={theme}
        />
      </SettingRow>

      <SettingRow
        label="Cursor Style"
        description="Visual shape of the editor text cursor."
        theme={theme}
      >
        <Select
          value={draft.editor.cursorStyle}
          onChange={v => patch('editor', 'cursorStyle', v)}
          theme={theme}
          options={[
            { value: 'line', label: 'Line' },
            { value: 'block', label: 'Block' },
            { value: 'underline', label: 'Underline' },
          ]}
        />
      </SettingRow>

      <SettingRow
        label="Cursor Blinking"
        description="Animation style for the editor cursor."
        theme={theme}
      >
        <Select
          value={draft.editor.cursorBlinking}
          onChange={v => patch('editor', 'cursorBlinking', v)}
          theme={theme}
          options={[
            { value: 'smooth', label: 'Smooth' },
            { value: 'phase', label: 'Phase' },
            { value: 'expand', label: 'Expand' },
            { value: 'blink', label: 'Blink' },
            { value: 'solid', label: 'Solid' },
          ]}
        />
      </SettingRow>

      <SettingRow
        label="Bracket Pair Colorization"
        description="Colorize matching bracket pairs for easier nesting visibility."
        theme={theme}
      >
        <Toggle
          checked={draft.editor.bracketPairColorization}
          onChange={v => patch('editor', 'bracketPairColorization', v)}
          theme={theme}
        />
      </SettingRow>

      <SettingRow
        label="Smooth Scrolling"
        description="Animate scrolling in the editor for a smoother feel."
        theme={theme}
      >
        <Toggle
          checked={draft.editor.smoothScrolling}
          onChange={v => patch('editor', 'smoothScrolling', v)}
          theme={theme}
        />
      </SettingRow>

      <SettingRow
        label="Render Whitespace"
        description="Show whitespace characters such as spaces and tabs in the editor."
        theme={theme}
      >
        <Select
          value={draft.editor.renderWhitespace}
          onChange={v => patch('editor', 'renderWhitespace', v)}
          theme={theme}
          options={[
            { value: 'none', label: 'None' },
            { value: 'boundary', label: 'Boundary' },
            { value: 'all', label: 'All' },
          ]}
        />
      </SettingRow>

      <SettingRow
        label="Code Folding"
        description="Enable collapsing of code blocks in the gutter."
        theme={theme}
      >
        <Toggle
          checked={draft.editor.folding}
          onChange={v => patch('editor', 'folding', v)}
          theme={theme}
        />
      </SettingRow>

      <SettingRow
        label="Show Indent Guides"
        description="Display vertical lines to indicate code indentation levels."
        theme={theme}
      >
        <Toggle
          checked={draft.editor.indentGuides}
          onChange={v => patch('editor', 'indentGuides', v)}
          theme={theme}
        />
      </SettingRow>

      <SettingRow
        label="Quick Suggestions"
        description="Show inline code completion suggestions as you type."
        theme={theme}
      >
        <Toggle
          checked={draft.editor.quickSuggestions}
          onChange={v => patch('editor', 'quickSuggestions', v)}
          theme={theme}
        />
      </SettingRow>

      <SettingRow
        label="Parameter Hints"
        description="Show function parameter type hints and documentation while typing."
        theme={theme}
      >
        <Toggle
          checked={draft.editor.parameterHints}
          onChange={v => patch('editor', 'parameterHints', v)}
          theme={theme}
        />
      </SettingRow>
    </div>
  );
}
