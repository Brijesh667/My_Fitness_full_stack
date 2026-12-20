import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CalendarDays,
  Dumbbell,
  Flame,
  Home,
  Sparkles,
  TrendingUp
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { useJourneyState } from '../api';
import { JOURNEY_META } from '../config';
import { grantWorkoutAccess } from '@/features/workout/access';
import { usePlan } from '@/features/plan/api';
import { useAnalytics } from '@/features/progress/api';
import {
  DAY_LABELS,
  MUSCLE_LABELS,
  dayKeyFromDateKey,
  formatDateShort,
  todayKey
} from '@/lib/dates';
import { formatDurationMin } from '@/lib/utils';
import { AdvisoryNotes } from '../components/safety-screens';
import {
  DashboardCard,
  JourneyHero,
  StatusPill
} from '../components/journey-dashboard-parts';

function weekNumber(startedAt: string, today: string) {
  const start = new Date(`${startedAt}T12:00:00`).getTime();
  const now = new Date(`${today}T12:00:00`).getTime();
  const diffDays = Math.floor((now - start) / (24 * 60 * 60 * 1000));
  return Math.min(4, Math.max(1, Math.floor(diffDays / 7) + 1));
}

export default function HomeWorkoutDashboardPage() {
  const navigate = useNavigate();
  const stateQuery = useJourneyState();
  const planQuery = usePlan();
  const summaryQuery = useAnalytics('week');
  const record = stateQuery.data?.records.home;

  if (stateQuery.isLoading) {
    return (
      <div className="container-page space-y-4 py-4 sm:py-6">
        <Skeleton className="h-[200px] rounded-3xl" />
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 5 }).map((_, index) => (
            <Skeleton key={index} className="h-[170px] rounded-2xl" />
          ))}
        </div>
      </div>
    );
  }

  if (stateQuery.isError) {
    return (
      <div className="container-page py-8">
        <ErrorState error={stateQuery.error} onRetry={() => stateQuery.refetch()} />
      </div>
    );
  }

  if (!record) {
    return (
      <div className="container-page py-8">
        <EmptyState
          icon={Home}
          title="No Home Workout journey yet"
          description="Onboarding complete karo — ghar par bina gym ke simple plan ban jayega."
          action={
            <Button
              className="rounded-full"
              onClick={() => navigate(JOURNEY_META.home.onboardingPath)}
            >
              Start Home Workout journey
            </Button>
          }
        />
      </div>
    );
  }

  const today = todayKey();
  const todayDay = dayKeyFromDateKey(today);
  const currentWeek = weekNumber(record.startedAt, today);
  const plan = planQuery.data;
  const planDay = plan?.days.find((day) => day.day === todayDay);
  const todayExercises = planDay?.muscles.flatMap((group) => group.exercises) ?? [];
  const planIsEmpty = plan ? plan.days.every((day) => day.muscles.length === 0) : false;
  const trainingDays = plan?.days.filter((day) => day.muscles.length > 0) ?? [];
  const summary = summaryQuery.data;
  const streak = summary?.streak.current ?? 0;
  const sessions =
    summary && summary.avgSessionMin > 0 ? Math.round(summary.gymTimeMin / summary.avgSessionMin) : 0;
  const equipment =
    record.answers.homeEquipment?.filter((item) => item !== 'None').join(', ') ||
    'No equipment — bodyweight only';

  const startWorkout = () => {
    grantWorkoutAccess();
    navigate('/workout');
  };

  return (
    <div className="container-page space-y-4 py-4 sm:py-6">
      <JourneyHero
        eyebrow={JOURNEY_META.home.eyebrow}
        title={`Home Fit · Week ${currentWeek}.`}
        description={`${JOURNEY_META.home.tagline} · ${record.plan.durationLabel}${
          record.plan.overallGoal ? ` · ${record.plan.overallGoal}` : ''
        }`}
        right={
          <>
            <StatusPill triage={record.triage} status={record.status} />
            <Badge variant="outline" className="border-white/15 text-white/60">
              <Flame className="size-3 text-[#e11d2e]" aria-hidden="true" />
              {streak}-day streak
            </Badge>
          </>
        }
      />

      <AdvisoryNotes notes={record.triage.notes} />

      {planIsEmpty ? (
        <EmptyState
          icon={Home}
          title="Set your home plan"
          description="Abhi aapka week empty hai — bodyweight, bands ya dumbbell exercises se apna home plan set karein."
          action={
            <Button className="rounded-full" onClick={() => navigate('/plan')}>
              Set your home plan <ArrowRight className="size-4" aria-hidden="true" />
            </Button>
          }
        />
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <DashboardCard title="Today's workout" icon={Dumbbell}>
          <p className="text-xs uppercase tracking-[0.14em] text-white/35">
            {DAY_LABELS[todayDay]} · {record.plan.sessionMinutes ?? 20} min
          </p>
          {todayExercises.length ? (
            <>
              <ul className="mt-2 space-y-1 text-sm text-white/70">
                {todayExercises.slice(0, 5).map((exercise) => (
                  <li key={exercise._id}>• {exercise.name}</li>
                ))}
                {todayExercises.length > 5 ? (
                  <li className="text-xs text-white/35">
                    +{todayExercises.length - 5} more exercises
                  </li>
                ) : null}
              </ul>
              <div className="mt-4">
                <Button size="sm" className="rounded-full" onClick={startWorkout}>
                  Start workout <ArrowRight className="size-3.5" aria-hidden="true" />
                </Button>
              </div>
            </>
          ) : (
            <>
              <p className="mt-2 text-sm text-white/55">
                {planQuery.isLoading
                  ? 'Plan load ho raha hai…'
                  : planQuery.isError
                    ? 'Plan load nahi hua — weekly plan kholkar check karein.'
                    : 'Aaj ke liye koi exercise scheduled nahi hai.'}
              </p>
              <div className="mt-4">
                <Button
                  size="sm"
                  variant="outline"
                  className="rounded-full border-white/12 text-white/60 hover:bg-white/[0.05] hover:text-white"
                  onClick={() => navigate(`/plan/${todayDay}`)}
                >
                  Set today&apos;s plan
                </Button>
              </div>
            </>
          )}
        </DashboardCard>

        <DashboardCard title="This week's plan" icon={CalendarDays}>
          {trainingDays.length ? (
            <>
              <div className="flex flex-wrap gap-1.5">
                {trainingDays.map((day) => {
                  const count = day.muscles.reduce(
                    (total, group) => total + group.exercises.length,
                    0
                  );
                  return (
                    <span
                      key={day.day}
                      className="rounded-full border border-[#e11d2e]/25 bg-[#e11d2e]/8 px-2.5 py-1 text-[11px] font-medium text-[#e11d2e]"
                    >
                      {DAY_LABELS[day.day].slice(0, 3)} · {count} ex
                    </span>
                  );
                })}
              </div>
              <p className="mt-2 text-xs text-white/40">
                {trainingDays.length} training day{trainingDays.length === 1 ? '' : 's'} ·{' '}
                {record.plan.overallGoal ?? 'Home fitness'}
              </p>
            </>
          ) : (
            <p className="text-sm text-white/55">
              {planQuery.isLoading
                ? 'Plan load ho raha hai…'
                : planQuery.isError
                  ? 'Plan load nahi hua — weekly plan kholkar check karein.'
                  : 'Abhi koi day set nahi hai.'}
            </p>
          )}
          <div className="mt-4">
            <Button
              size="sm"
              variant="outline"
              className="rounded-full border-white/12 text-white/60 hover:bg-white/[0.05] hover:text-white"
              onClick={() => navigate('/plan')}
            >
              Open weekly plan <ArrowRight className="size-3.5" aria-hidden="true" />
            </Button>
          </div>
        </DashboardCard>

        <DashboardCard title="Progress snapshot" icon={TrendingUp}>
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-xl border border-white/10 bg-white/[0.02] p-2.5">
              <p className="font-display text-2xl font-bold text-[#f7f2e8]">{streak}</p>
              <p className="text-[10px] uppercase tracking-[0.12em] text-white/35">Streak</p>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/[0.02] p-2.5">
              <p className="font-display text-2xl font-bold text-[#f7f2e8]">{sessions}</p>
              <p className="text-[10px] uppercase tracking-[0.12em] text-white/35">Sessions</p>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/[0.02] p-2.5">
              <p className="font-display text-2xl font-bold text-[#f7f2e8]">
                {formatDurationMin(summary?.gymTimeMin ?? 0)}
              </p>
              <p className="text-[10px] uppercase tracking-[0.12em] text-white/35">Minutes</p>
            </div>
          </div>
          <p className="mt-2 text-xs text-white/40">
            {summary
              ? `Consistency ${summary.consistencyPct}% is week`
              : summaryQuery.isError
                ? 'Progress snapshot abhi load nahi hua.'
                : 'Sessions complete karte hi snapshot update hoga.'}
          </p>
          <div className="mt-4">
            <Button
              size="sm"
              variant="outline"
              className="rounded-full border-white/12 text-white/60 hover:bg-white/[0.05] hover:text-white"
              onClick={() => navigate('/progress')}
            >
              View progress <ArrowRight className="size-3.5" aria-hidden="true" />
            </Button>
          </div>
        </DashboardCard>

        <DashboardCard title="Equipment reminder" icon={Home}>
          <p className="text-sm font-medium text-[#f7f2e8]">Aaj: {equipment}</p>
          <p className="mt-1.5 text-xs leading-relaxed text-white/40">
            Level: {record.answers.homeLevel ?? 'beginner'} · {record.answers.homeDaysPerWeek ?? 4}{' '}
            days/week · {record.answers.homeMinutes ?? 20} min
          </p>
        </DashboardCard>

        <DashboardCard title="Motivation" icon={Sparkles}>
          <p className="text-sm leading-relaxed text-white/70">
            {streak >= 2
              ? `You moved ${streak} days in a row — great! Chhote sessions bhi count hote hain.`
              : 'Ek chhota 15-min session bhi counts — aaj shuru karein, no pressure.'}
          </p>
          <p className="mt-2 text-xs text-white/40">
            {record.answers.homeGoal === 'mobility'
              ? 'Mobility work recovery ke liye bhi zaroori hai.'
              : 'Har session ke baad 1 line note likhein — pattern dikhega.'}
          </p>
        </DashboardCard>

        {plan && !planIsEmpty && todayExercises.length ? (
          <DashboardCard title="Today's muscles" icon={Dumbbell}>
            <div className="flex flex-wrap gap-1.5">
              {planDay?.muscles.map((group) => (
                <span
                  key={group.muscle}
                  className="rounded-full border border-white/10 bg-white/[0.02] px-2.5 py-1 text-[11px] text-white/60"
                >
                  {MUSCLE_LABELS[group.muscle]} · {group.exercises.length}
                </span>
              ))}
            </div>
            <p className="mt-2 text-xs text-white/40">
              {formatDateShort(today)} · Home session {record.plan.sessionMinutes ?? 20} min
            </p>
          </DashboardCard>
        ) : null}
      </div>
    </div>
  );
}
