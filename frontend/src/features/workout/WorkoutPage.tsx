import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { ArrowRight, Flag, Footprints, Loader2, Moon } from 'lucide-react';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Card as StashCard } from '@/components/ui/card-hover-effect';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { ErrorState } from '@/components/error-state';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import { usePlan } from '@/features/plan/api';
import { useSaveSteps, useStatsRange } from '@/features/stats/api';
import { useJourneyCurrent } from '@/features/journey/api';
import { EXERCISE_STATUS_LABELS, todayKey } from '@/lib/dates';
import { getApiError } from '@/lib/api';
import { cn, formatTimer } from '@/lib/utils';
import type { SessionExercise, WorkoutSession } from '@/lib/types';
import { useFinishSession, useStartSession, useTimerAction, useToday } from './api';

const CTA_CLASS =
  'group inline-flex h-12 items-center gap-3 rounded-full bg-[#e11d2e] pl-6 pr-2 text-sm font-semibold text-white shadow-[0_18px_40px_-18px_rgba(225,29,46,0.9)] transition-[background-color,transform,box-shadow] duration-200 hover:bg-[#f12a3d] hover:shadow-[0_22px_44px_-18px_rgba(225,29,46,1)] active:translate-y-px disabled:pointer-events-none disabled:opacity-60';
const SECONDARY_CLASS = cn(
  buttonVariants({ variant: 'outline' }),
  'h-12 rounded-full border-white/15 bg-transparent px-5 text-white/65 hover:bg-white/[0.05] hover:text-white'
);

function PrimaryAction({
  children,
  to,
  onClick,
  loading
}: {
  children: ReactNode;
  to?: string;
  onClick?: () => void;
  loading?: boolean;
}) {
  const content = (
    <>
      <span>{children}</span>
      <span
        aria-hidden="true"
        className="grid size-8 place-items-center rounded-full bg-white/15 transition-transform duration-200 group-hover:translate-x-0.5"
      >
        {loading ? <Loader2 className="size-4 animate-spin" /> : <ArrowRight className="size-4" />}
      </span>
    </>
  );

  if (to) {
    return (
      <Link to={to} className={CTA_CLASS}>
        {content}
      </Link>
    );
  }

  return (
    <button type="button" onClick={onClick} disabled={loading} className={CTA_CLASS}>
      {content}
    </button>
  );
}

function SessionClock({ session, className }: { session: WorkoutSession; className?: string }) {
  const [now, setNow] = useState(() => Date.now());
  const anchor = useRef({ at: Date.now(), elapsed: session.elapsedMs });

  useEffect(() => {
    anchor.current = { at: Date.now(), elapsed: session.elapsedMs };
    setNow(Date.now());
  }, [session.elapsedMs, session.timerRunning]);

  useEffect(() => {
    if (!session.timerRunning) return;
    const interval = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(interval);
  }, [session.timerRunning]);

  const elapsed = session.timerRunning
    ? anchor.current.elapsed + (now - anchor.current.at)
    : session.elapsedMs;

  return (
    <p
      className={cn('font-mono font-semibold tabular-nums', className)}
      aria-label={`Session time ${formatTimer(elapsed)}`}
    >
      {formatTimer(elapsed)}
    </p>
  );
}

function Hero({
  title,
  accent,
  actions,
  aside
}: {
  title: string;
  accent: string;
  actions?: ReactNode;
  aside?: ReactNode;
}) {
  return (
    <section className="relative isolate overflow-hidden rounded-3xl border border-white/10 bg-[#0a0a0c]">
      <picture className="absolute inset-0 -z-20">
        <source srcSet="/workout_page.webp" type="image/webp" />
        <img
          src="/workout_page.png"
          alt=""
          aria-hidden="true"
          className="h-full w-full object-cover object-[72%_center]"
          loading="eager"
          decoding="async"
          draggable={false}
        />
      </picture>
      <div
        className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgba(6,6,7,0.97)_0%,rgba(6,6,7,0.92)_38%,rgba(6,6,7,0.55)_62%,rgba(6,6,7,0.78)_100%)]"
        aria-hidden="true"
      />
      <div
        className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgba(6,6,7,0.72)_0%,rgba(6,6,7,0.18)_35%,rgba(6,6,7,0.82)_100%)]"
        aria-hidden="true"
      />

      <div className="relative grid gap-5 p-4 sm:p-5 lg:grid-cols-[minmax(0,1.2fr)_minmax(17rem,0.8fr)] lg:items-center lg:gap-7 lg:px-8 lg:py-6">
        <div>
          <h1 className="font-display text-[clamp(2.7rem,5.2vw,4.1rem)] font-extrabold leading-[0.87] tracking-[-0.015em] text-[#f7f2e8]">
            {title}
            <span className="mt-1 block italic text-[#e11d2e]">{accent}</span>
          </h1>

          {actions ? <div className="mt-5 flex flex-wrap items-center gap-2.5">{actions}</div> : null}
        </div>

        {aside ? (
          <div className="rounded-2xl border border-white/15 bg-[#060607]/70 p-4 backdrop-blur-md sm:p-5">
            <div className="flex flex-col gap-4">{aside}</div>
          </div>
        ) : null}
      </div>
    </section>
  );
}

