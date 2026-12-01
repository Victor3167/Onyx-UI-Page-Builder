import React from 'react';

export const GRANULAR_RADIUS_PRESETS = [
  { label: 'Reto', value: '0px' },
  { label: '4px', value: '4px' },
  { label: '8px', value: '8px' },
  { label: '12px', value: '12px' },
  { label: '16px', value: '16px' },
  { label: 'Pill', value: '9999px' },
] as const;

export interface RadiusPickerControlProps {
  label: string;
  description?: string;
  value: string | undefined;
  onChange: (nextValue: string) => void;
  allowInherit?: boolean;
  inheritLabel?: string;
  compact?: boolean;
}

export const RadiusPickerControl = ({
  label,
  description,
  value,
  onChange,
  allowInherit = false,
  inheritLabel = 'Herdar do tema',
  compact = false,
}: RadiusPickerControlProps) => {
  const normalizedValue = typeof value === 'string' ? value.trim() : '';
  const isInheriting = allowInherit && normalizedValue === '';

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2">
        <label
          className={compact ? 'text-xs font-medium' : 'text-xs font-semibold'}
          style={{
            color: compact
              ? 'var(--studio-text-secondary)'
              : 'var(--studio-text-primary)',
          }}
        >
          {label}
        </label>
        <div className="flex items-center gap-1.5">
          {allowInherit && (
            <button
              type="button"
              onClick={() => onChange('')}
              className="px-1.5 py-0.5 rounded text-[10px] font-semibold border transition-colors cursor-pointer"
              style={
                isInheriting
                  ? {
                      backgroundColor: 'var(--studio-accent-soft)',
                      borderColor: 'var(--studio-accent)',
                      color: 'var(--studio-accent-text)',
                    }
                  : {
                      backgroundColor: 'var(--studio-surface)',
                      borderColor: 'var(--studio-border)',
                      color: 'var(--studio-text-secondary)',
                    }
              }
            >
              {inheritLabel}
            </button>
          )}
          <span
            className="text-[10px] font-mono px-1.5 py-0.5 rounded min-w-[44px] text-center"
            style={{
              backgroundColor: 'var(--studio-surface-subtle)',
              color: 'var(--studio-text-secondary)',
            }}
          >
            {isInheriting ? 'Herdado' : normalizedValue || '0px'}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-1">
        {GRANULAR_RADIUS_PRESETS.map((preset) => {
          const isActive = !isInheriting && normalizedValue === preset.value;
          return (
            <button
              key={`${label}-${preset.value}`}
              type="button"
              onClick={() => onChange(preset.value)}
              className="py-1 px-1.5 rounded-lg border text-[11px] font-medium transition-colors cursor-pointer"
              style={
                isActive
                  ? {
                      backgroundColor: 'var(--studio-accent-soft)',
                      borderColor: 'var(--studio-accent)',
                      color: 'var(--studio-accent-text)',
                    }
                  : {
                      backgroundColor: 'var(--studio-surface)',
                      borderColor: 'var(--studio-border)',
                      color: 'var(--studio-text-secondary)',
                    }
              }
            >
              {preset.label}
            </button>
          );
        })}
      </div>

      <div className="flex items-center gap-2">
        <input
          type="text"
          value={normalizedValue}
          placeholder={allowInherit ? 'Herdado (ex: 8px, 16px, 9999px)' : 'Ex: 10px'}
          onChange={(e) => onChange(e.target.value)}
          className="w-full px-2.5 py-1.5 rounded-lg border text-[11px] font-mono focus:outline-none focus:ring-2 focus:ring-[#16A34A]/40"
          style={{
            backgroundColor: 'var(--studio-surface)',
            borderColor: 'var(--studio-border)',
            color: 'var(--studio-text-primary)',
          }}
        />
      </div>

      {description && (
        <p className="text-[11px] leading-snug" style={{ color: 'var(--studio-text-muted)' }}>
          {description}
        </p>
      )}
    </div>
  );
};
