import { useState, type ReactNode } from 'react';
import { Check, Circle, Dot, Lock, type LucideIcon } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import type { CheckinSuggestion, JourneyStatus, TriageResult } from '../types';

export function JourneyHero({
  eyebrow,
  title,
  accent,
  description,
  right
}: {
  eyebrow: string;
  title: string;
  accent?: string;
  description?: string;
  right?: ReactNode;
}) {
  return (
    <section className="relative isolate overflow-hidden rounded-3xl border border-white/10 bg-[#0a0a0c] p-5 sm:p-7">
      <div
        className="pointer-events-none absolute -right-24 -top-24 size-72 rounded-full bg-[#e11d2e]/10 blur-[110px]"
        aria-hidden="true"
      />
      <div className="relative flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0">
          <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-white/35">
            {eyebrow}
          </p>
          <h1 className="mt-2 font-display text-[clamp(2.4rem,4.6vw,3.6rem)] font-extrabold leading-[0.9] tracking-[-0.015em] text-[#f7f2e8]">
            {title}
            {accent ? <span className="mt-0.5 block italic text-[#e11d2e]">{accent}</span> : null}
          </h1>
          {description ? (
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-white/45">{description}</p>
          ) : null}
        </div>
        {right ? <div className="flex flex-wrap items-center gap-2 lg:justify-end">{right}</div> : null}
      </div>
    </section>
  );
}

export function StatusPill({
  triage,
  status
}: {
  triage?: TriageResult;
  status?: JourneyStatus;
}) {
  if (status === 'completed') return <Badge variant="success">Journey complete</Badge>;
  if (triage?.level === 'red') return <Badge variant="destructive">Urgent care needed</Badge>;
  if (triage?.level === 'yellow') return <Badge variant="warning">Clinician review pending</Badge>;
  return <Badge variant="success">Green · On track</Badge>;
}

export function DashboardCard({
  title,
  icon: Icon,
  children,
  action,
  className
}: {
  title: string;
  icon?: LucideIcon;
  children: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <article
      className={cn(
        'flex h-full flex-col rounded-2xl border border-white/10 bg-[#0a0a0c] p-5 transition-colors hover:border-white/15',
        className
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2">
          {Icon ? <Icon className="size-4 shrink-0 text-[#e11d2e]" aria-hidden="true" /> : null}
          <h2 className="text-sm font-semibold text-[#f7f2e8]">{title}</h2>
        </div>
        {action}
      </div>
      <div className="mt-3 flex flex-1 flex-col text-sm text-white/60">{children}</div>
    </article>
  );
}

export function TimelineChips({
  week,
  completedWeeks
}: {
  week: number;
  completedWeeks: number[];
}) {
  const labels = ['Week 1', 'Week 2', 'Week 3'];
  return (
    <div className="flex flex-wrap items-center gap-1.5" aria-label="3-week journey timeline">
      {labels.map((label, index) => {
        const weekNumber = index + 1;
        const done = completedWeeks.includes(weekNumber) || weekNumber < week;
        const current = weekNumber === week && !done;
        return (
          <span
            key={label}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-medium',
              done
                ? 'border-success/30 bg-success/10 text-success'
                : current
                  ? 'border-[#e11d2e]/40 bg-[#e11d2e]/10 text-[#e11d2e]'
                  : 'border-white/10 bg-white/[0.02] text-white/35'
            )}
          >
            {done ? (
              <Check className="size-3" aria-hidden="true" />
            ) : current ? (
              <Dot className="size-4" aria-hidden="true" />
            ) : (
              <Circle className="size-2.5" aria-hidden="true" />
            )}
            {label}
          </span>
        );
      })}
    </div>
  );
}

export function Checklist({ items }: { items: string[] }) {
  const [done, setDone] = useState<Record<string, boolean>>({});
  return (
    <ul className="space-y-2">
      {items.map((item) => {
        const checked = Boolean(done[item]);
        return (
          <li key={item}>
            <button
              type="button"
              role="checkbox"
              aria-checked={checked}
              onClick={() => setDone((current) => ({ ...current, [item]: !current[item] }))}
              className={cn(
                'flex min-h-10 w-full items-center gap-2.5 rounded-xl border px-3 py-2 text-left text-xs transition-colors',
                checked
                  ? 'border-success/30 bg-success/[0.08] text-white/50 line-through'
                  : 'border-white/10 bg-white/[0.02] text-white/70 hover:border-white/20'
              )}
            >
              <span
                className={cn(
                  'grid size-4 shrink-0 place-items-center rounded-md border',
                  checked
                    ? 'border-success bg-success text-[#0a0a0c]'
                    : 'border-white/25 bg-transparent'
                )}
                aria-hidden="true"
              >
                {checked ? <Check className="size-3" strokeWidth={3} /> : null}
              </span>
              {item}
            </button>
          </li>
        );
      })}
    </ul>
  );
}

export function LockedWhen({ locked, children }: { locked: boolean; children: ReactNode }) {
  return (
    <div className={cn('relative', locked && 'select-none opacity-45')} aria-disabled={locked}>
      {locked ? (
        <div className="mb-2 inline-flex items-center gap-1.5 text-[11px] font-medium text-warning">
          <Lock className="size-3.5" aria-hidden="true" /> Plan locked until clinician review
        </div>
      ) : null}
      <div className={cn(locked && 'pointer-events-none')}>{children}</div>
    </div>
  );
}

const KIND_LABEL: Record<CheckinSuggestion['kind'], string> = {
  add: 'ADD',
  swap: 'SWAP',
  habit: 'HABIT'
};

export function SuggestionsList({
  suggestions,
  acceptedIds = [],
  compact = false
}: {
  suggestions: CheckinSuggestion[];
  acceptedIds?: string[];
  compact?: boolean;
}) {
  return (
    <ul className="space-y-2">
      {suggestions.map((suggestion) => {
        const accepted = acceptedIds.includes(suggestion.id);
        return (
          <li
            key={suggestion.id}
            className={cn(
              'rounded-xl border p-3',
              accepted ? 'border-success/30 bg-success/[0.07]' : 'border-white/10 bg-white/[0.02]'
            )}
          >
            <div className="flex items-center gap-2">
              <span className="rounded-full border border-[#e11d2e]/30 bg-[#e11d2e]/10 px-2 py-0.5 text-[9px] font-semibold tracking-[0.12em] text-[#e11d2e]">
                {KIND_LABEL[suggestion.kind]}
              </span>
              <p className="text-xs font-medium text-[#f7f2e8]">{suggestion.title}</p>
            </div>
            {!compact ? (
              <p className="mt-1.5 text-[11px] leading-relaxed text-white/40">{suggestion.why}</p>
            ) : null}
            {accepted ? (
              <p className="mt-1.5 inline-flex items-center gap-1 text-[10px] font-medium text-success">
                <Check className="size-3" aria-hidden="true" /> I&apos;ll do it
              </p>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}