function SectionHeading({
  eyebrow,
  title,
  hint
}: {
  eyebrow: string;
  title: string;
  hint?: string;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#e11d2e]">
          {eyebrow}
        </p>
        <h2 className="mt-1 font-display text-3xl font-extrabold leading-none text-[#f7f2e8] sm:text-4xl">
          {title}
        </h2>
      </div>
      {hint ? <p className="text-xs text-white/35">{hint}</p> : null}
    </div>
  );
}

function ExerciseTile({
  name,
  description,
  status,
  setCount,
  completedSets = 0,
  to
}: {
  name: string;
  description?: string;
  status?: SessionExercise['status'];
  setCount: number;
  completedSets?: number;
  to?: string;
}) {
  const navigate = useNavigate();
  const isPreview = !status;
  const isCompleted = status === 'completed';
  const actionLabel = completedSets > 0 ? 'Continue' : 'Start';

  const card = (
    <StashCard className="flex h-full min-h-0 flex-col p-5 transition-[background-color,border-color,box-shadow] duration-200 group-hover:border-[#e11d2e]/45 group-hover:bg-[#17171a] group-hover:shadow-[0_18px_40px_-26px_rgba(225,29,46,0.7)] lg:min-h-0">
      <div className="flex h-full flex-col">
        <div>
          <h4 className="font-display text-[1.7rem] font-bold leading-[1.05] text-[#f7f2e8]">
            {name}
          </h4>
          <p
            className="mt-2 line-clamp-2 min-h-[2.5rem] text-[12px] leading-relaxed text-white/40"
            title={description}
          >
            {description || 'No description added.'}
          </p>
        </div>

        <div className="mt-auto flex items-center justify-between gap-3 pt-5">
          <p className="flex items-baseline gap-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-white/35">
            Sets:
            <span className="font-display text-xl font-bold leading-none tracking-normal text-[#f7f2e8]">
              {setCount}
            </span>
          </p>

          {isPreview ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled
              className="h-9 shrink-0 rounded-full border-white/10 px-4 text-white/35 disabled:opacity-100"
            >
              Planned
            </Button>
          ) : isCompleted ? (
            <Button
              type="button"
              disabled
              size="sm"
              className="h-9 shrink-0 rounded-full bg-success px-4 text-[#07110b] shadow-none disabled:opacity-100"
            >
              Completed
            </Button>
          ) : (
            <Button
              type="button"
              size="sm"
              className="h-9 shrink-0 rounded-full px-4"
              onClick={() => {
                if (to) navigate(to);
              }}
            >
              {actionLabel}
              <ArrowRight className="ml-1 size-3.5" aria-hidden="true" />
            </Button>
          )}
        </div>
      </div>
    </StashCard>
  );

  return <div className="group h-full">{card}</div>;
}

