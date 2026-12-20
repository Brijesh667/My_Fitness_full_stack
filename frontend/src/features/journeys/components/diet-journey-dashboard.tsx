import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  Dumbbell,
  Flame,
  Moon,
  Sparkles,
  Target,
  TrendingUp,
  UtensilsCrossed
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { grantWorkoutAccess } from '@/features/workout/access';
import { cn, formatNumber } from '@/lib/utils';
import type { DietJourneyType } from '../config';
import { JOURNEY_META } from '../config';
import { useJourneyMetrics, useJourneyReview, useJourneyState } from '../api';
import { LOSS_WEEKS, GAIN_WEEKS } from '../mock';
import type { JourneyRecord } from '../types';
import { SafetyBanner } from './safety-screens';
import {
  Checklist,
  DashboardCard,
  JourneyHero,
  LockedWhen,
  StatusPill,
  SuggestionsList,
  TimelineChips
} from './journey-dashboard-parts';

const WORKOUT_ITEMS: Record<DietJourneyType, string[]> = {
  'weight-loss': [
    'Walk 30 min (150 min/week)',
    'Strength: sit-to-stand 2×8',
    'Strength: wall push-up 2×8',
    'Strength: band row 2×10'
  ],
  'weight-gain': [
    'Squat 2×10',
    'Wall push-up 2×10',
    'Band row 2×10',
    'Protein + snack after session'
  ]
};

function dashboardCopy(type: DietJourneyType, record: JourneyRecord) {
  if (type === 'weight-loss') {
    const phase = LOSS_WEEKS[Math.min(record.week - 1, LOSS_WEEKS.length - 1)];
    return {
      focus: 'Aaj: protein at breakfast + 10-min walk',
      phase: phase?.focus ?? '',
      targetsExtra: 'Water 8 glass',
      targetsSummary: record.plan.targets
        ? `${formatNumber(record.plan.targets.caloriesMin)}–${formatNumber(record.plan.targets.caloriesMax)} kcal · Protein ${record.plan.targets.proteinMinG}–${record.plan.targets.proteinMaxG} g · Water 8 glass`
        : 'Add weight and height to calculate targets.',
      workoutTitle: "Today's workout",
      streetTag: 'Limit',
      streetSummary: (count: number) =>
        `${count} of max 2–3 this week · Street food ban nahi, limit hai. Log karo, no guilt.`,
      checkinSub: "Complete today's check-in",
      checkinDone: 'Check-in done ✓ — kal milte hain.',
      logTitle: 'Log every meal + evening check-in'
    };
  }
  const phase = GAIN_WEEKS[Math.min(record.week - 1, GAIN_WEEKS.length - 1)];
  return {
    focus: 'Aaj: smoothie between meals + 2 sets squats',
    phase: phase?.focus ?? '',
    targetsExtra: '3 meals + 2–3 snacks',
    targetsSummary: record.plan.targets
      ? `${formatNumber(record.plan.targets.caloriesMin)}–${formatNumber(record.plan.targets.caloriesMax)} kcal · Protein ${record.plan.targets.proteinMinG}–${record.plan.targets.proteinMaxG} g · 3 meals + 2–3 snacks`
      : 'Add weight and height to calculate targets.',
    workoutTitle: 'Strength',
    streetTag: 'Not primary surplus',
    streetSummary: (count: number) =>
      `${count}× this week · Street food se calorie-dense nutrient-dense foods better hain. Khaya to log karo, no guilt.`,
    checkinSub: 'Appetite + digestion check',
    checkinDone: 'Check-in done ✓ — kal milte hain.',
    logTitle: 'Log meals + add a calorie-dense snack'
  };
}

