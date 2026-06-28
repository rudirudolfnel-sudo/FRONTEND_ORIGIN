import { SectionHeading, SettingRow, Toggle } from './Primitives';

export function PrivacySection({ draft, patch, theme }) {
  return (
    <div>
      <SectionHeading
        title="Privacy"
        subtitle="Control what data Devante IDE collects and reports."
        theme={theme}
      />

      <SettingRow
        label="Send Telemetry"
        description="Help improve Devante IDE by sending anonymous usage statistics. No code is ever included."
        theme={theme}
      >
        <Toggle
          checked={draft.privacy.telemetry}
          onChange={v => patch('privacy', 'telemetry', v)}
          theme={theme}
        />
      </SettingRow>

      <SettingRow
        label="Crash Reporting"
        description="Automatically send crash reports and stack traces to help fix bugs faster."
        theme={theme}
      >
        <Toggle
          checked={draft.privacy.crashReporting}
          onChange={v => patch('privacy', 'crashReporting', v)}
          theme={theme}
        />
      </SettingRow>

      <SettingRow
        label="Check for Updates"
        description="Automatically check for new versions of Devante IDE on startup."
        theme={theme}
      >
        <Toggle
          checked={draft.privacy.checkForUpdates}
          onChange={v => patch('privacy', 'checkForUpdates', v)}
          theme={theme}
        />
      </SettingRow>
    </div>
  );
}
