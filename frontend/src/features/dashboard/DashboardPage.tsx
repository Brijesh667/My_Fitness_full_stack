import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Dumbbell, Flame, Footprints, Play, Sparkles, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { GaugeCombined } from '@/components/ui/gauge';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import { useJourneyCurrent } from '@/features/journey/api';
import { useDietLogV2 } from '@/features/diet/api';
import { useToday, useStartSession } from '@/features/workout/api';
import { useStatsRange } from '@/features/stats/api';
import { useProgressSuggestions } from '@/features/progress/api';
import { useProfileCompletion } from '@/features/auth/api';
import { JOURNEY_LABELS, MEAL_SLOT_LABELS, formatDateLong, todayKey } from '@/lib/dates';
import { formatTimer } from '@/lib/utils';
import type { MealSlotType } from '@/lib/dates';

export default function DashboardPage() {
  const navigate = useNavigate();
  const date = todayKey();
  const journeyQuery = useJourneyCurrent();
  const logQuery = useDietLogV2(date);
  const todayQuery = useToday(date);
  const statsQuery = useStatsRange(date, date);
  const suggestionQuery = useProgressSuggestions(date);
  const completionQuery = useProfileCompletion();
  const startSession = useStartSession(date);
  const [dismissedNudge, setDismissedNudge] = useState(false);

  const journey = journeyQuery.data;
  useEffect(() => {
    if (!journeyQuery.isLoading && journey === null) navigate('/journey', { replace: true });
  }, [journey, journeyQuery.isLoading, navigate]);

  if (journeyQuery.isLoading || logQuery.isLoading || todayQuery.isLoading) {
    return (
      <div className="container-page space-y-4 py-6">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-44 w-full rounded-3xl" />
        <div className="grid gap-3 sm:grid-cols-2">
          <Skeleton className="h-32 rounded-2xl" />
          <Skeleton className="h-32 rounded-2xl" />
        </div>
      </div>
    );
  }

  if (!journey) return null;

  const log = logQuery.data?.log;
  const target = journey.targets?.calories ?? log?.balance?.target ?? 0;
  const eaten = log?.totals?.calories ?? 0;
  const left = Math.max(0, target - eaten);
  const steps = statsQuery.data?.steps?.[0]?.steps ?? 0;
  const stepsTarget = journey.targets?.stepsTarget ?? 8000;
  const session = todayQuery.data?.session ?? null;
  const preview = todayQuery.data?.preview ?? null;
  const suggestion = suggestionQuery.data?.[0];
  const nudge = completionQuery.data?.missing?.[0];

  const onStart = () => {
    startSession.mutate(undefined, {
      onSuccess: () => navigate('/workout')
    });
  };

  return (
    <div className="container-page space-y-4 py-5 sm:py-7">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#e11d2e]">
            {formatDateLong(date)}
          </p>
          <h1 className="mt-1 font-display text-3xl font-extrabold text-[#f7f2e8] sm:text-4xl">
            {JOURNEY_LABELS[journey.type]}
          </h1>
          <p className="mt-1 text-sm text-white/40">
            {journey.targets
              ? `${journey.targets.calories} kcal target · ${journey.targets.weeklyWorkoutDays} workout days`
              : 'Plan generate karna baaki hai.'}
          </p>
        </div>
        <Button variant="outline" size="sm" className="rounded-full" onClick={() => navigate('/journey/review')}>
          Journey settings
        </Button>
      </header>

      <div className="grid gap-3 lg:grid-cols-[1.1fr_0.9fr]">
        <Card className="relative overflow-hidden p-5 sm:p-6">
          <div
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(80%_90%_at_100%_0%,rgba(225,29,46,0.14),transparent_65%)]"
            aria-hidden
          />
          <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-[10px] uppercase tracking-[0.18em] text-white/35">Today&apos;s calories</p>
              <p className="mt-2 font-display text-5xl font-extrabold leading-none text-[#f7f2e8]">
                {eaten}
                <span className="ml-1 font-sans text-sm font-medium text-white/30">/ {target} kcal</span>
              </p>
              <p className="mt-2 text-sm text-white/45">
                {left > 0 ? `${left} kcal baaki` : `${Math.abs(target - eaten)} kcal over`}
              </p>
              <div className="mt-4 max-w-xs">
                <Progress
                  value={target ? Math.min(100, Math.round((eaten / target) * 100)) : 0}
                  label="Calories"
                  className="h-2 bg-white/10"
                  barClassName="bg-[linear-gradient(90deg,#e11d2e,#ff5a6b)]"
                />
              </div>
            </div>
            <div className="flex justify-center">
              <GaugeCombined
                value={Math.min(eaten, target || 1)}
                max={target || 1}
                size={140}
                thickness={10}
                getValueText={() => `${target ? Math.round((eaten / target) * 100) : 0}%`}
                className="text-[#f7f2e8]"
              />
            </div>
          </div>

          <div className="relative mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {(Object.keys(MEAL_SLOT_LABELS) as MealSlotType[]).map((slot) => {
              const slotCalories = (log?.slots ?? [])
                .filter((entry) => entry.type === slot)
                .flatMap((entry) => entry.entries)
                .reduce((sum, entry) => sum + entry.calories, 0);
              return (
                <div key={slot} className="rounded-xl border border-white/10 bg-white/[0.02] p-3">
                  <p className="text-[10px] uppercase tracking-[0.14em] text-white/35">{MEAL_SLOT_LABELS[slot]}</p>
                  <p className="mt-1 text-sm font-semibold text-[#f7f2e8]">{slotCalories} kcal</p>
                </div>
              );
            })}
          </div>
        </Card>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
          <Card className="p-5">
            <div className="flex items-center justify-between">
              <p className="text-[10px] uppercase tracking-[0.18em] text-white/35">Steps</p>
              <Footprints className="size-4 text-[#e11d2e]" />
            </div>
            <p className="mt-2 font-display text-4xl font-extrabold text-[#f7f2e8]">{steps}</p>
            <p className="mt-1 text-xs text-white/40">target {stepsTarget}</p>
            <Progress value={Math.min(100, Math.round((steps / stepsTarget) * 100))} label="Steps" className="mt-3 h-1.5 bg-white/10" barClassName="bg-[#e11d2e]" />
          </Card>

          <Card className="p-5">
            <div className="flex items-center justify-between">
              <p className="text-[10px] uppercase tracking-[0.18em] text-white/35">Workout</p>
              <Dumbbell className="size-4 text-[#e11d2e]" />
            </div>
            {session?.status === 'completed' ? (
              <>
                <p className="mt-2 text-lg font-semibold text-[#f7f2e8]">Completed</p>
                <p className="mt-1 text-xs text-white/40">{formatTimer((session.durationSec ?? 0) * 1000)} gym time</p>
                <Button className="mt-3 w-full rounded-full" variant="outline" onClick={() => navigate('/workout')}>
                  View summary
                </Button>
              </>
            ) : session?.status === 'in_progress' ? (
              <>
                <p className="mt-2 text-lg font-semibold text-[#f7f2e8]">In progress</p>
                <p className="mt-1 text-xs text-white/40">
                  {session.completedSets}/{session.plannedSets} sets · {formatTimer(session.elapsedMs)}
                </p>
                <Button className="mt-3 w-full rounded-full" onClick={() => navigate('/workout')}>
                  Continue <ArrowRight className="size-4" />
                </Button>
              </>
            ) : preview?.isRestDay ? (
              <p className="mt-3 text-sm text-white/45">Aaj rest day hai — walk ya stretch karo.</p>
            ) : (
              <>
                <p className="mt-2 text-lg font-semibold text-[#f7f2e8]">Ready</p>
                <p className="mt-1 text-xs text-white/40">{preview?.plannedSets ?? 0} sets planned</p>
                <Button className="mt-3 w-full rounded-full" onClick={onStart} disabled={startSession.isPending}>
                  <Play className="size-4" /> {startSession.isPending ? 'Starting…' : 'Start workout'}
                </Button>
              </>
            )}
          </Card>
        </div>
      </div>

      {suggestion ? (
        <Card className="p-4 sm:p-5">
          <p className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#e11d2e]">
            <Sparkles className="size-3.5" /> AI suggestion
          </p>
          <p className="mt-2 text-sm leading-relaxed text-white/60">{suggestion.text}</p>
          {suggestion.citation ? (
            <p className="mt-2 text-[11px] text-white/30">
              Source: {suggestion.citation.source} ({suggestion.citation.chunkId.slice(-6)})
            </p>
          ) : null}
        </Card>
      ) : null}

      {nudge && !dismissedNudge ? (
        <Card className="flex items-start justify-between gap-3 border-[#e11d2e]/25 bg-[#e11d2e]/5 p-4">
          <div>
            <p className="text-sm font-semibold text-[#f7f2e8]">{nudge.label} add karo</p>
            <p className="mt-1 text-xs text-white/45">{nudge.why}</p>
            <Link to="/profile" className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-[#e11d2e]">
              Complete profile <ArrowRight className="size-3" />
            </Link>
          </div>
          <button type="button" aria-label="Dismiss" onClick={() => setDismissedNudge(true)} className="text-white/30 hover:text-white">
            <X className="size-4" />
          </button>
        </Card>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2">
        <Link to="/diet" className="group">
          <Card className="flex items-center justify-between p-4 transition-colors group-hover:border-[#e11d2e]/30">
            <div>
              <p className="text-sm font-semibold text-[#f7f2e8]">Log today&apos;s food</p>
              <p className="mt-1 text-xs text-white/40">4 slots · timestamped entries</p>
            </div>
            <Flame className="size-5 text-[#e11d2e]" />
          </Card>
        </Link>
        <Link to="/progress" className="group">
          <Card className="flex items-center justify-between p-4 transition-colors group-hover:border-[#e11d2e]/30">
            <div>
              <p className="text-sm font-semibold text-[#f7f2e8]">Weekly progress</p>
              <p className="mt-1 text-xs text-white/40">Calories · steps · weight · health</p>
            </div>
            <ArrowRight className="size-5 text-[#e11d2e]" />
          </Card>
        </Link>
      </div>
    </div>
  );
}
