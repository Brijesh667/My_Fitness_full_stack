import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import {
  Activity,
  ArrowRight,
  Check,
  CheckCircle2,
  Flame,
  Loader2,
  Moon,
  Pencil,
  Play,
  Timer,
  TrendingUp,
  X
} from 'lucide-react';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card as StashCard, CardTitle as StashCardTitle } from '@/components/ui/card-hover-effect';
import { Progress } from '@/components/ui/progress';
import { ResponsiveSheet } from '@/components/ui/responsive-sheet';
import { Skeleton } from '@/components/ui/skeleton';
import { ErrorState } from '@/components/error-state';
import { useAnalytics } from '@/features/progress/api';
import { useSessions, useStartSession, useToday } from '@/features/workout/api';
import { getApiError } from '@/lib/api';
import {
  DAY_KEYS,
  DAY_LABELS,
  MUSCLE_LABELS,
  addDaysKey,
  dayKeyFromDateKey,
  formatDateLong,
  formatDateShort,
  todayKey,
  type DayKey
} from '@/lib/dates';
import type { PlanDay, WorkoutSession } from '@/lib/types';
import { cn, formatDurationMin } from '@/lib/utils';
import { usePlan } from './api';

type DayState = 'completed' | 'active' | 'ready' | 'upcoming' | 'missed' | 'rest';

const DAY_STATE_LABEL: Record<DayState, string> = {
  completed: 'Completed',
  active: 'In progress',
  ready: 'Ready',
  upcoming: 'Upcoming',
  missed: 'Missed',
  rest: 'Rest day'
};

const DAY_STATE_CLASS: Record<DayState, string> = {
  completed: 'border-transparent bg-[#e11d2e] text-white',
  active: 'border-[#e11d2e]/40 bg-[#e11d2e]/10 text-[#e11d2e]',
  ready: 'border-[#e11d2e]/35 bg-[#e11d2e]/5 text-[#e11d2e]',
  upcoming: 'border-white/10 bg-white/[0.02] text-white/40',
  missed: 'border-[#e11d2e]/20 bg-[#e11d2e]/5 text-[#e11d2e]/70',
  rest: 'border-white/10 bg-white/[0.02] text-white/40'
};

const STRIP_STATE_CLASS: Record<DayState, string> = {
  completed: 'border-transparent bg-[#e11d2e] text-white',
  active: 'border-[#e11d2e]/50 bg-[#e11d2e]/10 text-[#e11d2e]',
  ready: 'border-[#e11d2e]/40 bg-[#e11d2e]/5 text-[#e11d2e]',
  upcoming: 'border-white/10 text-white/30',
  missed: 'border-[#e11d2e]/20 bg-[#e11d2e]/5 text-[#e11d2e]/55',
  rest: 'border-white/10 text-white/30'
};

interface WeekDay {
  day: DayKey;
  date: string;
  planDay: PlanDay | undefined;
  session: WorkoutSession | null;
  state: DayState;
  isToday: boolean;
}

function dayStateFor(
  planDay: PlanDay | undefined,
  session: WorkoutSession | null,
  date: string,
  today: string
): DayState {
  if (!planDay?.muscles.length) return 'rest';
  if (session?.status === 'completed') return 'completed';
  if (session?.status === 'in_progress') return 'active';
  if (session?.status === 'abandoned') return 'missed';
  if (date === today) return 'ready';
  return date < today ? 'missed' : 'upcoming';
}

function exerciseCountOf(day?: PlanDay) {
  return day?.muscles.reduce((total, group) => total + group.exercises.length, 0) ?? 0;
}

function plannedSetsOf(day?: PlanDay) {
  return (
    day?.muscles.reduce(
      (total, group) =>
        total + group.exercises.reduce((sum, exercise) => sum + exercise.sets.length, 0),
      0
    ) ?? 0
  );
}

function muscleSummary(day?: PlanDay) {
  if (!day?.muscles.length) return 'No muscles scheduled';
  return day.muscles.map((group) => MUSCLE_LABELS[group.muscle]).join(' · ');
}

function exerciseNames(day?: PlanDay) {
  const names = day?.muscles.flatMap((group) => group.exercises.map((exercise) => exercise.name)) ?? [];
  return names.length ? names.join(' · ') : 'Rest day';
}

