import { SectionHeading, SettingRow, Select } from './Primitives';

export function ModelPrioritiesSection({ draft, patch, theme }) {
  const standardModels = [
    { value: 'gpt-4', label: 'GPT-4' },
    { value: 'gpt-3.5-turbo', label: 'GPT-3.5 Turbo' },
    { value: 'claude-3', label: 'Claude 3' },
    { value: 'gemini-pro', label: 'Gemini Pro' },
  ];
  const nvidiaModels = (draft.nvidia?.models ?? []).map(m => ({ value: m, label: m }));
  const hfModels = (draft.models?.activeModels ?? []).map(m => ({ value: m, label: m }));
  const allModels = [...standardModels, ...nvidiaModels, ...hfModels];

  const priorities = [
    {
      key: 'planning',
      label: '🗺️  Planning',
      description: 'Model used for project planning, architecture, and high-level design tasks.',
    },
    {
      key: 'coding',
      label: '💻  Coding',
      description: 'Model used when writing, editing, or generating code.',
    },
    {
      key: 'chatting',
      label: '💬  Chatting',
      description: 'Model used for general conversation and Q&A in the AI panel.',
    },
    {
      key: 'reviewing',
      label: '🔍  Reviewing',
      description: 'Model used for code review, analysis, and security audits.',
    },
  ];

  return (
    <div>
      <SectionHeading
        title="Model Priorities"
        subtitle="Assign specific AI models to each task type for optimal performance and cost."
        theme={theme}
      />

      {priorities.map(({ key, label, description }) => (
        <SettingRow key={key} label={label} description={description} theme={theme}>
          <Select
            value={draft.modelPriorities[key] ?? 'gpt-4'}
            onChange={v => patch('modelPriorities', key, v)}
            theme={theme}
            options={allModels}
          />
        </SettingRow>
      ))}
    </div>
  );
}
