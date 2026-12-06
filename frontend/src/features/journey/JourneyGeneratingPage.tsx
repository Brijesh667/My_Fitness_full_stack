import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, ArrowRight, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useGenerateJourney } from './api';
import { DAY_LABELS, MEAL_SLOT_LABELS } from '@/lib/dates';
import { getApiError } from '@/lib/api';
import type { DayKey, MealSlotType } from '@/lib/dates';

export default function JourneyGeneratingPage() {
  const navigate = useNavigate();
  const generate = useGenerateJourney();
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    generate.mutate();
  }, [generate]);

  const result = generate.data;

  if (generate.isPending) {
    return (
      <div className="container-page py-6 sm:py-10">
        <div className="mx-auto max-w-2xl">
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#e11d2e]">Generating</p>
          <h1 className="mt-2 font-display text-3xl font-extrabold text-[#f7f2e8]">
            Guidelines se aapka plan ban raha hai…
          </h1>
          <Card className="mt-5 space-y-3 p-5">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-5/6" />
            <Skeleton className="h-32 w-full" />
            <Skeleton className="h-32 w-full" />
          </Card>
        </div>
      </div>
    );
  }

  if (generate.isError) {
    const error = getApiError(generate.error);
    return (
      <div className="container-page py-6 sm:py-10">
        <div className="mx-auto max-w-2xl">
          <Card className="border-destructive/30 bg-destructive/5 p-5">
            <p className="flex items-center gap-2 font-semibold text-[#f7f2e8]">
              <AlertTriangle className="size-5 text-destructive" /> Plan generate nahi hua
            </p>
            <p className="mt-2 text-sm text-white/50">{error.message}</p>
            <div className="mt-4 flex gap-2">
              <Button className="rounded-full" onClick={() => generate.mutate()}>
                Try again
              </Button>
              <Button variant="outline" className="rounded-full" onClick={() => navigate('/journey/review')}>
                Review answers
              </Button>
            </div>
          </Card>
        </div>
      </div>
    );
  }

  if (result?.fallback) {
    return (
      <div className="container-page py-6 sm:py-10">
        <div className="mx-auto max-w-2xl">
          <Card className="border-warning/30 bg-warning/10 p-5">
            <p className="flex items-center gap-2 font-semibold text-[#f7f2e8]">
              <AlertTriangle className="size-5 text-warning" /> Guideline context insufficient
            </p>
            <p className="mt-2 text-sm text-white/55">{result.message}</p>
            <Button className="mt-4 rounded-full" onClick={() => generate.mutate()}>
              Try again
            </Button>
          </Card>
        </div>
      </div>
    );
  }

  if (!result) return null;

  const firstDay = result.dietPlan?.days?.[0];
  const firstWorkout = result.workoutPlan?.days?.[0];

  return (
    <div className="container-page py-5 sm:py-8">
      <div className="mx-auto max-w-3xl">
        <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#e11d2e]">Your plan is ready</p>
        <h1 className="mt-1 font-display text-3xl font-extrabold text-[#f7f2e8] sm:text-4xl">
          Ek plan. Poora week.
        </h1>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <Card className="p-5">
            <p className="text-[10px] uppercase tracking-[0.18em] text-white/35">Daily target</p>
            <p className="mt-2 font-display text-4xl font-extrabold text-[#f7f2e8]">
              {result.targets.calories}
              <span className="ml-1 font-sans text-sm text-white/30">kcal</span>
            </p>
            <p className="mt-2 text-xs text-white/40">
              P {result.targets.proteinG}g · C {result.targets.carbsG}g · F {result.targets.fatG}g
            </p>
            <p className="mt-3 text-xs text-white/40">
              Steps target {result.targets.stepsTarget} · {result.targets.weeklyWorkoutDays} workout days
            </p>
          </Card>
          <Card className="p-5">
            <p className="text-[10px] uppercase tracking-[0.18em] text-white/35">Meal split</p>
            <div className="mt-3 space-y-2">
              {(Object.keys(result.targets.mealSplit) as MealSlotType[]).map((slot) => (
                <div key={slot} className="flex items-center justify-between text-sm">
                  <span className="text-white/45">{MEAL_SLOT_LABELS[slot]}</span>
                  <span className="font-medium text-[#f7f2e8]">{result.targets.mealSplit[slot]}%</span>
                </div>
              ))}
            </div>
          </Card>
        </div>

        {firstDay ? (
          <Card className="mt-3 p-5">
            <p className="text-[10px] uppercase tracking-[0.18em] text-white/35">
              Diet preview · {DAY_LABELS[firstDay.day as DayKey]}
            </p>
            <div className="mt-3 space-y-3">
              {(firstDay.slots ?? []).map((slot) => (
                <div key={slot.type} className="rounded-xl border border-white/10 p-3">
                  <p className="text-sm font-semibold text-[#f7f2e8]">{MEAL_SLOT_LABELS[slot.type]}</p>
                  <p className="mt-1 text-xs text-white/40">
                    {slot.items.map((item) => item.name).join(', ')}
                  </p>
                </div>
              ))}
            </div>
          </Card>
        ) : null}

        {firstWorkout ? (
          <Card className="mt-3 p-5">
            <p className="text-[10px] uppercase tracking-[0.18em] text-white/35">
              Workout preview · {DAY_LABELS[firstWorkout.day as DayKey]}
            </p>
            <p className="mt-2 text-sm font-semibold text-[#f7f2e8]">{firstWorkout.focus}</p>
            <ul className="mt-2 space-y-1 text-xs text-white/45">
              {firstWorkout.exercises.map((exercise) => (
                <li key={exercise.name}>
                  {exercise.name} · {exercise.sets} × {exercise.reps}
                </li>
              ))}
            </ul>
          </Card>
        ) : null}

        {result.citations?.length ? (
          <Card className="mt-3 p-5">
            <p className="text-[10px] uppercase tracking-[0.18em] text-white/35">Sources</p>
            <ul className="mt-2 space-y-1 text-xs text-white/45">
              {result.citations.map((citation) => (
                <li key={citation.chunkId}>
                  {citation.source} <span className="opacity-50">({citation.chunkId.slice(-6)})</span>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-[11px] leading-relaxed text-white/30">{result.disclaimer}</p>
          </Card>
        ) : null}

        <Button
          className="mt-5 h-12 w-full rounded-full text-sm font-semibold"
          onClick={() => navigate('/dashboard')}
        >
          Start my journey <ArrowRight className="size-4" />
        </Button>
        <p className="mt-3 flex items-center justify-center gap-1.5 text-center text-[11px] text-white/30">
          <Sparkles className="size-3" /> Plan RAG guidelines se generate hua hai; review karke follow karo.
        </p>
      </div>
    </div>
  );
}
