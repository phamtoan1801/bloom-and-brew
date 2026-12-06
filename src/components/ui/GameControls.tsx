import type { ReactNode } from 'react';
import { audioManager } from '../../services/audioManager';

/**
 * Accessible, shadcn-inspired UI controls styled with Bloom & Brew semantic tokens.
 */
export function SectionHeader({
  title,
  subtitle,
  icon,
}: {
  title: string;
  subtitle?: string;
  icon?: ReactNode;
}) {
  return (
    <div className="mb-3 flex items-start gap-2.5">
      {icon && (
        <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#FAF1E6] text-[#4A3228]">
          {icon}
        </div>
      )}
      <div>
        <h3 className="font-serif text-base font-bold text-[#4A3228]">{title}</h3>
        {subtitle && <p className="text-xs text-[#7A5E4E]">{subtitle}</p>}
      </div>
    </div>
  );
}

export function SwitchControl({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => {
        audioManager.playClickPop();
        onChange(!checked);
      }}
      className="flex w-full items-center justify-between gap-3 rounded-2xl border border-[#E6D7C8] bg-white px-3.5 py-2.5 text-left transition hover:border-[#C89B7B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C95F73]"
    >
      <div className="min-w-0">
        <div className="text-xs font-bold text-[#4A3228]">{label}</div>
        {description && <div className="text-[11px] text-[#7A5E4E]">{description}</div>}
      </div>
      <span
        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
          checked ? 'bg-[#7A9E7E]' : 'bg-[#DDD0C2]'
        }`}
      >
        <span
          className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
            checked ? 'translate-x-6' : 'translate-x-1'
          }`}
        />
      </span>
    </button>
  );
}

export function RangeSlider({
  label,
  value,
  min,
  max,
  step,
  displayValue,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  displayValue: string;
  onChange: (val: number) => void;
}) {
  return (
    <div className="rounded-2xl border border-[#E6D7C8] bg-white px-3.5 py-2.5">
      <div className="mb-1.5 flex items-center justify-between">
        <span className="text-xs font-bold text-[#4A3228]">{label}</span>
        <span className="rounded-full bg-[#FAF1E6] px-2 py-0.5 text-[11px] font-bold tabular-nums text-[#8C6146]">
          {displayValue}
        </span>
      </div>
      <input
        type="range"
        aria-label={label}
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-[#EFE4D8] accent-[#C95F73]"
      />
    </div>
  );
}
