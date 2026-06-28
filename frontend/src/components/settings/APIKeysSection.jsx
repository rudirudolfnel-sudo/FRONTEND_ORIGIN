import { SectionHeading, SettingRow, TextInput } from './Primitives';

export function APIKeysSection({ draft, patch, theme }) {
  return (
    <div>
      <SectionHeading
        title="API Keys"
        subtitle="Connect external AI providers by entering your API keys."
        theme={theme}
      />

      <div
        className="mb-5 px-3 py-2.5 rounded-lg text-xs"
        style={{
          background: theme.infoBg,
          color: theme.info,
          borderLeft: `3px solid ${theme.info}`,
        }}
      >
        🔒 API keys are primarily stored in the backend .env file for security.
        These fields are optional overrides for development purposes.
      </div>

      <SettingRow
        label="OpenAI API Key"
        description="Used for GPT-4, GPT-3.5-Turbo, and OpenAI-compatible models."
        theme={theme}
      >
        <TextInput
          value={draft.apiKeys.openai}
          onChange={v => patch('apiKeys', 'openai', v)}
          placeholder="sk-..."
          type="password"
          theme={theme}
        />
      </SettingRow>

      <SettingRow
        label="Anthropic API Key"
        description="Used for Claude 3 and Anthropic family models."
        theme={theme}
      >
        <TextInput
          value={draft.apiKeys.anthropic}
          onChange={v => patch('apiKeys', 'anthropic', v)}
          placeholder="sk-ant-..."
          type="password"
          theme={theme}
        />
      </SettingRow>

      <SettingRow
        label="Groq API Key"
        description="Used for Groq-hosted fast inference (Llama, Mixtral, etc.)."
        theme={theme}
      >
        <TextInput
          value={draft.apiKeys.groq}
          onChange={v => patch('apiKeys', 'groq', v)}
          placeholder="gsk_..."
          type="password"
          theme={theme}
        />
      </SettingRow>

      <SettingRow
        label="Google Gemini API Key"
        description="Used for Gemini Pro and other Google AI models."
        theme={theme}
      >
        <TextInput
          value={draft.apiKeys.gemini}
          onChange={v => patch('apiKeys', 'gemini', v)}
          placeholder="AIza..."
          type="password"
          theme={theme}
        />
      </SettingRow>
    </div>
  );
}
