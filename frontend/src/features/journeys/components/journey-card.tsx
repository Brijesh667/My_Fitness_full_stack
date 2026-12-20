import { ArrowRight, ArrowUp, Check, Dumbbell, Flame, Home, type LucideIcon } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { JOURNEY_META } from '../config';
import type { JourneyStatus, JourneyType } from '../types';

export const JOURNEY_ICONS: Record<JourneyType, LucideIcon> = {
  gym: Dumbbell,
  'weight-loss': Flame,
  'weight-gain': ArrowUp,
  home: Home
};

const STATUS_LABEL: Record<JourneyStatus, string> = {
  in_progress: 'Active',
  review_needed: 'Clinician review',
  completed: 'Done'
};

export function JourneyCard({
  type,
  active = false,
  activeStatus = 'in_progress',
  onSelect,
  className
}: {
  type: JourneyType;
  active?: boolean;
  activeStatus?: JourneyStatus;
  onSelect: () => void;
  className?: string;
}) {
  const meta = JOURNEY_META[type];
  const Icon = JOURNEY_ICONS[type];
  const inProgress = active && activeStatus === 'in_progress';
  const reviewNeeded = active && activeStatus === 'review_needed';
  const completed = active && activeStatus === 'completed';

  return (
    <article
      onClick={onSelect}
      className={cn(
        'group relative flex h-full cursor-pointer flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#0a0a0c] p-5 transition-all duration-200 hover:-translate-y-1 hover:border-[#e11d2e]/45 hover:bg-[#121214] hover:shadow-[0_22px_50px_-28px_rgba(225,29,46,0.75)]',
        active && 'border-[#e11d2e]/35',
        className
      )}
    >
      <div
        className="pointer-events-none absolute -right-16 -top-16 size-40 rounded-full bg-[#e11d2e]/10 blur-3xl transition-opacity duration-200 group-hover:opacity-100"
        aria-hidden="true"
      />

      <div className="relative flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl border border-[#e11d2e]/25 bg-[#e11d2e]/10 text-[#e11d2e]">
            <Icon className="size-5" aria-hidden="true" />
          </span>
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/40">
            {meta.eyebrow}
          </p>
        </div>

        {active ? (
          <Badge
            variant="outline"
            className={cn(
              'shrink-0 gap-1.5 border-transparent text-[10px] uppercase tracking-[0.1em]',
              inProgress ? 'bg-[#e11d2e] text-white' : null,
              reviewNeeded ? 'bg-warning/15 text-warning' : null,
              completed ? 'bg-success/15 text-success' : null
            )}
          >
            {inProgress ? (
              <span className="size-1.5 rounded-full bg-white" aria-hidden="true" />
            ) : completed ? (
              <Check className="size-3" aria-hidden="true" />
            ) : null}
            {STATUS_LABEL[activeStatus]}
          </Badge>
        ) : null}
      </div>

      <h3 className="relative mt-4 font-display text-2xl font-bold leading-tight text-[#f7f2e8]">
        {meta.label}
      </h3>
      <p className="relative mt-1 text-sm leading-relaxed text-white/50">{meta.tagline}</p>

      <ul className="relative mt-3 space-y-1.5">
        {meta.bullets.map((bullet) => (
          <li key={bullet} className="flex items-start gap-2 text-xs leading-relaxed text-white/55">
            <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-[#e11d2e]" aria-hidden="true" />
            {bullet}
          </li>
        ))}
      </ul>

      <p className="relative mt-4 text-[11px] text-white/35">Duration: {meta.duration}</p>

      <button
        type="button"
        onClick={(event) => {
          event.stopPropagation();
          onSelect();
        }}
        className="relative mt-4 inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[#e11d2e] px-4 text-sm font-semibold text-white shadow-[0_14px_30px_-14px_rgba(225,29,46,0.85)] transition-colors hover:bg-[#f12a3d] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
      >
        {active && !completed ? 'Continue' : meta.startLabel}
        <ArrowRight className="size-4" aria-hidden="true" />
      </button>
    </article>
  );
}
