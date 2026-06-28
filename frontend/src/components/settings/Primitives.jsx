// Primitive UI components for settings panel
import React, { memo } from 'react';

export const SettingRow = memo(function SettingRow({ label, description, children, theme }) {
  return (
    <div
      className="flex items-start justify-between py-3 border-b"
      style={{ borderColor: theme.border }}
    >
      <div className="flex-1 pr-6">
        <p className="text-sm font-medium" style={{ color: theme.text }}>{label}</p>
        {description && (
          <p className="text-xs mt-0.5" style={{ color: theme.textMuted }}>{description}</p>
        )}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
});

export const Toggle = memo(function Toggle({ checked, onChange, disabled = false, theme }) {
  return (
    <div
      className={`toggle-switch ${checked ? 'on' : ''} ${disabled ? 'opacity-40 cursor-not-allowed' : ''}`}
      style={{ background: checked ? theme.accent : theme.border }}
      onClick={() => !disabled && onChange(!checked)}
    />
  );
});

export const Select = memo(function Select({ value, onChange, options, theme }) {
  return (
    <select
      value={value}
      onChange={e => onChange(e.target.value)}
      className="rounded px-2 py-1 text-xs border focus:outline-none"
      style={{
        background: theme.inputBg,
        color: theme.text,
        borderColor: theme.border,
        minWidth: 140,
      }}
    >
      {options.map(o => (
        <option key={o.value} value={o.value}>{o.label}</option>
      ))}
    </select>
  );
});

export const NumberInput = memo(function NumberInput({ value, min, max, step = 1, onChange, theme }) {
  return (
    <input
      type="number"
      value={value}
      min={min}
      max={max}
      step={step}
      onChange={e => onChange(Number(e.target.value))}
      className="rounded px-2 py-1 text-xs border focus:outline-none settings-input"
      style={{
        background: theme.inputBg,
        color: theme.text,
        borderColor: theme.border,
        width: 90,
      }}
    />
  );
});

export const TextInput = memo(function TextInput({ value, onChange, placeholder, type = 'text', theme, wide = false }) {
  return (
    <input
      type={type}
      value={value}
      placeholder={placeholder}
      onChange={e => onChange(e.target.value)}
      className="rounded px-2 py-1.5 text-xs border focus:outline-none settings-input"
      style={{
        background: theme.inputBg,
        color: theme.text,
        borderColor: theme.border,
        width: wide ? 280 : 200,
      }}
    />
  );
});

export const Slider = memo(function Slider({ value, min, max, step = 1, onChange, theme }) {
  return (
    <div className="flex items-center gap-3">
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={e => onChange(Number(e.target.value))}
        className="flex-1 h-1.5 rounded-full appearance-none cursor-pointer"
        style={{
          '--accent': theme.accent,
          '--accent-glow': theme.accentDim,
          width: 140,
        }}
      />
      <span
        className="text-xs font-mono tabular-nums"
        style={{ color: theme.accent, minWidth: 36, textAlign: 'right' }}
      >
        {value}
      </span>
    </div>
  );
});

export const SectionHeading = memo(function SectionHeading({ title, subtitle, theme }) {
  return (
    <div className="mb-6">
      <h2 className="text-base font-semibold" style={{ color: theme.text }}>{title}</h2>
      {subtitle && (
        <p className="text-xs mt-1" style={{ color: theme.textMuted }}>{subtitle}</p>
      )}
    </div>
  );
});

export const ComingSoon = memo(function ComingSoon({ theme }) {
  return (
    <span
      className="ml-2 inline-block px-1.5 py-0.5 rounded text-xs font-medium align-middle"
      style={{ background: theme.warningBg, color: theme.warning }}
    >
      Coming soon
    </span>
  );
});
