import { useState, useEffect } from 'react';
import { SectionHeading, SettingRow, Select, Slider, Toggle, ComingSoon } from './Primitives';

export function AISection({ draft, patch, theme }) {
  const [providers, setProviders] = useState([]);
  const [loadingProviders, setLoadingProviders] = useState(false);
  const [usageData, setUsageData] = useState({ totalUsage: [], allUsage: [] });
  const [loadingUsage, setLoadingUsage] = useState(false);

  useEffect(() => {
    const fetchProviders = async () => {
      setLoadingProviders(true);
      try {
        const res = await fetch('/api/providers');
        const data = await res.json();
        setProviders(data.providers || []);
      } catch (error) {
        console.error('Failed to fetch providers:', error);
      } finally {
        setLoadingProviders(false);
      }
    };
    fetchProviders();
  }, []);

  useEffect(() => {
    const fetchUsage = async () => {
      setLoadingUsage(true);
      try {
        const res = await fetch('/api/usage');
        const data = await res.json();
        setUsageData(data);
      } catch (error) {
        console.error('Failed to fetch usage:', error);
      } finally {
        setLoadingUsage(false);
      }
    };
    fetchUsage();
    // Refresh usage every 30 seconds
    const interval = setInterval(fetchUsage, 30000);
    return () => clearInterval(interval);
  }, []);

  // Flatten all models from all providers
  const allModels = providers.reduce((acc, provider) => {
    const providerModels = provider.models.map(model => ({
      value: model.id,
      label: `${model.name} (${provider.name})`
    }));
    return [...acc, ...providerModels];
  }, []);

  return (
    <div>
      <SectionHeading
        title="AI Assistant"
        subtitle="Configure the AI model, behavior, and conversation settings."
        theme={theme}
      />

      <SettingRow
        label="Default Model"
        description="The AI model used for all assistant interactions."
        theme={theme}
      >
        {loadingProviders ? (
          <div style={{ color: theme.textMuted, fontSize: '12px' }}>Loading models...</div>
        ) : (
          <Select
            value={draft.ai.defaultModel}
            onChange={v => patch('ai', 'defaultModel', v)}
            theme={theme}
            options={allModels.length > 0 ? allModels : [{ value: '', label: 'No providers configured' }]}
          />
        )}
      </SettingRow>

      {/* Token Usage Section */}
      <div className="py-3 border-b" style={{ borderColor: theme.border }}>
        <p className="text-sm font-medium" style={{ color: theme.text }}>Token Usage</p>
        <p className="text-xs mt-0.5 mb-2" style={{ color: theme.textMuted }}>
          Track token usage across all API providers.
        </p>
        {loadingUsage ? (
          <div style={{ color: theme.textMuted, fontSize: '12px' }}>Loading usage data...</div>
        ) : usageData.totalUsage && usageData.totalUsage.length > 0 ? (
          <div className="space-y-2">
            {usageData.totalUsage.map((usage, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between px-3 py-2 rounded"
                style={{ background: theme.inputBg }}
              >
                <span className="text-xs font-medium" style={{ color: theme.text }}>
                  {usage.provider.toUpperCase()}
                </span>
                <div className="text-xs" style={{ color: theme.textMuted }}>
                  <span>{usage.totalTokens.toLocaleString()} tokens</span>
                  <span className="mx-2">•</span>
                  <span>{usage.totalRequests} requests</span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div style={{ color: theme.textMuted, fontSize: '12px' }}>No usage data yet</div>
        )}
      </div>

      <SettingRow
        label="Temperature"
        description="Controls randomness. 0 = deterministic, 2 = highly creative."
        theme={theme}
      >
        <Slider
          value={draft.ai.temperature}
          min={0}
          max={2}
          step={0.1}
          onChange={v => patch('ai', 'temperature', Math.round(v * 10) / 10)}
          theme={theme}
        />
      </SettingRow>

      <SettingRow
        label="Max Tokens"
        description="Maximum number of tokens the AI can produce in a single response."
        theme={theme}
      >
        <Slider
          value={draft.ai.maxTokens}
          min={256}
          max={8192}
          step={256}
          onChange={v => patch('ai', 'maxTokens', v)}
          theme={theme}
        />
      </SettingRow>

      {/* System prompt — full-width layout */}
      <div className="py-3 border-b" style={{ borderColor: theme.border }}>
        <p className="text-sm font-medium" style={{ color: theme.text }}>System Prompt</p>
        <p className="text-xs mt-0.5 mb-2" style={{ color: theme.textMuted }}>
          Custom instructions given to the AI before every conversation.
        </p>
        <textarea
          rows={5}
          value={draft.ai.systemPrompt}
          onChange={e => patch('ai', 'systemPrompt', e.target.value)}
          className="w-full rounded px-3 py-2 text-xs border focus:outline-none settings-input resize-none"
          style={{
            background: theme.inputBg,
            color: theme.text,
            borderColor: theme.border,
            fontFamily: 'inherit',
            lineHeight: 1.6,
          }}
        />
      </div>

      <SettingRow
        label="Context Lines"
        description="Lines of surrounding code sent with each AI request for context."
        theme={theme}
      >
        <Slider
          value={draft.ai.contextLines}
          min={50}
          max={500}
          step={50}
          onChange={v => patch('ai', 'contextLines', v)}
          theme={theme}
        />
      </SettingRow>

      <SettingRow
        label={
          <span>
            Inline Suggestions
            <ComingSoon theme={theme} />
          </span>
        }
        description="Show AI-powered code completions inline as you type."
        theme={theme}
      >
        <Toggle
          checked={draft.ai.inlineSuggestions}
          onChange={v => patch('ai', 'inlineSuggestions', v)}
          disabled
          theme={theme}
        />
      </SettingRow>

      <SettingRow
        label="Chat History"
        description="Controls how conversation history is retained between sessions."
        theme={theme}
      >
        <Select
          value={draft.ai.chatHistory}
          onChange={v => patch('ai', 'chatHistory', v)}
          theme={theme}
          options={[
            { value: 'session', label: 'Session only' },
            { value: 'persistent', label: 'Persistent' },
            { value: 'none', label: 'Disabled' },
          ]}
        />
      </SettingRow>
    </div>
  );
}