function Summary({ session }: { session: WorkoutSession }) {
  const exercises = session.muscles.flatMap((group) => group.exercises);
  const failureSets = exercises
    .flatMap((exercise) => exercise.sets)
    .filter((set) => set.completed && set.tag === 'failure').length;

  return (
    <div className="container-page space-y-4 py-3 sm:py-5">
      <Hero
        title="Workout"
        accent="complete."
        actions={
          <>
            <PrimaryAction to="/dashboard">Back to dashboard</PrimaryAction>
            <Link to="/plan" className={SECONDARY_CLASS}>
              View weekly plan
            </Link>
          </>
        }
        aside={
          <>
            <div>
              <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-white/35">
                Gym time
              </p>
              <p className="mt-1 font-mono text-3xl font-semibold tabular-nums text-[#f7f2e8] sm:text-4xl">
                {formatTimer(session.durationSec * 1000)}
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3 border-t border-white/10 pt-3">
              <div>
                <p className="text-[10px] uppercase tracking-[0.16em] text-white/35">Sets</p>
                <p className="mt-1 font-display text-2xl font-bold text-[#f7f2e8]">
                  {session.completedSets}
                  <span className="text-white/25"> / {session.plannedSets}</span>
                </p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-[0.16em] text-white/35">
                  Failure sets
                </p>
                <p className="mt-1 font-display text-2xl font-bold text-[#f7f2e8]">{failureSets}</p>
              </div>
            </div>
          </>
        }
      />

      <StashCard className="min-h-0 p-4 sm:p-5 lg:min-h-0">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#e11d2e]">
              Session recap
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold text-[#f7f2e8]">
              Exercise results.
            </h2>
          </div>
          <p className="text-xs text-white/35">
            {exercises.length} exercise{exercises.length === 1 ? '' : 's'}
          </p>
        </div>

        <ul className="mt-4 divide-y divide-white/[0.07]">
          {exercises.map((exercise) => {
            const done = exercise.sets.filter((set) => set.completed).length;
            return (
              <li
                key={exercise.planExerciseId}
                className="flex items-center justify-between gap-3 py-3.5 first:pt-0 last:pb-0"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-[#f7f2e8]">{exercise.name}</p>
                  <p className="mt-0.5 text-[11px] text-white/35">
                    {done}/{exercise.sets.length} sets completed
                  </p>
                </div>
                <span className="shrink-0 text-[10px] font-semibold uppercase tracking-[0.12em] text-white/35">
                  {EXERCISE_STATUS_LABELS[exercise.status]}
                </span>
              </li>
            );
          })}
        </ul>
      </StashCard>
    </div>
  );
}

export default function WorkoutPage() {
  const date = todayKey();
  const { data, isLoading, isError, error, refetch } = useToday(date);
  const planQuery = usePlan();
  const journeyQuery = useJourneyCurrent();
  const start = useStartSession(date);
  const finish = useFinishSession(date);
  const timer = useTimerAction(date);
  const statsQuery = useStatsRange(date, date);
  const saveSteps = useSaveSteps();
  const [confirmFinish, setConfirmFinish] = useState(false);
  const [stepsDraft, setStepsDraft] = useState('');

  const session = data?.session ?? null;
  const preview = data?.preview ?? null;
  const steps = statsQuery.data?.steps?.[0]?.steps ?? 0;
  const stepsTarget = journeyQuery.data?.targets?.stepsTarget ?? 8000;

  const stepsCard = (
    <Card className="p-4 sm:p-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.18em] text-white/35">
            <Footprints className="size-3.5 text-[#e11d2e]" /> Steps today
          </p>
          <p className="mt-2 font-display text-4xl font-extrabold text-[#f7f2e8]">{steps}</p>
          <p className="mt-1 text-xs text-white/35">target {stepsTarget}</p>
        </div>
        <div className="flex w-full max-w-xs gap-2">
          <Input
            type="number"
            min={0}
            max={100000}
            placeholder={String(steps || 'Enter steps')}
            value={stepsDraft}
            onChange={(event) => setStepsDraft(event.target.value)}
            className="h-11"
          />
          <Button
            type="button"
            className="h-11 rounded-full"
            disabled={saveSteps.isPending || stepsDraft === ''}
            onClick={() =>
              saveSteps.mutate(
                { date, steps: Number(stepsDraft) },
                {
                  onSuccess: () => setStepsDraft(''),
                  onError: (error) => toast.error(getApiError(error).message)
                }
              )
            }
          >
            Save
          </Button>
        </div>
      </div>
      <Progress
        value={Math.min(100, Math.round((steps / stepsTarget) * 100))}
        label="Steps"
        className="mt-3 h-1.5 bg-white/10"
        barClassName="bg-[#e11d2e]"
      />
    </Card>
  );

  const descriptionByExercise = new Map<string, string>();
  planQuery.data?.days.forEach((day) => {
    day.muscles.forEach((group) => {
      group.exercises.forEach((exercise) => {
        if (exercise.description) {
          descriptionByExercise.set(exercise._id, exercise.description);
        }
      });
    });
  });

  if (isLoading) {
    return (
      <div className="container-page space-y-4 py-3 sm:py-5">
        <Skeleton className="h-[240px] rounded-3xl" />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Skeleton className="h-[180px] rounded-2xl" />
          <Skeleton className="h-[180px] rounded-2xl" />
          <Skeleton className="h-[180px] rounded-2xl" />
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="container-page py-8">
        <ErrorState error={error} onRetry={() => refetch()} />
      </div>
    );
  }

  if (!session && preview?.isRestDay) {
    return (
      <div className="container-page space-y-4 py-3 sm:py-5">
        {stepsCard}
        <Hero
          title="Recovery"
          accent="day."
          actions={
            <>
              <PrimaryAction to={`/plan/${preview.day}/view`}>Open day plan</PrimaryAction>
              <Link to="/plan" className={SECONDARY_CLASS}>
                View weekly plan
              </Link>
            </>
          }
        />

        <StashCard className="min-h-0 p-5 sm:p-6 lg:min-h-0">
          <div className="flex items-start gap-4">
            <span className="grid size-12 shrink-0 place-items-center rounded-2xl border border-[#e11d2e]/20 bg-[#e11d2e]/5 text-[#e11d2e]">
              <Moon className="size-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-display text-2xl font-bold text-[#f7f2e8]">
                Nothing to log today.
              </h2>
              <p className="mt-1 max-w-xl text-sm leading-relaxed text-white/45">
                Keep the habit easy: sleep well, eat your protein, and take a walk if you feel like
                moving. Your next session will be waiting on the weekly plan.
              </p>
            </div>
          </div>
        </StashCard>
      </div>
    );
  }

  if (!session && preview) {
    const exerciseCount = preview.muscles.reduce(
      (total, group) => total + group.exercises.length,
      0
    );

    return (
      <div className="container-page space-y-4 py-3 sm:py-5">
        {stepsCard}
        <Hero
          title="Today’s"
          accent="workout."
          actions={
            <>
              <PrimaryAction
                loading={start.isPending}
                onClick={() =>
                  start.mutate(undefined, {
                    onSuccess: () => toast.success('Workout started.'),
                    onError: (apiError) => toast.error(getApiError(apiError).message)
                  })
                }
              >
                Start workout
              </PrimaryAction>
              <Link to={`/plan/${preview.day}/view`} className={SECONDARY_CLASS}>
                View day plan
              </Link>
            </>
          }
          aside={
            <>
              <div>
                <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-white/35">
                  Planned sets
                </p>
                <p className="mt-1 font-display text-4xl font-extrabold leading-none text-[#f7f2e8]">
                  {preview.plannedSets}
                </p>
                <p className="mt-1 text-[11px] text-white/30">
                  {exerciseCount} exercise{exerciseCount === 1 ? '' : 's'} ·{' '}
                  {preview.muscles.length} muscle group{preview.muscles.length === 1 ? '' : 's'}
                </p>
              </div>
            </>
          }
        />

        <section>
          <SectionHeading
            eyebrow="Session preview"
            title="Your exercises."
            hint={`${exerciseCount} exercises`}
          />
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {preview.muscles.flatMap((group) =>
              group.exercises.map((exercise) => (
                <ExerciseTile
                  key={exercise.planExerciseId}
                  name={exercise.name}
                  description={descriptionByExercise.get(exercise.planExerciseId)}
                  setCount={exercise.sets.length}
                />
              ))
            )}
          </div>
        </section>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="container-page space-y-4 py-3 sm:py-5">
        <Hero
          title="Nothing"
          accent="scheduled."
          actions={<PrimaryAction to="/plan">Build your plan</PrimaryAction>}
        />
      </div>
    );
  }

  if (session.status === 'completed') {
    return <Summary session={session} />;
  }

  const exercises = session.muscles.flatMap((group) => group.exercises);
  const nextExercise =
    exercises.find(
      (exercise) => exercise.status !== 'completed' && exercise.status !== 'skipped'
    ) ?? null;
  const remainingSets = session.plannedSets - session.completedSets;
  const hasStarted =
    session.completedSets > 0 ||
    exercises.some(
      (exercise) => exercise.status === 'in_progress' || exercise.status === 'partial'
    );

  const onFinish = () => {
    finish.mutate(session._id, {
      onSuccess: () => {
        setConfirmFinish(false);
        toast.success('Workout saved.');
      },
      onError: (apiError) => toast.error(getApiError(apiError).message)
    });
  };

  const toggleTimer = () => {
    timer.mutate(
      { sessionId: session._id, action: session.timerRunning ? 'pause' : 'start' },
      { onError: (apiError) => toast.error(getApiError(apiError).message) }
    );
  };

  return (
    <div className="container-page space-y-4 py-3 sm:py-5">
      {stepsCard}
      <Hero
        title="Today’s"
        accent="workout."
        actions={
          nextExercise ? (
            <>
              <PrimaryAction to={`/workout/exercise/${nextExercise.planExerciseId}`}>
                {hasStarted ? 'Continue workout' : 'Start first exercise'}
              </PrimaryAction>
              <Button
                type="button"
                variant="outline"
                className="h-12 rounded-full border-white/15 bg-transparent px-5 text-white/65 hover:bg-white/[0.05] hover:text-white"
                onClick={() => setConfirmFinish(true)}
                disabled={finish.isPending}
              >
                <Flag className="size-4" aria-hidden="true" /> Finish workout
              </Button>
            </>
          ) : (
            <PrimaryAction onClick={onFinish} loading={finish.isPending}>
              Finish &amp; save
            </PrimaryAction>
          )
        }
        aside={
          <>
            <div className="flex items-center justify-between gap-3">
              <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-white/35">
                Session time
              </p>
              <Button
                type="button"
                size="sm"
                variant={session.timerRunning ? 'outline' : 'default'}
                className={cn(
                  'h-9 shrink-0 rounded-full px-4',
                  session.timerRunning &&
                    'border-white/15 bg-transparent text-white/65 hover:bg-white/[0.05] hover:text-white'
                )}
                onClick={toggleTimer}
                disabled={timer.isPending}
              >
                {session.timerRunning ? 'Pause' : 'Start'}
              </Button>
            </div>

            <SessionClock
              session={session}
              className="text-[2.4rem] leading-none text-[#f7f2e8] sm:text-[2.8rem]"
            />

            <div className="border-t border-white/10 pt-3">
              <div className="flex items-center justify-between gap-3">
                <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-white/35">
                  Sets completed
                </p>
                <p className="text-xs font-semibold text-[#e11d2e]">{session.completionPct}%</p>
              </div>
              <div className="mt-2 flex items-baseline gap-1.5">
                <span className="font-display text-3xl font-bold leading-none text-[#f7f2e8]">
                  {session.completedSets}
                </span>
                <span className="text-sm font-medium text-white/25">/ {session.plannedSets}</span>
              </div>
              <Progress
                value={session.completionPct}
                label="Workout completion"
                className="mt-3 h-1.5 bg-white/10"
                barClassName="bg-[linear-gradient(90deg,#e11d2e,#ff5a6b)]"
              />
            </div>
          </>
        }
      />

      <section>
        <SectionHeading
          eyebrow="Session plan"
          title="Your exercises."
          hint={`${exercises.length} exercises`}
        />
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {session.muscles.flatMap((group) =>
            group.exercises.map((exercise) => (
              <ExerciseTile
                key={exercise.planExerciseId}
                name={exercise.name}
                description={descriptionByExercise.get(exercise.planExerciseId)}
                status={exercise.status}
                setCount={exercise.sets.length}
                completedSets={exercise.sets.filter((set) => set.completed).length}
                to={`/workout/exercise/${exercise.planExerciseId}`}
              />
            ))
          )}
        </div>
      </section>

      <ConfirmDialog
        open={confirmFinish}
        onOpenChange={setConfirmFinish}
        title={remainingSets > 0 ? 'Finish with unfinished sets?' : 'Finish this workout?'}
        description={
          remainingSets > 0
            ? `${remainingSets} set${remainingSets === 1 ? '' : 's'} are still open. Unfinished exercises will be marked skipped or partial.`
            : 'All sets are logged. Finish to save your gym time and close the session.'
        }
        confirmLabel="Finish workout"
        pending={finish.isPending}
        onConfirm={onFinish}
        className="plan-theme"
      />
    </div>
  );
}