export function DietJourneyDashboard({ type }: { type: DietJourneyType }) {
  const navigate = useNavigate();
  const stateQuery = useJourneyState();
  const record = stateQuery.data?.records[type];
  const metricsQuery = useJourneyMetrics(type);
  const reviewQuery = useJourneyReview(type, record?.week ?? 1);

  if (stateQuery.isLoading || metricsQuery.isLoading) {
    return (
      <div className="container-page space-y-4 py-4 sm:py-6">
        <Skeleton className="h-[200px] rounded-3xl" />
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <Skeleton key={index} className="h-[180px] rounded-2xl" />
          ))}
        </div>
      </div>
    );
  }

  if (stateQuery.isError || metricsQuery.isError) {
    return (
      <div className="container-page py-8">
        <ErrorState
          error={stateQuery.error ?? metricsQuery.error}
          onRetry={() => {
            stateQuery.refetch();
            metricsQuery.refetch();
          }}
        />
      </div>
    );
  }

  if (!record) {
    const meta = JOURNEY_META[type];
    return (
      <div className="container-page py-8">
        <EmptyState
          icon={Sparkles}
          title={`No ${meta.label} journey yet`}
          description="Onboarding complete karo — 2–3 minute me safe plan ban jayega."
          action={
            <Button onClick={() => navigate(meta.onboardingPath)} className="rounded-full">
              Start {meta.label} journey
            </Button>
          }
        />
      </div>
    );
  }

  const meta = JOURNEY_META[type];
  const metrics = metricsQuery.data;
  const copy = dashboardCopy(type, record);
  const triage = record.triage;
  const locked = triage.level !== 'green';
  const targets = record.plan.targets;
  const todaySections = metrics?.todayLogSections ?? 0;
  const logPct = Math.round((todaySections / 6) * 100);
  const streak = metrics?.streak ?? 0;
  const streetCount = metrics?.weekStreetFoodCount ?? 0;
  const todayCheckinDone = Boolean(metrics?.todayCheckinDone);
  const latestCheckin = metrics?.latestCheckin ?? null;
  const review = reviewQuery.data;
  const logPath = `/journeys/${type}/log`;

  return (
    <div className="container-page space-y-4 py-4 sm:py-6">
      <JourneyHero
        eyebrow={meta.eyebrow}
        title={`Week ${record.week} of 3.`}
        description={`${meta.tagline} · Overall goal: ${record.plan.overallGoal ?? 'safe gradual change'}${
          record.plan.safeRate ? ` · Safe rate ${record.plan.safeRate}` : ''
        }`}
        right={
          <>
            <StatusPill triage={triage} status={record.status} />
            <Badge variant="outline" className="border-white/15 text-white/60">
              <Flame className="size-3 text-[#e11d2e]" aria-hidden="true" />
              {streak}-day streak
            </Badge>
          </>
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        {record.plan.overallGoal ? (
          <span className="rounded-full border border-white/10 bg-white/[0.02] px-3 py-1 text-xs text-white/60">
            {record.plan.overallGoal} (overall)
          </span>
        ) : null}
        {record.plan.milestoneLabel ? (
          <span className="rounded-full border border-success/30 bg-success/10 px-3 py-1 text-xs font-medium text-success">
            3-week milestone: {record.plan.milestoneLabel}
          </span>
        ) : null}
        <TimelineChips week={record.week} completedWeeks={record.completedWeeks} />
      </div>

      {triage.level !== 'green' ? (
        <SafetyBanner triage={triage} onManageProfile={() => navigate('/profile')} />
      ) : null}

      {triage.level === 'red' ? (
        <div className="rounded-3xl border border-destructive/30 bg-destructive/[0.06] p-5 text-sm leading-relaxed text-white/60 sm:p-6">
          Plan hidden. Aapki safety ke liye hum abhi plan nahi dikha rahe — pehle
          clinician/urgent care se milein aur apni health details profile me update karein.
        </div>
      ) : (
        <LockedWhen locked={locked}>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            <DashboardCard title="Today's focus" icon={Sparkles}>
              <p className="text-sm font-medium text-[#f7f2e8]">{copy.focus}</p>
              {copy.phase ? (
                <p className="mt-1.5 text-xs leading-relaxed text-white/40">{copy.phase}</p>
              ) : null}
            </DashboardCard>

            <DashboardCard
              title="Daily targets"
              icon={Target}
              action={
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-8 rounded-full px-3 text-white/50 hover:bg-white/[0.05] hover:text-white"
                  onClick={() => navigate(`/journeys/onboarding/${type}?edit=1`)}
                >
                  Edit
                </Button>
              }
            >
              <p className="text-sm leading-relaxed text-white/65">{copy.targetsSummary}</p>
              {targets ? (
                <p className="mt-2 text-[11px] text-white/35">
                  {copy.targetsExtra} · {record.plan.activity}
                </p>
              ) : null}
            </DashboardCard>

            <DashboardCard title="Meal log" icon={UtensilsCrossed}>
              <p className="text-sm font-medium text-[#f7f2e8]">
                {todaySections} of 6 logged today
              </p>
              <Progress
                value={logPct}
                label="Today's meal log progress"
                className="mt-2.5 h-1.5 bg-white/10"
              />
              <div className="mt-4">
                <Button size="sm" className="rounded-full" onClick={() => navigate(logPath)}>
                  Log meals <ArrowRight className="size-3.5" aria-hidden="true" />
                </Button>
              </div>
            </DashboardCard>

            <DashboardCard title={copy.workoutTitle} icon={Dumbbell}>
              <Checklist items={WORKOUT_ITEMS[type]} />
              <div className="mt-3">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="rounded-full border-white/12 text-white/60 hover:bg-white/[0.05] hover:text-white"
                  onClick={() => {
                    grantWorkoutAccess();
                    navigate('/workout');
                  }}
                >
                  Open gym session <ArrowRight className="size-3.5" aria-hidden="true" />
                </Button>
              </div>
            </DashboardCard>

            <DashboardCard
              title="Street food this week"
              icon={AlertTriangle}
              action={
                <Badge variant="warning" className="border-warning/30 bg-warning/15">
                  {copy.streetTag}
                </Badge>
              }
            >
              <p className="font-display text-3xl font-extrabold leading-none text-[#f7f2e8]">
                {streetCount}
              </p>
              <p className="mt-2 text-xs leading-relaxed text-white/45">
                {copy.streetSummary(streetCount)}
              </p>
              <div className="mt-3">
                <Button
                  variant="ghost"
                  size="sm"
                  className="rounded-full px-3 text-white/50 hover:bg-white/[0.05] hover:text-white"
                  onClick={() => navigate(`/journeys/${type}/progress`)}
                >
                  View logs
                </Button>
              </div>
            </DashboardCard>

            <DashboardCard
              title="Evening check-in"
              icon={todayCheckinDone ? CheckCircle2 : Moon}
              action={
                todayCheckinDone ? (
                  <Badge variant="success">Done</Badge>
                ) : null
              }
            >
              <p
                className={cn(
                  'text-sm font-medium',
                  todayCheckinDone ? 'text-success' : 'text-[#f7f2e8]'
                )}
              >
                {todayCheckinDone ? copy.checkinDone : copy.checkinSub}
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-white/40">
                60 second ka chhota form — summary + kal ke 3 suggestions.
              </p>
              <div className="mt-4">
                <Button
                  size="sm"
                  variant={todayCheckinDone ? 'outline' : 'default'}
                  className={cn(
                    'rounded-full',
                    todayCheckinDone && 'border-white/12 text-white/60 hover:bg-white/[0.05] hover:text-white'
                  )}
                  onClick={() => navigate(`/journeys/${type}/checkin`)}
                >
                  {todayCheckinDone ? 'View check-in' : 'Check in'}
                </Button>
              </div>
            </DashboardCard>

            <DashboardCard title="Next-day suggestions" icon={Sparkles}>
              {latestCheckin?.suggestions?.length ? (
                <SuggestionsList
                  suggestions={latestCheckin.suggestions}
                  acceptedIds={latestCheckin.acceptedIds}
                  compact
                />
              ) : (
                <>
                  <p className="text-xs leading-relaxed text-white/45">
                    Check-in complete karo — kal ke liye 3 chhote suggestions (add · swap · habit)
                    yahan aa jayenge.
                  </p>
                  <div className="mt-3">
                    <Button
                      variant="outline"
                      size="sm"
                      className="rounded-full border-white/12 text-white/60 hover:bg-white/[0.05] hover:text-white"
                      onClick={() => navigate(`/journeys/${type}/checkin`)}
                    >
                      Open check-in
                    </Button>
                  </div>
                </>
              )}
            </DashboardCard>

            <DashboardCard title="Weekly review" icon={CalendarDays}>
              <p className="text-sm font-medium text-[#f7f2e8]">
                Week {record.week} {review?.weightAvgKg ? `· avg ${review.weightAvgKg} kg` : 'review'}
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-white/40">
                {review?.hasData
                  ? `Adherence ${review.adherence.daysLogged}/7 days · ${review.adjustmentNote}`
                  : 'Weight + logs se weekly summary aur agla focus.'}
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="rounded-full border-white/12 text-white/60 hover:bg-white/[0.05] hover:text-white"
                  onClick={() => navigate(`/journeys/${type}/review`)}
                >
                  <TrendingUp className="size-3.5" aria-hidden="true" /> Weekly review
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="rounded-full px-3 text-white/45 hover:bg-white/[0.05] hover:text-white"
                  onClick={() => navigate(`/journeys/${type}/progress`)}
                >
                  Progress
                </Button>
              </div>
            </DashboardCard>
          </div>
        </LockedWhen>
      )}

      {latestCheckin?.healthIssue ? (
        <section className="rounded-2xl border border-warning/25 bg-warning/[0.06] p-4 text-xs leading-relaxed text-warning">
          <p className="flex items-start gap-2">
            <ClipboardCheck className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            Last check-in me health issue note tha: {latestCheckin.healthNote || 'health problem'}.
            Agar symptoms continue hain to clinician se milein.
          </p>
        </section>
      ) : null}
    </div>
  );
}
