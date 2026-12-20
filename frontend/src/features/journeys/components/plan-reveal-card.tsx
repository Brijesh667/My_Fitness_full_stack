import { CheckCircle2, Clock, Flame, Sparkles, Target, UtensilsCrossed } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { GradientButton } from '@/components/ui/gradient-button';
import { JOURNEY_META } from '../config';
import type { JourneyPlan, JourneyType, MilestonePoint, TriageResult } from '../types';
import { ConsentCheckbox, InlineNote } from './wizard-shell';

function MilestoneGraph({ milestones }: { milestones: MilestonePoint[] }) {
  if (milestones.length < 2) return null;
  const weights = milestones.map((point) => point.weightKg);
  const minWeight = Math.min(...weights) - 0.4;
  const maxWeight = Math.max(...weights) + 0.4;
  const totalWeeks = Math.max(1, milestones[milestones.length - 1].week);
  const width = 360;
  const height = 104;
  const padX = 34;
  const padY = 16;
  const coords = milestones.map((point) => {
    const x = padX + (point.week / totalWeeks) * (width - padX * 2);
    const y = padY + (1 - (point.weightKg - minWeight) / (maxWeight - minWeight)) * (height - padY * 2);
    return { x, y, point };
  });
  const path = coords.map((coord) => `${coord.x.toFixed(1)},${coord.y.toFixed(1)}`).join(' ');
  return (
    <div>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-auto w-full overflow-visible"
        role="img"
        aria-label="Milestone graph"
      >
        <defs>
          <linearGradient id="milestoneFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#e11d2e" stopOpacity="0.3" />
            <stop offset="100%" stopColor="#e11d2e" stopOpacity="0" />
          </linearGradient>
        </defs>
        <polygon
          points={`${coords[0].x},${height - padY} ${path} ${coords[coords.length - 1].x},${height - padY}`}
          fill="url(#milestoneFill)"
        />
        <polyline
          points={path}
          fill="none"
          stroke="#e11d2e"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {coords.map((coord) => (
          <circle
            key={coord.point.label}
            cx={coord.x}
            cy={coord.y}
            r="4.5"
            fill="#0a0a0c"
            stroke="#e11d2e"
            strokeWidth="2.5"
          />
        ))}
      </svg>
      <div className="mt-1 grid grid-cols-3 gap-2 text-center">
        {milestones.map((point) => (
          <div key={point.label}>
            <p className="text-[10px] uppercase tracking-[0.12em] text-white/35">{point.label}</p>
            <p className="mt-0.5 font-display text-base font-bold text-[#f7f2e8]">
              {point.weightKg} kg
            </p>
            <p className="text-[10px] text-white/35">
              {point.week === 0 ? 'Now' : `Week ${point.week}`}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function PlanRevealCard({
  type,
  plan,
  triage,
  consent,
  onConsentChange,
  onStart,
  onEditAnswers,
  pending = false,
  startLabel
}: {
  type: JourneyType;
  plan: JourneyPlan;
  triage: TriageResult;
  consent: boolean;
  onConsentChange: (checked: boolean) => void;
  onStart: () => void;
  onEditAnswers: () => void;
  pending?: boolean;
  startLabel?: string;
}) {
  const meta = JOURNEY_META[type];
  const buttonLabel =
    startLabel ??
    (type === 'weight-loss' || type === 'weight-gain' ? 'Start 3-week journey' : 'Start journey');

  return (
    <div className="mx-auto w-full max-w-3xl space-y-4">
      <section className="relative isolate overflow-hidden rounded-3xl border border-white/10 bg-[#0a0a0c] p-5 sm:p-7">
        <div
          className="pointer-events-none absolute -right-24 -top-24 size-72 rounded-full bg-[#e11d2e]/10 blur-[110px]"
          aria-hidden="true"
        />
        <div className="relative">
          <div className="flex items-center gap-2 text-success">
            <CheckCircle2 className="size-5" aria-hidden="true" />
            <span className="text-xs font-semibold uppercase tracking-[0.2em]">
              Your plan is ready
            </span>
          </div>
          <h1 className="mt-3 font-display text-3xl font-extrabold leading-[0.95] sm:text-4xl">
            {plan.title}
          </h1>
          <p className="mt-2 flex flex-wrap items-center gap-2 text-sm text-white/50">
            <Badge variant="muted">{meta.label}</Badge>
            <span>{plan.durationLabel}</span>
          </p>

          {plan.overallGoal ? (
            <div className="mt-5 flex flex-wrap items-center gap-2">
              <span className="rounded-full border border-[#e11d2e]/30 bg-[#e11d2e]/10 px-3 py-1 text-xs font-medium text-[#e11d2e]">
                {plan.overallGoal}
              </span>
              {plan.safeRate ? (
                <span className="rounded-full border border-white/10 bg-white/[0.02] px-3 py-1 text-xs text-white/55">
                  Safe rate: {plan.safeRate}
                </span>
              ) : null}
              {plan.milestoneLabel ? (
                <span className="rounded-full border border-success/30 bg-success/10 px-3 py-1 text-xs font-medium text-success">
                  3-week milestone: {plan.milestoneLabel}
                </span>
              ) : null}
            </div>
          ) : (
            <div className="mt-5 flex flex-wrap items-center gap-2">
              {plan.splitLabel ? (
                <span className="rounded-full border border-[#e11d2e]/30 bg-[#e11d2e]/10 px-3 py-1 text-xs font-medium text-[#e11d2e]">
                  Split: {plan.splitLabel}
                </span>
              ) : null}
              {plan.daysPerWeek ? (
                <span className="rounded-full border border-white/10 bg-white/[0.02] px-3 py-1 text-xs text-white/55">
                  {plan.daysPerWeek} days/week
                  {plan.sessionMinutes ? ` · ${plan.sessionMinutes} min` : ''}
                </span>
              ) : null}
            </div>
          )}

          {plan.targets ? (
            <div className="mt-5 grid gap-2 sm:grid-cols-2">
              <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-3.5">
                <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-white/35">
                  Daily calories
                </p>
                <p className="mt-1 font-display text-2xl font-bold text-[#f7f2e8]">
                  {plan.targets.caloriesMin.toLocaleString()}–
                  {plan.targets.caloriesMax.toLocaleString()} kcal
                </p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-3.5">
                <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-white/35">
                  Protein
                </p>
                <p className="mt-1 font-display text-2xl font-bold text-[#f7f2e8]">
                  {plan.targets.proteinMinG}–{plan.targets.proteinMaxG} g
                </p>
              </div>
            </div>
          ) : null}

          {plan.activity ? (
            <p className="mt-4 flex items-start gap-2 text-sm text-white/60">
              <Flame className="mt-0.5 size-4 shrink-0 text-[#e11d2e]" aria-hidden="true" />
              <span>
                <span className="font-medium text-[#f7f2e8]">Activity:</span> {plan.activity}
              </span>
            </p>
          ) : null}

          <ul className="mt-5 grid gap-2 sm:grid-cols-2">
            {plan.highlights.map((item) => (
              <li
                key={item}
                className="flex items-start gap-2 rounded-xl border border-white/8 bg-white/[0.02] px-3 py-2 text-xs text-white/60"
              >
                <Sparkles className="mt-0.5 size-3.5 shrink-0 text-[#e11d2e]" aria-hidden="true" />
                {item}
              </li>
            ))}
          </ul>

          {triage.notes.length ? (
            <div className="mt-4">
              <InlineNote tone="warning">{triage.notes.map((note) => `• ${note}`).join(' ')}</InlineNote>
            </div>
          ) : null}

          {plan.intensityNote ? (
            <div className="mt-4">
              <InlineNote tone="warning">{plan.intensityNote}</InlineNote>
            </div>
          ) : null}
        </div>
      </section>

      {plan.milestones?.length ? (
        <section className="rounded-3xl border border-white/10 bg-[#0a0a0c] p-5 sm:p-6">
          <div className="flex items-center gap-2">
            <Target className="size-4 text-[#e11d2e]" aria-hidden="true" />
            <h2 className="font-display text-xl font-bold">Milestone graph</h2>
          </div>
          <p className="mt-1 text-xs text-white/40">
            Safe rate par overall goal aur 3-week milestone — 7-day average track karein.
          </p>
          <div className="mt-4">
            <MilestoneGraph milestones={plan.milestones} />
          </div>
        </section>
      ) : null}

      {plan.weeks?.length ? (
        <section className="rounded-3xl border border-white/10 bg-[#0a0a0c] p-5 sm:p-6">
          <h2 className="font-display text-xl font-bold">3-week journey</h2>
          <ol className="mt-3 space-y-2">
            {plan.weeks.map((week, index) => (
              <li
                key={week.title}
                className="flex gap-3 rounded-2xl border border-white/8 bg-white/[0.02] p-3.5"
              >
                <span className="grid size-7 shrink-0 place-items-center rounded-full border border-[#e11d2e]/35 bg-[#e11d2e]/10 text-xs font-bold text-[#e11d2e]">
                  {index + 1}
                </span>
                <div>
                  <p className="text-sm font-medium text-[#f7f2e8]">{week.title}</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-white/45">{week.focus}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>
      ) : null}

      {plan.sampleDay?.length ? (
        <section className="rounded-3xl border border-white/10 bg-[#0a0a0c] p-5 sm:p-6">
          <div className="flex items-center gap-2">
            <UtensilsCrossed className="size-4 text-[#e11d2e]" aria-hidden="true" />
            <h2 className="font-display text-xl font-bold">Sample day</h2>
          </div>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {plan.sampleDay.map((meal) => (
              <div key={meal.label} className="rounded-2xl border border-white/8 bg-white/[0.02] p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold uppercase tracking-[0.12em] text-white/45">
                    {meal.label}
                  </p>
                  <span className="text-[11px] text-white/35">~{meal.kcal} kcal</span>
                </div>
                <ul className="mt-1.5 space-y-1 text-sm text-white/70">
                  {meal.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          {plan.streetFoodNote ? (
            <p className="mt-4 rounded-xl border border-warning/25 bg-warning/[0.07] px-3.5 py-2.5 text-xs text-warning">
              {plan.streetFoodNote}
            </p>
          ) : null}
          <p className="mt-3 text-[11px] text-white/30">
            Sample day is a starting point — portions apne target ke hisaab se adjust karein.
          </p>
        </section>
      ) : null}

      {plan.weekPreview?.length ? (
        <section className="rounded-3xl border border-white/10 bg-[#0a0a0c] p-5 sm:p-6">
          <div className="flex items-center gap-2">
            <Clock className="size-4 text-[#e11d2e]" aria-hidden="true" />
            <h2 className="font-display text-xl font-bold">Week preview</h2>
          </div>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {plan.weekPreview.map((day) => (
              <div
                key={day.day}
                className="flex items-center gap-3 rounded-2xl border border-white/8 bg-white/[0.02] p-3.5"
              >
                <span className="shrink-0 rounded-full border border-[#e11d2e]/30 bg-[#e11d2e]/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#e11d2e]">
                  {day.day}
                </span>
                <span className="text-sm text-white/70">{day.focus}</span>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      <section className="rounded-3xl border border-white/10 bg-[#0a0a0c] p-5 sm:p-6">
        <ConsentCheckbox checked={consent} onChange={onConsentChange}>
          <span className="font-medium text-white/75">I understand.</span> Aapke health answers
          sirf plan personalization ke liye store hote hain. Ye plan educational estimates hai,{' '}
          <span className="font-medium text-white/75">medical advice nahi</span>. Health concern ho
          to clinician se milein. Illustration only — results vary.
        </ConsentCheckbox>

        <p className="mt-4 text-[11px] leading-relaxed text-white/30">{plan.disclaimer}</p>

        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
          <Button
            type="button"
            variant="ghost"
            className="rounded-full text-white/55 hover:bg-white/[0.06] hover:text-white"
            onClick={onEditAnswers}
            disabled={pending}
          >
            Edit answers
          </Button>
          <GradientButton
            type="button"
            onClick={onStart}
            disabled={!consent || pending}
            loading={pending}
            className="w-full sm:w-auto"
          >
            {buttonLabel}
          </GradientButton>
        </div>
      </section>
    </div>
  );
}
