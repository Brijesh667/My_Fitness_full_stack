import type { ReactNode } from 'react';
import { Check, PersonStanding } from 'lucide-react';
import { Logo } from '@/components/logo';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Input } from '@/components/ui/input';
import { GradientButton } from '@/components/ui/gradient-button';
import { cn } from '@/lib/utils';
import type { SnapshotRow, SnapshotTone } from '../types';

// ---------------------------------------------------------------------------
// Wizard shell
// ---------------------------------------------------------------------------

export function WizardShell({
  stepLabel,
  progress,
  onSaveExit,
  children
}: {
  stepLabel: string;
  progress: number;
  onSaveExit: () => void;
  children: ReactNode;
}) {
  return (
    <div className="plan-theme min-h-[100dvh] bg-[#060607] text-[#f7f2e8]">
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#060607]/90 backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Logo to="/journeys" className="shrink-0" />

          <div className="order-3 w-full sm:order-none sm:flex-1 sm:px-8">
            <p className="text-xs font-medium text-white/50">{stepLabel}</p>
            <Progress
              value={progress}
              label="Onboarding progress"
              className="mt-1.5 h-1.5 bg-white/10"
            />
          </div>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onSaveExit}
            className="rounded-full text-white/60 hover:bg-white/[0.06] hover:text-white"
          >
            Save &amp; exit
          </Button>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-8">{children}</main>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Snapshot panel
// ---------------------------------------------------------------------------

function worstTone(rows: SnapshotRow[]): SnapshotTone {
  if (rows.some((row) => row.tone === 'danger')) return 'danger';
  if (rows.some((row) => row.tone === 'warning')) return 'warning';
  if (rows.some((row) => row.tone === 'success')) return 'success';
  return 'default';
}

const SNAPSHOT_TONE: Record<SnapshotTone, string> = {
  default: 'border-white/10 bg-[linear-gradient(160deg,rgba(225,29,46,0.16),rgba(10,10,12,0.2))] text-white/55',
  success: 'border-success/30 bg-[linear-gradient(160deg,rgba(34,197,94,0.22),rgba(10,10,12,0.2))] text-success',
  warning: 'border-warning/30 bg-[linear-gradient(160deg,rgba(245,158,11,0.22),rgba(10,10,12,0.2))] text-warning',
  danger: 'border-destructive/35 bg-[linear-gradient(160deg,rgba(239,68,68,0.25),rgba(10,10,12,0.2))] text-destructive'
};

const ROW_TONE: Record<SnapshotTone, string> = {
  default: 'text-[#f7f2e8]',
  success: 'text-success',
  warning: 'text-warning',
  danger: 'text-destructive'
};

export function SnapshotPanel({
  rows,
  className
}: {
  rows: SnapshotRow[];
  className?: string;
}) {
  const tone = worstTone(rows);
  return (
    <div
      className={cn(
        'rounded-3xl border border-white/10 bg-[#0a0a0c] p-5 sm:p-6',
        className
      )}
      aria-live="polite"
    >
      <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-white/35">
        Your snapshot
      </p>

      <div
        className={cn(
          'mt-4 flex h-28 items-end justify-center overflow-hidden rounded-2xl border',
          SNAPSHOT_TONE[tone]
        )}
        aria-hidden="true"
      >
        <PersonStanding className="h-24 w-24 translate-y-1 opacity-90" strokeWidth={1.4} />
      </div>

      <dl className="mt-5 space-y-3">
        {rows.map((row) => (
          <div key={row.label} className="border-b border-white/5 pb-3 last:border-b-0 last:pb-0">
            <dt className="text-[10px] font-medium uppercase tracking-[0.14em] text-white/35">
              {row.label}
            </dt>
            <dd className={cn('mt-1 text-sm font-medium leading-snug', ROW_TONE[row.tone ?? 'default'])}>
              {row.value}
            </dd>
          </div>
        ))}
      </dl>

      <p className="mt-5 text-[11px] leading-relaxed text-white/30">
        Estimates only. Not a guarantee. Illustration only — results vary.
      </p>
    </div>
  );
}

export function SnapshotCollapsible({ rows }: { rows: SnapshotRow[] }) {
  return (
    <details className="group rounded-2xl border border-white/10 bg-white/[0.02]">
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 rounded-2xl px-4 py-3 text-sm font-medium text-white/65">
        <span>Your snapshot</span>
        <span aria-hidden="true" className="text-white/35 transition-transform group-open:rotate-180">
          ▾
        </span>
      </summary>
      <dl className="space-y-2.5 border-t border-white/5 px-4 pb-4 pt-3">
        {rows.map((row) => (
          <div key={row.label}>
            <dt className="text-[10px] font-medium uppercase tracking-[0.14em] text-white/35">
              {row.label}
            </dt>
            <dd className={cn('mt-0.5 text-sm font-medium', ROW_TONE[row.tone ?? 'default'])}>
              {row.value}
            </dd>
          </div>
        ))}
      </dl>
    </details>
  );
}

// ---------------------------------------------------------------------------
// Step layout (question card + snapshot)
// ---------------------------------------------------------------------------

export function WizardStepLayout({
  title,
  helper,
  why,
  error,
  snapshot,
  children,
  onBack,
  onContinue,
  continueLabel = 'Continue',
  continueDisabled = false,
  backDisabled = false
}: {
  title: string;
  helper?: string;
  why?: string;
  error?: string | null;
  snapshot: SnapshotRow[];
  children: ReactNode;
  onBack: () => void;
  onContinue: () => void;
  continueLabel?: string;
  continueDisabled?: boolean;
  backDisabled?: boolean;
}) {
  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:items-start">
      <section className="rounded-3xl border border-white/10 bg-[#0a0a0c] p-5 sm:p-7">
        <h1 className="font-display text-3xl font-extrabold leading-[0.95] tracking-[-0.01em] sm:text-4xl">
          {title}
        </h1>
        {helper ? (
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-white/50">{helper}</p>
        ) : null}
        {why ? (
          <p className="mt-2 max-w-xl text-xs leading-relaxed text-white/35">
            <span className="font-medium text-white/55">Why we ask?</span> {why}
          </p>
        ) : null}

        <div className="mt-6 space-y-5">{children}</div>

        {error ? (
          <p
            role="alert"
            className="mt-4 rounded-xl border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive"
          >
            {error}
          </p>
        ) : null}

        <div className="mt-7 flex flex-col-reverse gap-2 border-t border-white/10 pt-5 sm:flex-row sm:items-center sm:justify-between">
          <Button
            type="button"
            variant="ghost"
            onClick={onBack}
            disabled={backDisabled}
            className="rounded-full text-white/55 hover:bg-white/[0.06] hover:text-white"
          >
            Back
          </Button>
          <GradientButton
            type="button"
            onClick={onContinue}
            disabled={continueDisabled}
            className="w-full sm:w-auto"
          >
            {continueLabel}
          </GradientButton>
        </div>

        <div className="mt-4 lg:hidden">
          <SnapshotCollapsible rows={snapshot} />
        </div>
      </section>

      <aside className="hidden lg:sticky lg:top-24 lg:block">
        <SnapshotPanel rows={snapshot} />
      </aside>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Input primitives
// ---------------------------------------------------------------------------

export function ChoiceCards<T extends string>({
  options,
  value,
  onChange,
  columns = 2
}: {
  options: { value: T; label: string; description?: string }[];
  value?: T;
  onChange: (value: T) => void;
  columns?: 1 | 2 | 3;
}) {
  return (
    <div
      role="group"
      className={cn(
        'grid gap-2.5',
        columns === 2 && 'sm:grid-cols-2',
        columns === 3 && 'sm:grid-cols-3'
      )}
    >
      {options.map((option) => {
        const selected = value === option.value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={selected}
            onClick={() => onChange(option.value)}
            className={cn(
              'rounded-2xl border p-4 text-left transition-colors',
              selected
                ? 'border-[#e11d2e]/60 bg-[#e11d2e]/10 text-[#f7f2e8]'
                : 'border-white/10 bg-white/[0.02] text-white/65 hover:border-white/20 hover:bg-white/[0.04]'
            )}
          >
            <span className="block text-sm font-semibold">{option.label}</span>
            {option.description ? (
              <span className="mt-1 block text-xs leading-relaxed text-white/40">
                {option.description}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}

export function ChipSelect({
  options,
  selected,
  onToggle,
  tone = 'default',
  label
}: {
  options: { value: string; label: string }[];
  selected: string[];
  onToggle: (value: string) => void;
  tone?: 'default' | 'danger';
  label?: string;
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((option) => {
        const active = selected.includes(option.value);
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={active}
            onClick={() => onToggle(option.value)}
            className={cn(
              'min-h-10 rounded-full border px-4 text-sm font-medium transition-colors',
              active
                ? tone === 'danger'
                  ? 'border-destructive/50 bg-destructive/15 text-destructive'
                  : 'border-[#e11d2e]/50 bg-[#e11d2e]/15 text-[#e11d2e]'
                : 'border-white/12 bg-white/[0.02] text-white/55 hover:border-white/25 hover:text-white'
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

export function YesNoToggle({
  value,
  onChange,
  yesLabel = 'Yes',
  noLabel = 'No'
}: {
  value?: 'yes' | 'no';
  onChange: (value: 'yes' | 'no') => void;
  yesLabel?: string;
  noLabel?: string;
}) {
  return (
    <div role="group" className="flex gap-2">
      {(
        [
          ['yes', yesLabel],
          ['no', noLabel]
        ] as const
      ).map(([optionValue, label]) => {
        const active = value === optionValue;
        return (
          <button
            key={optionValue}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(optionValue)}
            className={cn(
              'min-h-11 flex-1 rounded-xl border px-4 text-sm font-medium transition-colors sm:flex-none sm:px-6',
              active
                ? 'border-[#e11d2e]/60 bg-[#e11d2e]/12 text-[#f7f2e8]'
                : 'border-white/12 bg-white/[0.02] text-white/55 hover:border-white/25 hover:text-white'
            )}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}

export function ScaleButtons({
  value,
  onChange,
  min = 1,
  max = 5,
  lowLabel,
  highLabel
}: {
  value?: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  lowLabel?: string;
  highLabel?: string;
}) {
  const options = Array.from({ length: max - min + 1 }, (_, index) => min + index);
  return (
    <div>
      <div role="group" className="flex flex-wrap gap-2">
        {options.map((option) => {
          const active = value === option;
          return (
            <button
              key={option}
              type="button"
              aria-pressed={active}
              onClick={() => onChange(option)}
              className={cn(
                'grid size-11 place-items-center rounded-full border text-sm font-semibold transition-colors',
                active
                  ? 'border-[#e11d2e] bg-[#e11d2e] text-white'
                  : 'border-white/12 bg-white/[0.02] text-white/55 hover:border-white/25 hover:text-white'
              )}
            >
              {option}
            </button>
          );
        })}
      </div>
      {lowLabel || highLabel ? (
        <div className="mt-1.5 flex justify-between text-[10px] uppercase tracking-[0.12em] text-white/30">
          <span>{lowLabel}</span>
          <span>{highLabel}</span>
        </div>
      ) : null}
    </div>
  );
}

export function WizardField({
  id,
  label,
  hint,
  children,
  className
}: {
  id?: string;
  label: string;
  hint?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('space-y-1.5', className)}>
      <label htmlFor={id} className="block text-sm font-medium text-white/75">
        {label}
      </label>
      {children}
      {hint ? <p className="text-xs leading-relaxed text-white/35">{hint}</p> : null}
    </div>
  );
}

const WIZARD_INPUT_CLASS =
  'h-12 rounded-xl border-white/12 bg-white/[0.03] px-4 text-[#f7f2e8] placeholder:text-white/25 focus-visible:border-[#e11d2e] focus-visible:ring-[#e11d2e]/30';

export function WizardNumberInput({
  id,
  value,
  onChange,
  placeholder,
  min,
  max,
  step,
  ariaLabel
}: {
  id?: string;
  value?: number;
  onChange: (value: number | undefined) => void;
  placeholder?: string;
  min?: number;
  max?: number;
  step?: number;
  ariaLabel?: string;
}) {
  return (
    <Input
      id={id}
      type="number"
      inputMode="decimal"
      aria-label={ariaLabel}
      min={min}
      max={max}
      step={step}
      placeholder={placeholder}
      value={value ?? ''}
      onChange={(event) => {
        const raw = event.target.value;
        onChange(raw === '' ? undefined : Number(raw));
      }}
      className={WIZARD_INPUT_CLASS}
    />
  );
}

export function WizardTextInput({
  id,
  value,
  onChange,
  placeholder,
  maxLength,
  ariaLabel
}: {
  id?: string;
  value?: string;
  onChange: (value: string) => void;
  placeholder?: string;
  maxLength?: number;
  ariaLabel?: string;
}) {
  return (
    <Input
      id={id}
      aria-label={ariaLabel}
      value={value ?? ''}
      maxLength={maxLength}
      placeholder={placeholder}
      onChange={(event) => onChange(event.target.value)}
      className={WIZARD_INPUT_CLASS}
    />
  );
}

export function InlineNote({
  tone = 'default',
  children
}: {
  tone?: 'default' | 'warning' | 'danger' | 'success';
  children: ReactNode;
}) {
  const tones: Record<NonNullable<typeof tone>, string> = {
    default: 'border-white/10 bg-white/[0.03] text-white/55',
    warning: 'border-warning/30 bg-warning/10 text-warning',
    danger: 'border-destructive/30 bg-destructive/10 text-destructive',
    success: 'border-success/30 bg-success/10 text-success'
  };
  return (
    <div className={cn('rounded-xl border px-3.5 py-2.5 text-xs leading-relaxed', tones[tone])}>
      {children}
    </div>
  );
}

export function ConsentCheckbox({
  checked,
  onChange,
  children
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  children: ReactNode;
}) {
  return (
    <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-white/10 bg-white/[0.02] p-3.5 text-xs leading-relaxed text-white/55">
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="mt-0.5 size-4 shrink-0 accent-[#e11d2e]"
      />
      <span>{children}</span>
    </label>
  );
}

export function CheckItem({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-success">
      <Check className="size-3.5" aria-hidden="true" />
      {children}
    </span>
  );
}
