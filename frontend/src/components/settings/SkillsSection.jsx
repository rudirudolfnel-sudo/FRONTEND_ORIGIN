import { useState, useEffect } from 'react';
import { SectionHeading, SettingRow, TextInput, Toggle } from './Primitives';

export function SkillsSection({ draft, patchRoot, theme }) {
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState(null);
  const [skills, setSkills] = useState([]);
  const [hfSkills, setHfSkills] = useState([]);
  const [hfLoading, setHfLoading] = useState(false);
  const [hfError, setHfError] = useState(null);

  const skillsConfig = draft.skills ?? {
    enabled: false,
    apiUrl: 'http://localhost:3001/api/memory/skills',
    activeSkills: [],
  };

  const hfToken = draft.huggingface?.token;

  const updateSkillsConfig = (updates) =>
    patchRoot('skills', { ...skillsConfig, ...updates });

  const testConnection = async () => {
    setTesting(true);
    setTestResult(null);
    const startTime = Date.now();
    try {
      const res = await fetch(skillsConfig.apiUrl);
      const duration = Date.now() - startTime;
      if (res.ok) {
        const data = await res.json();
        setSkills(data.skills || []);
        setTestResult({ success: true, message: 'Connection successful', duration });
      } else {
        setTestResult({ success: false, message: 'Connection failed', duration });
      }
    } catch (err) {
      const duration = Date.now() - startTime;
      setTestResult({ success: false, message: err.message, duration });
    } finally {
      setTesting(false);
    }
  };

  const fetchHfSkills = async () => {
    try {
      const res = await fetch('/api/memory');
      if (!res.ok) return;
      const data = await res.json();
      // Convert skills map to array for display
      const skillsArray = Array.from(data.skills || []).map(([id, skill]) => ({
        id,
        name: skill.name || id,
        resourceId: skill.resourceId || id,
      }));
      setHfSkills(skillsArray);
      // Persist skills to localStorage
      localStorage.setItem('skills-list', JSON.stringify(skillsArray));
    } catch (err) {
      console.error('Error fetching HF skills:', err);
    }
  };

  useEffect(() => {
    // Load skills from localStorage on mount
    const savedSkills = localStorage.getItem('skills-list');
    if (savedSkills) {
      try {
        const parsedSkills = JSON.parse(savedSkills);
        setHfSkills(parsedSkills);
      } catch (e) {
        console.error('Failed to load saved skills:', e);
      }
    }
    // Fetch fresh skills
    fetchHfSkills();
  }, []);

  const toggleHfSkill = (skillId) => {
    const activeSkills = skillsConfig.activeSkills || [];
    const isActive = activeSkills.includes(skillId);
    const updated = isActive
      ? activeSkills.filter(id => id !== skillId)
      : [...activeSkills, skillId];
    updateSkillsConfig({ activeSkills: updated });
  };

  return (
    <div>
      <SectionHeading
        title="Skills"
        subtitle="Configure and manage AI skills for your agent."
        theme={theme}
      />

      <SettingRow
        label="Enable Skills"
        description="Enable skills and knowledge management."
        theme={theme}
      >
        <Toggle
          checked={skillsConfig.enabled}
          onChange={v => updateSkillsConfig({ enabled: v })}
          theme={theme}
        />
      </SettingRow>

      <SettingRow
        label="Skills API URL"
        description="URL of the Skills API endpoint."
        theme={theme}
      >
        <TextInput
          value={skillsConfig.apiUrl}
          onChange={v => updateSkillsConfig({ apiUrl: v })}
          theme={theme}
        />
      </SettingRow>

      <div style={{ padding: '16px 0' }}>
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            onClick={testConnection}
            disabled={testing}
            style={{
              padding: '8px 16px', fontSize: 11,
              background: theme.accent, color: '#fff',
              border: 'none', borderRadius: 6,
              cursor: testing ? 'not-allowed' : 'pointer',
              opacity: testing ? 0.5 : 1,
            }}
          >
            {testing ? 'Testing...' : 'Test Connection'}
          </button>
        </div>
        {testResult && (
          <div style={{
            marginTop: 12, padding: 8, borderRadius: 4,
            background: testResult.success ? 'rgba(34, 197, 94, 0.1)' : 'rgba(239, 68, 68, 0.1)',
            color: testResult.success ? '#22c55e' : '#ef4444',
            fontSize: 11,
          }}>
            {testResult.message} {testResult.duration > 0 && `(${testResult.duration}ms)`}
          </div>
        )}
      </div>

      {skills.length > 0 && (
        <div style={{ marginTop: 16 }}>
          <p className="text-xs font-medium mb-2" style={{ color: theme.textMuted }}>
            Available Skills ({skills.length})
          </p>
          <div className="space-y-1 max-h-60 overflow-y-auto">
            {skills.map((skill, i) => (
              <div
                key={i}
                className="px-3 py-2 rounded flex justify-between items-center"
                style={{ background: theme.inputBg, border: `1px solid ${theme.border}` }}
              >
                <div>
                  <p className="text-xs font-medium" style={{ color: theme.text }}>
                    {skill.name || skill.id}
                  </p>
                  <p className="text-xs" style={{ color: theme.textMuted }}>
                    {skill.description || 'No description'}
                  </p>
                </div>
                <button
                  onClick={() => {
                    console.log('Remove skill:', skill);
                  }}
                  style={{
                    padding: '4px 8px', fontSize: 10,
                    background: '#ef4444', color: '#fff',
                    border: 'none', borderRadius: 4,
                    cursor: 'pointer',
                  }}
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Hugging Face Skills */}
      <div style={{ marginTop: 24, paddingTop: 16, borderTop: `1px solid ${theme.border}` }}>
        <p className="text-xs font-medium mb-2" style={{ color: theme.text }}>
          Hugging Face Skills (Imported Models)
        </p>
        {hfSkills.length > 0 ? (
          <div className="space-y-1 max-h-60 overflow-y-auto">
            {hfSkills.map((skill, i) => {
              const isActive = (skillsConfig.activeSkills || []).includes(skill.id);
              return (
                <div
                  key={i}
                  className="px-3 py-2 rounded flex justify-between items-center"
                  style={{ 
                    background: isActive ? 'rgba(34, 197, 94, 0.1)' : theme.inputBg,
                    border: `1px solid ${isActive ? '#22c55e' : theme.border}`,
                  }}
                >
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p className="text-xs font-medium truncate" style={{ color: theme.text }}>
                      {skill.name || skill.resourceId}
                    </p>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginTop: 2 }}>
                      <div style={{
                        width: 6, height: 6, borderRadius: '50%',
                        background: '#22c55e',
                      }} />
                      <p className="text-xs" style={{ color: theme.textMuted }}>
                        Online
                      </p>
                    </div>
                  </div>
                  <Toggle
                    checked={isActive}
                    onChange={() => toggleHfSkill(skill.id)}
                    theme={theme}
                  />
                </div>
              );
            })}
          </div>
        ) : (
          <div style={{ fontSize: 11, color: theme.textMuted }}>
            Import models from Hugging Face panel to use as skills
          </div>
        )}
      </div>
    </div>
  );
}
