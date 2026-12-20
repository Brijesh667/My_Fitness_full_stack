import { useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import {
  CalendarDays,
  CheckCircle2,
  Circle,
  Flame,
  Scale,
  Target,
  TrendingUp
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { formatDateShort } from '@/lib/dates';
import { cn } from '@/lib/utils';
import type { DietJourneyType } from '../config';
import { isDietJourney, JOURNEY_META } from '../config';
import { useJourneyProgress, useJourneyState } from '../api';
import { JourneyHero } from '../components/journey-dashboard-parts';
import type { ProgressRange } from '../types';

const RANGE_TABS: { value: ProgressRange; label: string }[] = [
  { value: 'week', label: 'This week' },
  { value: '3w', label: '3 weeks' },
  { value: 'all', label: 'All' }
];

const TOOLTIP_STYLE = {
  background: '#0a0a0c',
  border: '1px solid rgba(255,255,255,0.12)',
  borderRadius: '12px',
  fontSize: '12px',
  color: '#f7f2e8'
};

const GRID = 'rgba(255,255,255,0.08)';
const MUTED = 'rgba(247,242,232,0.42)';

export default function JourneyProgressPage() {
  const { type: typeParam } = useParams();
  if (!isDietJourney(typeParam)) return <Navigate to="/progress" replace />;
  return <JourneyProgressView key={typeParam} type={typeParam} />;
}

function JourneyProgressView({ type }: { type: DietJourneyType }) {
  const navigate = useNavigate();
  const [range, setRange] = useState<ProgressRange>('3w');
  const stateQuery = useJourneyState();
  const progressQuery = useJourneyProgress(type, range);
  const record = stateQuery.data?.records[type];

  if (stateQuery.isLoading || progressQuery.isLoading) {
    return (
      <div className="container-page space-y-4 py-4 sm:py-6">
        <Skeleton className="h-[190px] rounded-3xl" />
        <div className="grid gap-3 xl:grid-cols-[1.35fr_0.65fr]">
          <Skeleton className="h-[300px] rounded-2xl" />
          <Skeleton className="h-[300px] rounded-2xl" />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Skeleton className="h-[220px] rounded-2xl" />
          <Skeleton className="h-[220px] rounded-2xl" />
        </div>
      </div>
    );
  }

  if (stateQuery.isError || progressQuery.isError) {
    return (
      <div className="container-page py-8">
        <ErrorState
          error={stateQuery.error ?? progressQuery.error}
          onRetry={() => {
            stateQuery.refetch();
            progressQuery.refetch();
          }}
        />
      </div>
    );
  }

  if (!record) {
    return (
      <div className="container-page py-8">
        <EmptyState
          icon={Scale}
          title={`No ${JOURNEY_META[type].label} journey yet`}
          description="Pehle onboarding complete karo, phir journey progress yahan dikhega."
          action={
            <Button
              className="rounded-full"
              onClick={() => navigate(JOURNEY_META[type].onboardingPath)}
            >
              Start {JOURNEY_META[type].label} journey
            </Button>
          }
        />
      </div>
    );
  }

  const progress = progressQuery.data;
  if (!progress) return null;

  const waistChange =
    progress.waistTrend.length >= 2
      ? progress.waistTrend[progress.waistTrend.length - 1].cm - progress.waistTrend[0].cm
      : null;

  return (
    <div className="container-page space-y-4 py-4 sm:py-6">
      <JourneyHero
        eyebrow={`${JOURNEY_META[type].label} · Journey progress`}
        title="Progress,"
        accent="not perfection."
        description="7-day average weight, waist, adherence, milestones aur weekly summaries — sab ek jagah. Daily fluctuation ko blame mat karo."
        right={
          <div
            role="tablist"
            aria-label="Date range"
            className="flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.02] p-1"
          >
            {RANGE_TABS.map((tab) => (
              <button
                key={tab.value}
                type="button"
                role="tab"
                aria-selected={range === tab.value}
                onClick={() => setRange(tab.value)}
                className={cn(
                  'min-h-9 rounded-full px-3.5 text-xs font-medium transition-colors',
                  range === tab.value
                    ? 'bg-[#e11d2e] text-white'
                    : 'text-white/50 hover:text-white'
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>
        }
      />

      {progress.isEmpty ? (
        <EmptyState
          icon={Scale}
          title="Abhi data nahi"
          description="Pehla meal log karo aur check-in me weight add karo — trend, adherence aur milestones yahan dikhenge."
          action={
            <Button
              className="rounded-full"
              onClick={() => navigate(`/journeys/${type}/log`)}
            >
              Log first meal
            </Button>
          }
        />
      ) : (
        <>
          <div className="grid gap-3 xl:grid-cols-[1.35fr_0.65fr]">
            <Card className="flex min-w-0 flex-col border-white/10 bg-[#0a0a0c] p-5 sm:p-6">
              <div className="flex flex-wrap items-end justify-between gap-2">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/30">
                    Weight trend
                  </p>
                  <h2 className="mt-1 font-display text-2xl font-bold text-[#f7f2e8]">
                    7-day average line
                  </h2>
                </div>
                <p className="text-[11px] text-white/30">{progress.rangeLabel}</p>
              </div>

              {progress.weightTrend.length >= 2 ? (
                <div className="mt-5 h-[240px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart
                      data={progress.weightTrend.map((point) => ({
                        name: formatDateShort(point.date),
                        kg: point.kg
                      }))}
                      margin={{ left: -14, right: 8, top: 8, bottom: 4 }}
                    >
                      <defs>
                        <linearGradient id="journeyWeightFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#e11d2e" stopOpacity={0.32} />
                          <stop offset="100%" stopColor="#e11d2e" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid vertical={false} stroke={GRID} />
                      <XAxis
                        dataKey="name"
                        tick={{ fontSize: 11, fill: MUTED }}
                        tickLine={false}
                        axisLine={false}
                      />
                      <YAxis
                        domain={['auto', 'auto']}
                        tick={{ fontSize: 11, fill: MUTED }}
                        tickLine={false}
                        axisLine={false}
                        width={48}
                      />
                      <Tooltip
                        contentStyle={TOOLTIP_STYLE}
                        formatter={(value) => [`${value} kg`, 'Weight']}
                      />
                      <Area
                        type="monotone"
                        dataKey="kg"
                        stroke="#e11d2e"
                        strokeWidth={2.5}
                        fill="url(#journeyWeightFill)"
                        dot={{ r: 3, fill: '#e11d2e', strokeWidth: 0 }}
                        activeDot={{ r: 5 }}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              ) : progress.weightTrend.length === 1 ? (
                <p className="mt-5 text-sm leading-relaxed text-white/45">
                  Ek entry hai ({progress.weightTrend[0].kg} kg,{' '}
                  {formatDateShort(progress.weightTrend[0].date)}) — trend ke liye 2+ weight
                  entries chahiye. Check-in me weight add karein.
                </p>
              ) : (
                <p className="mt-5 text-sm leading-relaxed text-white/40">
                  Is range me weight entries nahi — check-in me weight add karein.
                </p>
              )}

              <p className="mt-3 text-[11px] leading-relaxed text-white/30">
                {type === 'weight-loss'
                  ? 'Weight kam ho raha hai ya stable — 7-day average dekhein, ek din ke number ko nahi.'
                  : 'Weight gain gradual hona chahiye (0.25–0.5 kg/week) — waist aur strength bhi track karein.'}
              </p>
            </Card>

            <div className="grid gap-3">
              <Card className="border-white/10 bg-[#0a0a0c] p-5">
                <div className="flex items-center gap-2">
                  <TrendingUp className="size-4 text-[#e11d2e]" aria-hidden="true" />
                  <h2 className="text-sm font-semibold">Adherence</h2>
                  <Badge variant="outline" className="ml-auto border-white/15 text-white/55">
                    <Flame className="size-3 text-[#e11d2e]" aria-hidden="true" />
                    {progress.streak}-day streak
                  </Badge>
                </div>
                <p className="mt-3 font-display text-4xl font-extrabold leading-none text-[#f7f2e8]">
                  {progress.adherencePct}%
                </p>
                <Progress
                  value={progress.adherencePct}
                  label="Adherence"
                  className="mt-3 h-1.5 bg-white/10"
                />
                <p className="mt-2 text-xs text-white/45">
                  {progress.loggedDays} of {progress.totalDays} days logged
                </p>
              </Card>

              <Card className="border-white/10 bg-[#0a0a0c] p-5">
                <div className="flex items-center gap-2">
                  <Target className="size-4 text-[#e11d2e]" aria-hidden="true" />
                  <h2 className="text-sm font-semibold">Milestones</h2>
                </div>
                {progress.milestones.length ? (
                  <ul className="mt-3 space-y-3">
                    {progress.milestones.map((milestone) => (
                      <li key={milestone.label}>
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="flex items-center gap-1.5 text-white/65">
                            {milestone.done ? (
                              <CheckCircle2 className="size-3.5 text-success" aria-hidden="true" />
                            ) : (
                              <Circle className="size-3.5 text-white/25" aria-hidden="true" />
                            )}
                            {milestone.label}
                          </span>
                          <span className="text-white/35">{milestone.pct}%</span>
                        </div>
                        <Progress
                          value={milestone.pct}
                          label={milestone.label}
                          className="mt-1.5 h-1.5 bg-white/10"
                          barClassName={milestone.done ? 'bg-success' : undefined}
                        />
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-3 text-xs leading-relaxed text-white/40">
                    Weight entries add karne ke baad milestones dikhenge.
                  </p>
                )}
              </Card>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <Card className="border-white/10 bg-[#0a0a0c] p-5 sm:p-6">
              <div className="flex items-center gap-2">
                <Scale className="size-4 text-[#e11d2e]" aria-hidden="true" />
                <h2 className="text-sm font-semibold">Waist trend</h2>
              </div>
              {progress.waistTrend.length ? (
                <ul className="mt-4 space-y-2">
                  {progress.waistTrend.map((entry) => (
                    <li
                      key={entry.date}
                      className="flex items-center justify-between rounded-xl border border-white/8 bg-white/[0.02] px-3 py-2.5 text-sm"
                    >
                      <span className="text-white/45">{formatDateShort(entry.date)}</span>
                      <span className="font-display text-lg font-bold text-[#f7f2e8]">
                        {entry.cm} cm
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-4 text-sm leading-relaxed text-white/40">
                  Waist entries nahi — profile me waist (cm) update karein.
                </p>
              )}
              {type === 'weight-gain' && waistChange !== null && waistChange > 1.5 ? (
                <p className="mt-3 flex items-start gap-2 rounded-xl border border-warning/30 bg-warning/10 px-3 py-2.5 text-xs text-warning">
                  <span aria-hidden="true">⚠</span>
                  <span>
                    Too fast? Waist {waistChange.toFixed(1)} cm badhi hai — surplus thoda kam
                    karein ya strength/cardio add karein.
                  </span>
                </p>
              ) : null}
            </Card>

            <Card className="border-white/10 bg-[#0a0a0c] p-5 sm:p-6">
              <div className="flex items-center gap-2">
                <CalendarDays className="size-4 text-[#e11d2e]" aria-hidden="true" />
                <h2 className="text-sm font-semibold">Weekly summaries</h2>
              </div>
              <ul className="mt-4 space-y-2">
                {progress.weeklySummaries.map((summary) => (
                  <li
                    key={summary.week}
                    className="rounded-xl border border-white/8 bg-white/[0.02] p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-medium text-[#f7f2e8]">
                        Week {summary.week}
                      </p>
                      <span className="text-xs text-white/40">
                        {summary.weightAvgKg !== null
                          ? `avg ${summary.weightAvgKg} kg`
                          : 'no weight avg'}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] leading-relaxed text-white/40">
                      {summary.note}
                    </p>
                  </li>
                ))}
              </ul>
            </Card>
          </div>

          <Card className="border-white/10 bg-[#0a0a0c] p-5 sm:p-6">
            <div className="flex items-center gap-2">
              <Flame className="size-4 text-[#e11d2e]" aria-hidden="true" />
              <h2 className="text-sm font-semibold">Street food by week</h2>
            </div>
            <div className="mt-4 grid gap-2 sm:grid-cols-3">
              {progress.streetFoodByWeek.map((entry) => (
                <div
                  key={entry.week}
                  className="rounded-xl border border-white/8 bg-white/[0.02] p-3.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-medium text-white/60">Week {entry.week}</p>
                    <Badge variant="warning">{entry.note}</Badge>
                  </div>
                  <p className="mt-2 font-display text-3xl font-extrabold leading-none text-[#f7f2e8]">
                    {entry.count}×
                  </p>
                  <p className="mt-1 text-[11px] text-white/35">
                    Ban nahi — log karo, no guilt.
                  </p>
                </div>
              ))}
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