function stripIcon(state: DayState) {
  if (state === 'completed') return <Check className="size-3" strokeWidth={3} />;
  if (state === 'active') return <Activity className="size-3" />;
  if (state === 'ready') return <Play className="size-3 fill-current" />;
  if (state === 'missed') return <X className="size-3" />;
  if (state === 'rest') return <Moon className="size-3" />;
  return <span className="size-1.5 rounded-full bg-current" />;
}

function PlanPageSkeleton() {
  return (
    <div className="container-page space-y-3 py-4">
      <Skeleton className="h-[240px] w-full rounded-3xl" />
      <div className="grid gap-3 xl:grid-cols-[0.72fr_1.28fr]">
        <Skeleton className="h-[350px] rounded-2xl" />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <Skeleton key={index} className="h-[165px] rounded-2xl" />
          ))}
        </div>
      </div>
      <Skeleton className="h-[80px] w-full rounded-2xl" />
      <Skeleton className="h-[220px] w-full rounded-2xl" />
    </div>
  );
}

export default function PlanPage() {
  const navigate = useNavigate();
  const today = todayKey();
  const todayDay = dayKeyFromDateKey(today);
  const monday = addDaysKey(today, -DAY_KEYS.indexOf(todayDay));
  const sunday = addDaysKey(monday, 6);

  const [editWeekOpen, setEditWeekOpen] = useState(false);

  const planQuery = usePlan();
  const todayQuery = useToday(today);
  const startSession = useStartSession(today);
  const weekSessionsQuery = useSessions(monday, sunday);
  const summaryQuery = useAnalytics('week');

  if (planQuery.isLoading || todayQuery.isLoading) {
    return <PlanPageSkeleton />;
  }

  if (planQuery.isError || todayQuery.isError || !planQuery.data) {
    return (
      <div className="container-page py-8">
        <ErrorState
          error={planQuery.error ?? todayQuery.error ?? new Error('Could not load your plan.')}
          onRetry={() => {
            planQuery.refetch();
            todayQuery.refetch();
          }}
        />
      </div>
    );
  }

  const plan = planQuery.data;
  const todayData = todayQuery.data;
  const todaySession = todayData?.session ?? null;
  const weekSessions = weekSessionsQuery.data ?? [];
  const sessionByDate = new Map(weekSessions.map((session) => [session.date, session]));

  const weekDays: WeekDay[] = DAY_KEYS.map((day, index) => {
    const date = addDaysKey(monday, index);
    const planDay = plan.days.find((entry) => entry.day === day);
    const session =
      date === today ? todaySession ?? sessionByDate.get(date) ?? null : sessionByDate.get(date) ?? null;
    return {
      day,
      date,
      planDay,
      session,
      state: dayStateFor(planDay, session, date, today),
      isToday: date === today
    };
  });

  const current = weekDays.find((day) => day.isToday) ?? weekDays[0];
  const currentDay = current.planDay;
  const currentSession = current.session;
  const currentState = current.state;
  const currentExercises = exerciseCountOf(currentDay);
  const currentPlannedSets = currentSession?.plannedSets ?? plannedSetsOf(currentDay);
  const currentCompletedSets = currentSession?.completedSets ?? 0;
  const currentPct = currentSession?.completionPct ?? 0;

  const trainingDays = plan.days.filter((day) => day.muscles.length > 0).length;
  const restDays = 7 - trainingDays;
  const staticDays = plan.days.filter((day) => day.day !== 'sun');
  const summary = summaryQuery.data;

  const onStart = () => {
    if (currentState !== 'ready' || currentExercises === 0) return;
    startSession.mutate(undefined, {
      onSuccess: () => {
        weekSessionsQuery.refetch();
        summaryQuery.refetch();
        navigate('/workout');
      },
      onError: (error) => toast.error(getApiError(error).message)
    });
  };

  return (
    <div className="container-page relative space-y-3 py-4">
      {/* Weekly banner */}
      <section className="relative isolate overflow-hidden rounded-3xl border border-white/10 bg-[#0a0a0c]">
        <picture className="absolute inset-0 -z-20">
          <source srcSet="/weekly_page.webp" type="image/webp" />
          <img
            src="/weekly_page.png"
            alt=""
            className="h-full w-full object-cover object-[68%_30%] sm:object-[65%_30%]"
            loading="eager"
            decoding="async"
            draggable={false}
          />
        </picture>
        <div
          className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgba(6,6,7,0.95)_0%,rgba(6,6,7,0.78)_38%,rgba(6,6,7,0.22)_74%,rgba(6,6,7,0.5)_100%)]"
          aria-hidden="true"
        />
        <div
          className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgba(6,6,7,0.72)_0%,rgba(6,6,7,0.08)_38%,rgba(6,6,7,0.72)_100%)]"
          aria-hidden="true"
        />

        <div className="relative flex min-h-[240px] flex-col justify-between p-5 sm:min-h-[250px] sm:p-6 lg:min-h-[250px] lg:p-7">
          <div className="flex items-start justify-between gap-3">
            <span className="inline-flex items-center rounded-full border border-white/15 bg-black/35 px-3 py-1 text-[10px] font-medium uppercase tracking-[0.2em] text-white/60 backdrop-blur-sm">
              Your training week
            </span>
            <Button
              type="button"
              onClick={() => setEditWeekOpen(true)}
              className="rounded-full bg-[#e11d2e] px-4 text-white shadow-[0_14px_30px_-12px_rgba(225,29,46,0.8)] hover:bg-[#f12a3d]"
            >
              <Pencil className="size-4" /> Edit plan
            </Button>
          </div>

          <div className="max-w-2xl">
            <h1 className="font-display text-[clamp(2.4rem,4.5vw,3.75rem)] font-extrabold leading-[0.9] tracking-[-0.015em] text-[#f7f2e8]">
              Weekly <span className="italic text-[#e11d2e]">Plan.</span>
            </h1>
            <p className="mt-2 max-w-lg text-sm leading-relaxed text-white/65">
              One split for the whole week. Start today&apos;s session and keep every set honest.
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="rounded-full border border-white/15 bg-black/25 px-3 py-1 text-[11px] text-white/65 backdrop-blur-sm">
                {trainingDays} training days
              </span>
              <span className="rounded-full border border-white/15 bg-black/25 px-3 py-1 text-[11px] text-white/65 backdrop-blur-sm">
                {restDays} rest days
              </span>
              {summary ? (
                <span className="rounded-full border border-[#e11d2e]/30 bg-[#e11d2e]/10 px-3 py-1 text-[11px] text-[#e11d2e] backdrop-blur-sm">
                  {summary.streak.current}-day streak
                </span>
              ) : null}
            </div>
          </div>
        </div>
      </section>

      {/* Current day + fixed week cards */}
      <div className="grid gap-3 xl:grid-cols-[0.72fr_1.28fr]">
        <div className="group h-full">
          <StashCard className="flex h-full min-h-[340px] flex-col p-5 sm:p-6 lg:min-h-[340px]">
            <div className="flex h-full flex-col justify-between gap-4">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#e11d2e]">
                      Current day
                    </p>
                    <p className="mt-1.5 text-xs text-white/40">{formatDateLong(today)}</p>
                  </div>
                  <span
                    className={cn(
                      'inline-flex rounded-full border px-2.5 py-1 text-[9px] font-semibold uppercase tracking-[0.12em]',
                      DAY_STATE_CLASS[currentState]
                    )}
                  >
                    {DAY_STATE_LABEL[currentState]}
                  </span>
                </div>

                <div className="mt-4 flex items-center gap-3">
                  <span className="grid size-14 shrink-0 place-items-center rounded-2xl border border-white/10 bg-white/[0.03] font-display text-xl font-bold uppercase tracking-wide text-[#f7f2e8]">
                    {todayDay}
                  </span>
                  <div className="min-w-0">
                    <h2 className="font-display text-3xl font-extrabold leading-none text-[#f7f2e8]">
                      {DAY_LABELS[todayDay]}
                    </h2>
                    <p className="mt-1.5 truncate text-sm text-white/45">
                      {currentDay?.muscles.length
                        ? muscleSummary(currentDay)
                        : 'Recovery day'}
                    </p>
                  </div>
                </div>

                {currentState === 'rest' ? (
                  <div className="mt-4 rounded-xl border border-white/10 bg-white/[0.02] p-3">
                    <div className="flex items-center gap-2 text-[#e11d2e]">
                      <Moon className="size-4" />
                      <p className="text-sm font-medium">Rest and recover</p>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-white/40">
                      No training is scheduled today. Recovery is part of the plan.
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="mt-4 flex items-center justify-between text-xs text-white/40">
                      <span>{currentExercises} exercises</span>
                      <span>
                        {currentCompletedSets}/{currentPlannedSets} sets
                      </span>
                    </div>

                    {currentSession ? (
                      <div className="mt-2">
                        <Progress
                          value={currentPct}
                          label="Current workout completion"
                          className="h-2 bg-white/10"
                          barClassName="bg-[linear-gradient(90deg,#e11d2e,#ff5a6b)]"
                        />
                      </div>
                    ) : (
                      <p className="mt-2 text-[11px] leading-relaxed text-white/30">
                        The timer starts with your first set.
                      </p>
                    )}
                  </>
                )}
              </div>

              <div>
                {currentState === 'completed' ? (
                  <Button
                    type="button"
                    disabled
                    className="h-11 w-full rounded-full border border-[#e11d2e]/30 bg-[#e11d2e]/15 text-[#e11d2e] opacity-100 disabled:opacity-100"
                  >
                    <CheckCircle2 className="size-4" /> Completed
                  </Button>
                ) : currentState === 'active' ? (
                  <Button
                    type="button"
                    onClick={() => navigate('/workout')}
                    className="h-11 w-full rounded-full"
                  >
                    <Play className="size-4 fill-current" /> Continue workout
                  </Button>
                ) : currentState === 'rest' ? (
                  <Button
                    type="button"
                    disabled
                    variant="outline"
                    className="h-11 w-full rounded-full border-white/10 text-white/45 disabled:opacity-100"
                  >
                    <Moon className="size-4" /> Rest day
                  </Button>
                ) : currentExercises === 0 ? (
                  <Link
                    to={`/plan/${todayDay}`}
                    className={cn(buttonVariants({ size: 'lg' }), 'h-11 w-full rounded-full')}
                  >
                    Add exercises to start <ArrowRight className="size-4" />
                  </Link>
                ) : (
                  <Button
                    type="button"
                    onClick={onStart}
                    disabled={startSession.isPending}
                    className="h-11 w-full rounded-full"
                  >
                    {startSession.isPending ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <Play className="size-4 fill-current" />
                    )}
                    {startSession.isPending ? 'Starting…' : 'Start workout'}
                    {!startSession.isPending ? <ArrowRight className="size-4" /> : null}
                  </Button>
                )}

                <div className="mt-2 grid grid-cols-2 gap-2">
                  <Link
                    to={`/plan/${todayDay}/view`}
                    className={cn(
                      buttonVariants({ variant: 'outline', size: 'sm' }),
                      'rounded-full border-white/10 text-white/65 hover:bg-white/5 hover:text-white'
                    )}
                  >
                    View day
                  </Link>
                  <Link
                    to={`/plan/${todayDay}`}
                    className={cn(
                      buttonVariants({ variant: 'outline', size: 'sm' }),
                      'rounded-full border-white/10 text-white/65 hover:bg-white/5 hover:text-white'
                    )}
                  >
                    <Pencil className="size-3.5" /> Edit day
                  </Link>
                </div>
              </div>
            </div>
          </StashCard>
        </div>

        <div className="grid auto-rows-fr gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {staticDays.map((day) => {
            const date = addDaysKey(monday, DAY_KEYS.indexOf(day.day));
            return (
              <div key={day.day} className="group h-full">
                <StashCard className="flex h-full min-h-[165px] flex-col p-4 sm:p-4 lg:min-h-[190px]">
                  <div className="flex h-full flex-col justify-between gap-3">
                    <div>
                      <p className="text-[10px] uppercase tracking-[0.16em] text-white/35">
                        {formatDateShort(date)}
                      </p>
                      <StashCardTitle className="mt-1 font-display text-2xl">
                        {DAY_LABELS[day.day]}
                      </StashCardTitle>
                      <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-white/45">
                        {exerciseNames(day)}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <Link
                        to={`/plan/${day.day}/view`}
                        className={cn(
                          buttonVariants({ variant: 'outline', size: 'sm' }),
                          'min-w-0 flex-1 rounded-full border-white/10 text-white/65 hover:bg-white/5 hover:text-white'
                        )}
                      >
                        View day
                      </Link>
                      <Link
                        to={`/plan/${day.day}`}
                        aria-label={`Edit ${DAY_LABELS[day.day]}`}
                        className={cn(
                          buttonVariants({ variant: 'ghost', size: 'icon' }),
                          'shrink-0 rounded-full text-white/40 hover:bg-white/5 hover:text-white'
                        )}
                      >
                        <Pencil className="size-4" />
                      </Link>
                    </div>
                  </div>
                </StashCard>
              </div>
            );
          })}
        </div>
      </div>

      {todayDay !== 'sun' ? (
        <div className="group">
          <StashCard className="min-h-0 p-5 sm:p-6 lg:min-h-0">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-4">
                <span className="grid size-12 shrink-0 place-items-center rounded-2xl border border-[#e11d2e]/20 bg-[#e11d2e]/8 text-[#e11d2e]">
                  <Moon className="size-5" />
                </span>
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#e11d2e]">
                    Rest day
                  </p>
                  <h3 className="mt-1 font-display text-2xl font-bold text-[#f7f2e8]">
                    Sunday reset.
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-white/40">
                    {formatDateShort(sunday)} · Recovery is part of the plan. Rest days do not count
                    against consistency.
                  </p>
                </div>
              </div>
              <Link
                to="/plan/sun"
                className={cn(
                  buttonVariants({ variant: 'outline', size: 'sm' }),
                  'w-fit rounded-full border-white/10 text-white/60 hover:bg-white/5 hover:text-white'
                )}
              >
                <Pencil className="size-3.5" /> Edit Sunday
              </Link>
            </div>
          </StashCard>
        </div>
      ) : null}

      {/* Weekly progress */}
      <div className="group">
        <StashCard className="min-h-0 p-0 lg:min-h-0">
          <div className="relative overflow-hidden p-5 sm:p-7 lg:p-8">
            <div
              className="pointer-events-none absolute -right-16 -top-24 size-72 rounded-full bg-[#e11d2e]/10 blur-3xl"
              aria-hidden="true"
            />
            <div className="relative grid gap-8 lg:grid-cols-[1.15fr_0.85fr] lg:items-center">
              <div>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#e11d2e]">
                      Weekly progress
                    </p>
                    <h2 className="mt-2 font-display text-3xl font-extrabold leading-none text-[#f7f2e8] sm:text-4xl">
                      Consistency compounds.
                    </h2>
                  </div>
                  <Link
                    to="/progress"
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-white/45 transition-colors hover:text-[#e11d2e]"
                  >
                    Full progress <ArrowRight className="size-3.5" />
                  </Link>
                </div>

                <div className="mt-6 grid grid-cols-7 gap-1.5">
                  {weekDays.map((weekDay) => (
                    <div
                      key={weekDay.day}
                      className={cn(
                        'flex min-w-0 flex-col items-center gap-1.5 rounded-xl border px-1 py-2',
                        weekDay.isToday
                          ? 'border-[#e11d2e]/30 bg-[#e11d2e]/5'
                          : 'border-white/[0.07] bg-white/[0.015]'
                      )}
                    >
                      <span
                        className={cn(
                          'text-[9px] font-medium uppercase tracking-wide',
                          weekDay.isToday ? 'text-[#e11d2e]' : 'text-white/35'
                        )}
                      >
                        {DAY_LABELS[weekDay.day].slice(0, 3)}
                      </span>
                      <span
                        className={cn(
                          'grid size-6 place-items-center rounded-full border',
                          STRIP_STATE_CLASS[weekDay.state]
                        )}
                        title={`${DAY_LABELS[weekDay.day]}: ${DAY_STATE_LABEL[weekDay.state]}`}
                      >
                        {stripIcon(weekDay.state)}
                      </span>
                      <span className="text-[8px] tabular-nums text-white/20">
                        {formatDateShort(weekDay.date)}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-white/35">
                  <span>{summary?.setsCompleted ?? 0} of {summary?.setsPlanned ?? 0} sets logged</span>
                  <span>·</span>
                  <span>{summary?.gymTimeMin ? formatDurationMin(summary.gymTimeMin) : 'No gym time yet'}</span>
                </div>
              </div>

              <div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="rounded-xl border border-white/10 bg-white/[0.02] p-3.5">
                    <div className="flex items-center justify-between gap-2 text-white/35">
                      <span className="text-[10px] uppercase tracking-[0.14em]">Consistency</span>
                      <TrendingUp className="size-3.5 text-[#e11d2e]" />
                    </div>
                    <p className="mt-2 font-display text-3xl font-extrabold leading-none text-[#f7f2e8]">
                      {summary ? `${summary.consistencyPct}%` : '—'}
                    </p>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-white/[0.02] p-3.5">
                    <div className="flex items-center justify-between gap-2 text-white/35">
                      <span className="text-[10px] uppercase tracking-[0.14em]">Streak</span>
                      <Flame className="size-3.5 text-[#e11d2e]" />
                    </div>
                    <p className="mt-2 font-display text-3xl font-extrabold leading-none text-[#f7f2e8]">
                      {summary ? `${summary.streak.current}d` : '—'}
                    </p>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-white/[0.02] p-3.5">
                    <div className="flex items-center justify-between gap-2 text-white/35">
                      <span className="text-[10px] uppercase tracking-[0.14em]">Gym time</span>
                      <Timer className="size-3.5 text-[#e11d2e]" />
                    </div>
                    <p className="mt-2 font-display text-3xl font-extrabold leading-none text-[#f7f2e8]">
                      {summary ? formatDurationMin(summary.gymTimeMin) : '—'}
                    </p>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-white/[0.02] p-3.5">
                    <div className="flex items-center justify-between gap-2 text-white/35">
                      <span className="text-[10px] uppercase tracking-[0.14em]">Sets</span>
                      <Check className="size-3.5 text-[#e11d2e]" />
                    </div>
                    <p className="mt-2 font-display text-3xl font-extrabold leading-none text-[#f7f2e8]">
                      {summary ? `${summary.setsCompleted}/${summary.setsPlanned}` : '—'}
                    </p>
                  </div>
                </div>

                <div className="mt-3">
                  <div className="mb-2 flex items-center justify-between text-[10px] text-white/30">
                    <span>Week consistency</span>
                    <span>{summary ? `${summary.consistencyPct}%` : '—'}</span>
                  </div>
                  <Progress
                    value={summary?.consistencyPct ?? 0}
                    label="Weekly consistency"
                    className="bg-white/10"
                    barClassName="bg-[linear-gradient(90deg,#e11d2e,#ff5a6b)]"
                  />
                </div>
              </div>
            </div>
          </div>
        </StashCard>
      </div>

      <ResponsiveSheet
        open={editWeekOpen}
        onOpenChange={setEditWeekOpen}
        title="Edit your week"
        description="Pick a day to change its muscles or exercises."
        className="plan-theme"
        footer={
          <Link
            to="/exercises"
            onClick={() => setEditWeekOpen(false)}
            className={cn(buttonVariants({ variant: 'outline' }), 'w-full rounded-full')}
          >
            Browse exercise library
          </Link>
        }
      >
        <div className="space-y-2">
          {plan.days.map((day) => (
            <Link
              key={day.day}
              to={`/plan/${day.day}`}
              onClick={() => setEditWeekOpen(false)}
              className="group flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.02] p-3.5 transition-colors hover:border-[#e11d2e]/30 hover:bg-white/[0.04]"
            >
              <div className="min-w-0">
                <p className="text-sm font-medium text-[#f7f2e8]">{DAY_LABELS[day.day]}</p>
                <p className="mt-0.5 truncate text-xs text-white/40">{muscleSummary(day)}</p>
              </div>
              <span className="flex items-center gap-2 text-xs text-white/35">
                {exerciseCountOf(day)} ex
                <Pencil className="size-3.5 text-white/30 transition-colors group-hover:text-[#e11d2e]" />
              </span>
            </Link>
          ))}
        </div>
      </ResponsiveSheet>
    </div>
  );
}
