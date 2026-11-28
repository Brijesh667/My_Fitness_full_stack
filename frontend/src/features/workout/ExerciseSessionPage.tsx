import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { EXERCISE_STATUS_LABELS, MUSCLE_LABELS, todayKey } from '@/lib/dates';
import { getApiError } from '@/lib/api';
import { cn, formatTimer } from '@/lib/utils';
import type { SessionSet } from '@/lib/types';
import { useSkipExercise, useStartExercise, useToday, useUpdateSet } from './api';

interface Draft {
  weight: string;
  reps: string;
}

export default function ExerciseSessionPage() {
  const { planExerciseId } = useParams();
  const navigate = useNavigate();
  const date = todayKey();

  const [drafts, setDrafts] = useState<Record<number, Draft>>({});
  const [confirmSkip, setConfirmSkip] = useState(false);
  const [restSeconds, setRestSeconds] = useState(0);
  const [restRunning, setRestRunning] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const clockAnchor = useRef({ at: Date.now(), elapsed: 0 });
  const autoStarted = useRef<string | null>(null);

  const { data, isLoading, isError, error, refetch } = useToday(date);
  const startExercise = useStartExercise(date);
  const updateSet = useUpdateSet(date);
  const skip = useSkipExercise(date);

  const session = data?.session ?? null;
  const group = session?.muscles.find((entry) =>
    entry.exercises.some((exercise) => exercise.planExerciseId === planExerciseId)
  );
  const exercise = group?.exercises.find((entry) => entry.planExerciseId === planExerciseId);
  const exerciseList = session?.muscles.flatMap((entry) => entry.exercises) ?? [];
  const exerciseIndex = exercise
    ? exerciseList.findIndex((entry) => entry.planExerciseId === exercise.planExerciseId)
    : -1;

  useEffect(() => {
    if (!session || !exercise || !planExerciseId) return;
    if (session.status !== 'in_progress' || exercise.status !== 'pending') return;

    const key = `${session._id}:${planExerciseId}`;
    if (autoStarted.current === key) return;
    autoStarted.current = key;

    startExercise.mutate(
      { sessionId: session._id, planExerciseId },
      { onError: (apiError) => toast.error(getApiError(apiError).message) }
    );
    // Only auto-start once per exercise.
  }, [session?._id, exercise?.status, planExerciseId]);

  useEffect(() => {
    clockAnchor.current = { at: Date.now(), elapsed: session?.elapsedMs ?? 0 };
    setNow(Date.now());
  }, [session?.elapsedMs, session?.timerRunning]);

  useEffect(() => {
    if (!session?.timerRunning) return;
    const interval = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(interval);
  }, [session?.timerRunning]);

  useEffect(() => {
    if (!restRunning) return;
    const interval = window.setInterval(() => {
      setRestSeconds((seconds) => seconds + 1);
    }, 1000);
    return () => window.clearInterval(interval);
  }, [restRunning]);

  useEffect(() => {
    if (exercise?.status === 'completed') {
      setRestRunning(false);
      setRestSeconds(0);
    }
  }, [exercise?.status]);

  useEffect(() => {
    setRestSeconds(0);
    setRestRunning(false);
    setDrafts({});
    setConfirmSkip(false);
  }, [planExerciseId]);

  if (isLoading) {
    return (
      <div className="mx-auto w-full max-w-3xl space-y-4 px-4 py-4 sm:px-6 sm:py-6">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-10 w-64" />
        <div className="grid gap-2.5 sm:grid-cols-2">
          <Skeleton className="h-28 rounded-2xl" />
          <Skeleton className="h-28 rounded-2xl" />
        </div>
        <Skeleton className="h-28 rounded-2xl" />
        <Skeleton className="h-28 rounded-2xl" />
        <Skeleton className="h-28 rounded-2xl" />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-4 sm:px-6 sm:py-6">
        <Card className="p-5 sm:p-6">
          <h1 className="font-display text-3xl font-extrabold text-[#f7f2e8]">
            Could not load this exercise
          </h1>
          <p className="mt-2 text-sm text-white/45">{getApiError(error).message}</p>
          <div className="mt-5 flex flex-wrap gap-2">
            <Button type="button" className="rounded-full" onClick={() => refetch()}>
              Try again
            </Button>
            <Link
              to="/workout"
              className={cn(buttonVariants({ variant: 'outline' }), 'rounded-full')}
            >
              Back to workout
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-4 sm:px-6 sm:py-6">
        <Card className="p-5 sm:p-6">
          <h1 className="font-display text-3xl font-extrabold text-[#f7f2e8]">
            No workout in progress
          </h1>
          <p className="mt-2 text-sm text-white/45">
            Start today&apos;s workout from the workout page, then come back here to log your sets.
          </p>
          <Link
            to="/workout"
            className={cn(buttonVariants(), 'mt-5 rounded-full')}
          >
            Go to workout
          </Link>
        </Card>
      </div>
    );
  }

  if (!exercise) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-4 sm:px-6 sm:py-6">
        <Card className="p-5 sm:p-6">
          <h1 className="font-display text-3xl font-extrabold text-[#f7f2e8]">
            Exercise not found
          </h1>
          <p className="mt-2 text-sm text-white/45">
            This exercise is not part of today&apos;s session.
          </p>
          <Link
            to="/workout"
            className={cn(buttonVariants(), 'mt-5 rounded-full')}
          >
            Back to workout
          </Link>
        </Card>
      </div>
    );
  }

  if (session.status === 'completed') {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-4 sm:px-6 sm:py-6">
        <Card className="p-5 sm:p-6">
          <h1 className="font-display text-3xl font-extrabold text-[#f7f2e8]">
            Workout finished
          </h1>
          <p className="mt-2 text-sm text-white/45">This session is already saved.</p>
          <Link
            to="/workout"
            className={cn(buttonVariants(), 'mt-5 rounded-full')}
          >
            View summary
          </Link>
        </Card>
      </div>
    );
  }

  const elapsed = session.timerRunning
    ? clockAnchor.current.elapsed + (now - clockAnchor.current.at)
    : session.elapsedMs;

  const previousWeightFor = (index: number) => {
    for (let current = index - 1; current >= 0; current -= 1) {
      const candidate = exercise.sets[current];
      if (candidate.completed && candidate.weightKg !== undefined) return candidate.weightKg;
    }
    return undefined;
  };

  const draftFor = (index: number, set: SessionSet): Draft =>
    drafts[index] ?? {
      weight:
        set.weightKg !== undefined
          ? String(set.weightKg)
          : previousWeightFor(index) !== undefined
            ? String(previousWeightFor(index))
            : '',
      reps: set.actualReps !== undefined ? String(set.actualReps) : String(set.plannedReps)
    };

  const valuesFor = (index: number, set: SessionSet) => {
    const draft = draftFor(index, set);
    const weightValue = draft.weight.trim();
    const repsValue = draft.reps.trim();
    const weight = weightValue === '' ? undefined : Number(weightValue);
    const reps = repsValue === '' ? set.plannedReps : Number(repsValue);

    if (weight !== undefined) {
      if (!Number.isFinite(weight) || weight < 0 || weight > 1000 || !Number.isInteger(weight * 2)) {
        return { error: 'Weight must be between 0 and 1000 kg in 0.5 kg steps.' };
      }
    }
    if (!Number.isInteger(reps) || reps < 0 || reps > 1000) {
      return { error: 'Reps must be a whole number between 0 and 1000.' };
    }
    return { weight, reps };
  };

  const updateDraft = (index: number, patch: Partial<Draft>, set: SessionSet) => {
    const current = draftFor(index, set);
    setDrafts((existing) => ({ ...existing, [index]: { ...current, ...patch } }));
  };

  const startRest = () => {
    setRestSeconds(0);
    setRestRunning(true);
  };

  const toggleRest = () => {
    setRestRunning((running) => !running);
  };

  const resetRest = () => {
    setRestSeconds(0);
    setRestRunning(false);
  };

  const completeSet = (index: number, set: SessionSet) => {
    const values = valuesFor(index, set);
    if ('error' in values) {
      toast.error(values.error);
      return;
    }
    updateSet.mutate(
      {
        sessionId: session._id,
        planExerciseId: exercise.planExerciseId,
        setIndex: index,
        completed: true,
        actualReps: values.reps,
        ...(values.weight !== undefined ? { weightKg: values.weight } : {})
      },
      {
        onSuccess: startRest,
        onError: (apiError) => toast.error(getApiError(apiError).message)
      }
    );
  };

  const lastLoggedWeight = [...exercise.sets]
    .reverse()
    .find((set) => set.completed && set.weightKg !== undefined)?.weightKg;

  const nextExercise =
    exerciseList
      .slice(exerciseIndex + 1)
      .find((entry) => entry.status !== 'completed' && entry.status !== 'skipped') ?? null;

  const goNext = () => {
    if (nextExercise) {
      navigate(`/workout/exercise/${nextExercise.planExerciseId}`);
      return;
    }
    navigate('/workout');
  };

  const confirmSkipExercise = () => {
    const nextId = nextExercise?.planExerciseId;
    skip.mutate(
      { sessionId: session._id, planExerciseId: exercise.planExerciseId },
      {
        onSuccess: () => {
          setConfirmSkip(false);
          if (nextId) navigate(`/workout/exercise/${nextId}`);
          else navigate('/workout');
        },
        onError: (apiError) => toast.error(getApiError(apiError).message)
      }
    );
  };

  const statusTone =
    exercise.status === 'completed'
      ? 'border-success/30 bg-success/10 text-success'
      : exercise.status === 'in_progress'
        ? 'border-[#e11d2e]/30 bg-[#e11d2e]/10 text-[#e11d2e]'
        : 'border-white/10 bg-white/[0.02] text-white/45';

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-4 sm:px-6 sm:py-6">
      <div className="flex items-center justify-between gap-3">
        <Link to="/workout" className="text-sm text-white/45 transition-colors hover:text-white">
          Back to workout
        </Link>
        <p className="text-xs text-white/35">
          Exercise {exerciseIndex + 1} of {exerciseList.length}
        </p>
      </div>

      <header className="mt-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#e11d2e]">
            {group ? MUSCLE_LABELS[group.muscle] : 'Exercise'}
          </p>
          <h1 className="mt-1 font-display text-[clamp(2.4rem,5.5vw,3.6rem)] font-extrabold leading-[0.94] text-[#f7f2e8]">
            {exercise.name}
          </h1>
          <p className="mt-2 text-sm text-white/40">
            {exercise.sets.length} set{exercise.sets.length === 1 ? '' : 's'} ·{' '}
            {exercise.sets.map((set) => set.plannedReps).join(' / ')} reps
          </p>
        </div>
        <span
          className={cn(
            'rounded-full border px-2.5 py-1 text-[9px] font-semibold uppercase tracking-[0.12em]',
            statusTone
          )}
        >
          {EXERCISE_STATUS_LABELS[exercise.status]}
        </span>
      </header>

      <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
        <Card className="p-4">
          <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-white/35">
            Session time
          </p>
          <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[#f7f2e8] sm:text-3xl">
            {formatTimer(elapsed)}
          </p>
          <p className="mt-3 text-[11px] leading-relaxed text-white/30">
            Tracks automatically for the whole workout.
          </p>
        </Card>

        <Card className="p-4">
          <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-[#e11d2e]">
            Rest time
          </p>
          <div className="mt-2 flex items-end justify-between gap-3">
            <p
              data-testid="rest-timer"
              className="font-mono text-2xl font-semibold tabular-nums text-[#f7f2e8] sm:text-3xl"
            >
              {formatTimer(restSeconds * 1000)}
            </p>
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="rounded-full border-white/10 text-white/60 hover:bg-white/5 hover:text-white"
              onClick={toggleRest}
              disabled={exercise.status === 'completed'}
            >
              {restRunning ? 'Pause' : 'Start'}
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="rounded-full px-2.5 text-white/35 hover:text-white"
              onClick={resetRest}
            >
              Reset
            </Button>
          </div>
        </Card>
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-2xl font-bold text-[#f7f2e8]">Sets</h2>
        <p className="text-xs text-white/35">
          {lastLoggedWeight !== undefined
            ? `Previous weight: ${lastLoggedWeight} kg`
            : 'No previous weight yet'}
        </p>
      </div>

      <div className="mt-3 space-y-2.5">
        {exercise.sets.map((set, index) => {
          const draft = draftFor(index, set);
          return (
            <Card
              key={index}
              className={cn(
                'p-3.5 transition-colors sm:p-4',
                set.completed && 'border-success/30 bg-success/[0.04]'
              )}
            >
              <div className="grid gap-3 sm:grid-cols-[minmax(0,0.8fr)_1fr_1fr_auto] sm:items-end">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-display text-lg font-bold text-[#f7f2e8]">
                      Set {index + 1}
                    </p>
                    {set.tag === 'failure' ? (
                      <span className="rounded-full border border-warning/30 bg-warning/10 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.1em] text-warning">
                        Failure
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-0.5 text-[11px] text-white/35">
                    {set.plannedReps} reps planned
                  </p>
                </div>

                <div>
                  <label
                    htmlFor={`weight-${index}`}
                    className="mb-1 block text-[10px] uppercase tracking-[0.1em] text-white/35"
                  >
                    Weight (kg)
                  </label>
                  <Input
                    id={`weight-${index}`}
                    type="number"
                    inputMode="decimal"
                    min={0}
                    max={1000}
                    step={0.5}
                    placeholder="0"
                    value={draft.weight}
                    onChange={(event) => updateDraft(index, { weight: event.target.value }, set)}
                    disabled={set.completed}
                    className="h-11 bg-white/[0.03] text-[#f7f2e8]"
                  />
                </div>

                <div>
                  <label
                    htmlFor={`reps-${index}`}
                    className="mb-1 block text-[10px] uppercase tracking-[0.1em] text-white/35"
                  >
                    Reps
                  </label>
                  <Input
                    id={`reps-${index}`}
                    type="number"
                    inputMode="numeric"
                    min={0}
                    max={1000}
                    step={1}
                    placeholder={String(set.plannedReps)}
                    value={draft.reps}
                    onChange={(event) => updateDraft(index, { reps: event.target.value }, set)}
                    disabled={set.completed}
                    className="h-11 bg-white/[0.03] text-[#f7f2e8]"
                  />
                </div>

                <div className="flex items-center gap-2 sm:justify-end">
                  {set.completed ? (
                    <Button
                      type="button"
                      disabled
                      className="h-11 w-full rounded-full bg-success px-5 text-[#0a0a0c] opacity-100 shadow-none disabled:opacity-100 sm:w-auto"
                    >
                      Completed
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      className="h-11 w-full rounded-full px-5 sm:w-auto"
                      onClick={() => completeSet(index, set)}
                      disabled={updateSet.isPending || startExercise.isPending}
                    >
                      Complete set
                    </Button>
                  )}
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      {confirmSkip ? (
        <Card className="mt-4 border-destructive/30 bg-destructive/5 p-4">
          <p className="text-sm font-medium text-[#f7f2e8]">Skip {exercise.name}?</p>
          <p className="mt-1 text-xs leading-relaxed text-white/40">
            Any completed sets will be cleared and the exercise will be marked skipped.
          </p>
          <div className="mt-3 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="outline"
              className="rounded-full"
              onClick={() => setConfirmSkip(false)}
              disabled={skip.isPending}
            >
              Keep training
            </Button>
            <Button
              type="button"
              variant="destructive"
              className="rounded-full"
              onClick={confirmSkipExercise}
              disabled={skip.isPending}
            >
              {skip.isPending ? 'Skipping…' : 'Skip exercise'}
            </Button>
          </div>
        </Card>
      ) : null}

      <div className="sticky bottom-[calc(0.75rem+env(safe-area-inset-bottom))] z-20 mt-5 lg:bottom-4">
        <Card className="flex gap-2 border-white/10 bg-[#0a0a0c]/95 p-2.5 shadow-2xl backdrop-blur">
          <Button
            type="button"
            variant="outline"
            className="flex-1 rounded-full border-white/10 text-white/55 hover:bg-white/5 hover:text-white"
            onClick={() => setConfirmSkip(true)}
            disabled={skip.isPending || confirmSkip}
          >
            Skip exercise
          </Button>
          <Button type="button" className="flex-1 rounded-full" onClick={goNext}>
            {nextExercise ? 'Next exercise' : 'Back to workout'}
          </Button>
        </Card>
      </div>
    </div>
  );
}
