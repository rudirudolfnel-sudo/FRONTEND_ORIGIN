import { SectionHeading, SettingRow, TextInput, Toggle, NumberInput } from './Primitives';

export function GitSection({ draft, patch, theme }) {
  return (
    <div>
      <SectionHeading
        title="Git"
        subtitle="Configure source control integration and Git behavior."
        theme={theme}
      />

      <SettingRow
        label="Auto Fetch"
        description="Periodically fetch changes from all remote repositories."
        theme={theme}
      >
        <Toggle
          checked={draft.git.autoFetch}
          onChange={v => patch('git', 'autoFetch', v)}
          theme={theme}
        />
      </SettingRow>

      {draft.git.autoFetch && (
        <SettingRow
          label="Auto Fetch Interval"
          description="Seconds between automatic background fetches."
          theme={theme}
        >
          <NumberInput
            value={draft.git.autoFetchInterval}
            min={30}
            max={3600}
            step={30}
            onChange={v => patch('git', 'autoFetchInterval', v)}
            theme={theme}
          />
        </SettingRow>
      )}

      <SettingRow
        label="Default Branch"
        description="Default branch name when initializing new repositories."
        theme={theme}
      >
        <TextInput
          value={draft.git.defaultBranch}
          onChange={v => patch('git', 'defaultBranch', v)}
          placeholder="main"
          theme={theme}
        />
      </SettingRow>

      <SettingRow
        label="Author Name"
        description="Your full name used in Git commit authorship."
        theme={theme}
      >
        <TextInput
          value={draft.git.authorName}
          onChange={v => patch('git', 'authorName', v)}
          placeholder="Your Name"
          theme={theme}
        />
      </SettingRow>

      <SettingRow
        label="Author Email"
        description="Your email address used in Git commit authorship."
        theme={theme}
      >
        <TextInput
          value={draft.git.authorEmail}
          onChange={v => patch('git', 'authorEmail', v)}
          placeholder="you@example.com"
          theme={theme}
        />
      </SettingRow>

      <SettingRow
        label="Confirm Before Commit"
        description="Show a confirmation dialog before each Git commit."
        theme={theme}
      >
        <Toggle
          checked={draft.git.confirmBeforeCommit}
          onChange={v => patch('git', 'confirmBeforeCommit', v)}
          theme={theme}
        />
      </SettingRow>

      <SettingRow
        label="Show Inline Blame"
        description="Display Git blame annotations inline next to each line."
        theme={theme}
      >
        <Toggle
          checked={draft.git.showInlineBlame}
          onChange={v => patch('git', 'showInlineBlame', v)}
          theme={theme}
        />
      </SettingRow>
    </div>
  );
}
