import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CalendarDays, Dumbbell, Moon, Pencil } from 'lucide-react';
import { buttonVariants } from '@/components/ui/button';
import { Card as StashCard } from '@/components/ui/card-hover-effect';
import { HoverEffect, type HoverEffectItem } from '@/components/ui/card-hover-effect';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import {
  DAY_KEYS,
  DAY_LABELS,
  MUSCLE_LABELS,
  addDaysKey,
  dayKeyFromDateKey,
  formatDateShort,
  todayKey,
  type DayKey
} from '@/lib/dates';
import type { PlanDay } from '@/lib/types';
import { cn } from '@/lib/utils';
import { usePlan } from './api';

function exerciseCount(day: PlanDay) {
  return day.muscles.reduce((total, group) => total + group.exercises.length, 0);
}

function setCount(day: PlanDay) {
  return day.muscles.reduce(
    (total, group) =>
      total + group.exercises.reduce((sum, exercise) => sum + exercise.sets.length, 0),
    0
  );
}

export default function DayViewPage() {
  const { day: dayParam } = useParams();
  const selectedDay = (DAY_KEYS as readonly string[]).includes(dayParam ?? '')
    ? (dayParam as DayKey)
    : null;

  const planQuery = usePlan();
  const today = todayKey();
  const todayDay = dayKeyFromDateKey(today);
  const monday = addDaysKey(today, -DAY_KEYS.indexOf(todayDay));

  if (planQuery.isLoading) {
    return (
      <div className="container-page space-y-4 py-4 sm:py-6">
        <Skeleton className="h-4 w-36" />
        <Skeleton className="h-[260px] w-full rounded-2xl" />
        <div className="flex gap-2 overflow-hidden">
          {Array.from({ length: 7 }).map((_, index) => (
            <Skeleton key={index} className="h-[70px] min-w-[92px] flex-1 rounded-xl" />
          ))}
        </div>
        <Skeleton className="h-[340px] w-full rounded-2xl" />
      </div>
    );
  }

  if (planQuery.isError || !planQuery.data) {
    return (
      <div className="container-page py-8">
        <ErrorState
          error={planQuery.error ?? new Error('Could not load this day.')}
          onRetry={() => planQuery.refetch()}
        />
      </div>
    );
  }

  if (!selectedDay) {
    return (
      <div className="container-page py-8">
        <EmptyState
          icon={CalendarDays}
          title="Unknown day"
          description="That day is not part of the week."
          action={
            <Link to="/plan" className={cn(buttonVariants(), 'rounded-full')}>
              Back to weekly plan
            </Link>
          }
        />
      </div>
    );
  }

  const planDay = planQuery.data.days.find((day) => day.day === selectedDay);
  if (!planDay) {
    return (
      <div className="container-page py-8">
        <EmptyState
          icon={CalendarDays}
          title="Day not found"
          description="This day is not part of your current plan."
          action={
            <Link to="/plan" className={cn(buttonVariants(), 'rounded-full')}>
              Back to weekly plan
            </Link>
          }
        />
      </div>
    );
  }

  const isRest = planDay.muscles.length === 0;
  const exercises = exerciseCount(planDay);
  const sets = setCount(planDay);

  const exerciseItems: HoverEffectItem[] = planDay.muscles.flatMap((group) =>
    group.exercises.map((exercise) => {
      const reps = exercise.sets.map((set) => set.repetitions).join(' / ');
      const meta = `${MUSCLE_LABELS[exercise.targetMuscle]} · ${exercise.sets.length} sets × ${reps} reps`;
      return {
        title: exercise.name,
        description: [exercise.description, meta].filter(Boolean).join(' · ')
      };
    })
  );

  return (
    <div className="container-page space-y-3 py-4">
      <div className="flex items-center justify-between gap-3">
        <Link
          to="/plan"
          className="inline-flex items-center gap-1.5 text-sm text-white/45 transition-colors hover:text-white"
        >
          <ArrowLeft className="size-4" /> Weekly plan
        </Link>
        <Link
          to={`/plan/${selectedDay}`}
          className={cn(buttonVariants({ size: 'sm' }), 'rounded-full')}
        >
          <Pencil className="size-3.5" /> Edit day
        </Link>
      </div>

      <StashCard className="min-h-0 overflow-hidden p-0 lg:min-h-0">
        <div className="relative overflow-hidden p-5 sm:p-6">
          <div
            className="pointer-events-none absolute -right-20 -top-28 size-80 rounded-full bg-[#e11d2e]/10 blur-3xl"
            aria-hidden="true"
          />
          <div className="relative flex flex-wrap items-center justify-between gap-5">
            <div className="min-w-0">
              <h1 className="font-display text-[clamp(2.7rem,4.8vw,4rem)] font-extrabold leading-[0.92] text-[#f7f2e8]">
                {DAY_LABELS[selectedDay]}.
              </h1>
              <div className="mt-3 flex flex-wrap gap-2">
                {planDay.muscles.length ? (
                  planDay.muscles.map((group) => (
                    <span
                      key={group.muscle}
                      className="rounded-full border border-[#e11d2e]/25 bg-[#e11d2e]/5 px-3 py-1 text-xs font-medium text-[#e11d2e]"
                    >
                      {MUSCLE_LABELS[group.muscle]}
                    </span>
                  ))
                ) : (
                  <span className="rounded-full border border-white/10 bg-white/[0.02] px-3 py-1 text-xs text-white/40">
                    Recovery day
                  </span>
                )}
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.02] px-5 py-3">
              <div>
                <p className="text-[9px] uppercase tracking-[0.16em] text-white/35">
                  Total exercises
                </p>
                <p className="mt-1 font-display text-4xl font-extrabold leading-none text-[#f7f2e8]">
                  {exercises}
                </p>
              </div>
            </div>
          </div>
        </div>
      </StashCard>

      <div>
        <div className="mb-2 flex items-center justify-between gap-3">
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/35">
            Switch day
          </p>
          <span className="text-[11px] text-white/25">This week</span>
        </div>
        <nav aria-label="Choose a day" className="flex gap-2 overflow-x-auto pb-1">
          {DAY_KEYS.map((day) => {
            const tabDate = addDaysKey(monday, DAY_KEYS.indexOf(day));
            const active = day === selectedDay;
            return (
              <Link
                key={day}
                to={`/plan/${day}/view`}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex min-w-[92px] flex-1 flex-col gap-0.5 rounded-xl border px-3 py-2 transition-colors',
                  active
                    ? 'border-[#e11d2e] bg-[#e11d2e] text-white shadow-[0_12px_28px_-16px_rgba(225,29,46,0.9)]'
                    : 'border-white/10 bg-white/[0.02] text-white/55 hover:border-[#e11d2e]/30 hover:text-white'
                )}
              >
                <span
                  className={cn(
                    'text-[9px] uppercase tracking-[0.14em]',
                    active ? 'text-white/70' : 'text-white/30'
                  )}
                >
                  {formatDateShort(tabDate)}
                </span>
                <span className="font-display text-xl font-bold leading-none">
                  {DAY_LABELS[day]}
                </span>
              </Link>
            );
          })}
        </nav>
      </div>

      <section>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#e11d2e]">
            Exercises
          </p>
          {!isRest ? (
            <span className="text-xs text-white/35">
              {sets} sets · {planDay.muscles.length} muscle group
              {planDay.muscles.length === 1 ? '' : 's'}
            </span>
          ) : null}
        </div>

        {isRest ? (
          <StashCard className="mt-3 min-h-0 p-5 lg:min-h-0 sm:p-6">
            <div className="flex items-center gap-4">
              <span className="grid size-12 shrink-0 place-items-center rounded-2xl border border-[#e11d2e]/20 bg-[#e11d2e]/8 text-[#e11d2e]">
                <Moon className="size-5" />
              </span>
              <div>
                <h3 className="font-display text-2xl font-bold text-[#f7f2e8]">
                  Keep it a rest day.
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-white/40">
                  No exercises are scheduled for {DAY_LABELS[selectedDay]}. Recovery supports the
                  work you do on the other days.
                </p>
              </div>
            </div>
          </StashCard>
        ) : exerciseItems.length ? (
          <HoverEffect items={exerciseItems} className="mt-3" />
        ) : (
          <StashCard className="mt-3 min-h-0 p-5 lg:min-h-0 sm:p-6">
            <div className="flex items-center gap-4">
              <span className="grid size-12 shrink-0 place-items-center rounded-2xl border border-white/10 bg-white/[0.02] text-white/40">
                <Dumbbell className="size-5" />
              </span>
              <div>
                <h3 className="font-display text-2xl font-bold text-[#f7f2e8]">
                  No exercises yet.
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-white/40">
                  Add a movement to this day from the exercise library or create your own.
                </p>
                <Link
                  to={`/plan/${selectedDay}`}
                  className={cn(buttonVariants({ size: 'sm' }), 'mt-3 rounded-full')}
                >
                  <Pencil className="size-3.5" /> Edit {DAY_LABELS[selectedDay]}
                </Link>
              </div>
            </div>
          </StashCard>
        )}
      </section>
    </div>
  );
}
