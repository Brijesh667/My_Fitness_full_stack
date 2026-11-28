import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import { ErrorState } from '@/components/error-state';
import {
  DAY_KEYS,
  DAY_LABELS,
  MUSCLE_LABELS,
  dayKeyFromDateKey,
  formatDateShort
} from '@/lib/dates';
import { cn, formatDurationMin, formatNumber } from '@/lib/utils';
import type { HeatmapResponse } from '@/lib/types';
import { useAnalytics, useHeatmap } from './api';

const RED = '#e11d2e';
const GRID = 'rgba(255,255,255,0.08)';
const MUTED = 'rgba(247,242,232,0.42)';

const tooltipStyle = {
  background: '#0a0a0c',
  border: '1px solid rgba(255,255,255,0.12)',
  borderRadius: '12px',
  fontSize: '12px',
  color: '#f7f2e8'
};

type Analytics = ReturnType<typeof useAnalytics>['data'];

function MuscleChart({ summary }: { summary: Analytics }) {
  const data = (summary?.muscles ?? []).map((muscle) => ({
    name: MUSCLE_LABELS[muscle.muscle],
    pct: muscle.pct
  }));

  if (!data.length) {
    return <p className="py-12 text-center text-sm text-white/30">No muscle data in this range.</p>;
  }

  return (
    <div style={{ height: Math.max(220, Math.min(360, data.length * 28)) }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ left: 4, right: 20, top: 4, bottom: 4 }}>
          <CartesianGrid horizontal={false} stroke={GRID} />
          <XAxis
            type="number"
            domain={[0, 100]}
            tick={{ fontSize: 11, fill: MUTED }}
            tickLine={false}
            axisLine={false}
            unit="%"
          />
          <YAxis
            type="category"
            dataKey="name"
            width={82}
            tick={{ fontSize: 11, fill: MUTED }}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip
            contentStyle={tooltipStyle}
            cursor={{ fill: 'rgba(255,255,255,0.04)' }}
            formatter={(value) => [`${value}%`, 'Completed']}
          />
          <Bar dataKey="pct" fill={RED} radius={[0, 6, 6, 0]} barSize={12} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

function WeekdayChart({ summary }: { summary: Analytics }) {
  const data = (summary?.weekdays ?? []).map((day) => ({
    name: DAY_LABELS[day.day].slice(0, 3),
    pct: day.pct
  }));

  if (!data.some((day) => day.pct > 0)) {
    return <p className="py-12 text-center text-sm text-white/30">No weekday data in this range.</p>;
  }

  return (
    <div className="h-[230px]">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ left: -22, right: 4, top: 4, bottom: 4 }}>
          <CartesianGrid vertical={false} stroke={GRID} />
          <XAxis dataKey="name" tick={{ fontSize: 11, fill: MUTED }} tickLine={false} axisLine={false} />
          <YAxis
            domain={[0, 100]}
            tick={{ fontSize: 11, fill: MUTED }}
            tickLine={false}
            axisLine={false}
            unit="%"
          />
          <Tooltip
            contentStyle={tooltipStyle}
            cursor={{ fill: 'rgba(255,255,255,0.04)' }}
            formatter={(value) => [`${value}%`, 'Consistency']}
          />
          <Bar dataKey="pct" fill={RED} radius={[6, 6, 0, 0]} barSize={20} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

function TrendChart({ summary }: { summary: Analytics }) {
  const data = (summary?.trend ?? []).map((point) => ({
    name: formatDateShort(point.weekStart),
    pct: point.pct
  }));

  if (!data.length) {
    return <p className="py-12 text-center text-sm text-white/30">No trend data in this range.</p>;
  }

  return (
    <div className="h-[260px]">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ left: -22, right: 8, top: 8, bottom: 4 }}>
          <defs>
            <linearGradient id="progressTrendFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={RED} stopOpacity={0.35} />
              <stop offset="100%" stopColor={RED} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke={GRID} />
          <XAxis
            dataKey="name"
            tick={{ fontSize: 10, fill: MUTED }}
            tickLine={false}
            axisLine={false}
          />
          <YAxis
            domain={[0, 100]}
            tick={{ fontSize: 11, fill: MUTED }}
            tickLine={false}
            axisLine={false}
            unit="%"
          />
          <Tooltip
            contentStyle={tooltipStyle}
            formatter={(value) => [`${value}%`, 'Consistency']}
          />
          <Area
            type="monotone"
            dataKey="pct"
            stroke={RED}
            strokeWidth={2.5}
            fill="url(#progressTrendFill)"
            dot={{ r: 3, fill: RED, strokeWidth: 0 }}
            activeDot={{ r: 5 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

function intensityClass(pct: number | null) {
  if (pct === null) return 'border border-white/10 bg-transparent';
  if (pct <= 0) return 'bg-white/[0.04]';
  if (pct < 25) return 'bg-[#e11d2e]/15';
  if (pct < 50) return 'bg-[#e11d2e]/30';
  if (pct < 75) return 'bg-[#e11d2e]/50';
  return 'bg-[#e11d2e]';
}

function Heatmap({ data }: { data: HeatmapResponse | undefined }) {
  const weeks = useMemo(() => {
    if (!data?.heatmap.length) return [];
    const firstIndex = DAY_KEYS.indexOf(dayKeyFromDateKey(data.heatmap[0].date));
    const padded: (HeatmapResponse['heatmap'][number] | null)[] = [
      ...Array.from({ length: firstIndex }, () => null),
      ...data.heatmap
    ];
    const result = [];
    for (let index = 0; index < padded.length; index += 7) {
      result.push(padded.slice(index, index + 7));
    }
    return result;
  }, [data]);

  if (!weeks.length) {
    return <p className="py-12 text-center text-sm text-white/30">No training history yet.</p>;
  }

  return (
    <div>
      <div className="overflow-x-auto pb-1">
        <div className="flex w-max gap-1">
          <div className="mr-1 flex flex-col justify-between py-0.5 text-[9px] text-white/30">
            {['M', 'W', 'F'].map((label) => (
              <span key={label}>{label}</span>
            ))}
          </div>
          {weeks.map((week, weekIndex) => (
            <div key={weekIndex} className="flex flex-col gap-1">
              {week.map((day, dayIndex) =>
                day ? (
                  <div
                    key={day.date}
                    title={`${day.date}: ${day.pct === null ? 'rest day' : `${day.pct}%`}`}
                    aria-label={`${day.date}: ${day.pct === null ? 'rest day' : `${day.pct}% complete`}`}
                    className={cn('h-3.5 w-3.5 rounded-[3px]', intensityClass(day.pct))}
                  />
                ) : (
                  <div key={`empty-${dayIndex}`} className="h-3.5 w-3.5" />
                )
              )}
            </div>
          ))}
        </div>
      </div>
      <div className="mt-3 flex items-center justify-end gap-1.5 text-[10px] text-white/30">
        <span>Less</span>
        <span className="h-3 w-3 rounded-[2px] bg-white/[0.04]" />
        <span className="h-3 w-3 rounded-[2px] bg-[#e11d2e]/15" />
        <span className="h-3 w-3 rounded-[2px] bg-[#e11d2e]/30" />
        <span className="h-3 w-3 rounded-[2px] bg-[#e11d2e]/50" />
        <span className="h-3 w-3 rounded-[2px] bg-[#e11d2e]" />
        <span>More</span>
        <span className="ml-2 h-3 w-3 rounded-[2px] border border-white/10" />
        <span>Rest</span>
      </div>
    </div>
  );
}

export default function ProgressPage() {
  const navigate = useNavigate();
  const [range, setRange] = useState<'week' | 'month'>('week');
  const summaryQuery = useAnalytics(range);
  const heatmapQuery = useHeatmap(120);

  const summary = summaryQuery.data;
  const isLoading = summaryQuery.isLoading || heatmapQuery.isLoading;
  const isError = summaryQuery.isError || heatmapQuery.isError;

  const dateRange = summary
    ? `${formatDateShort(summary.range.from)} – ${formatDateShort(summary.range.to)}`
    : '—';

  return (
    <div className="container-page space-y-4 py-4 sm:py-6">
      <section className="relative isolate overflow-hidden rounded-3xl border border-white/10 bg-[#0a0a0c] p-6 sm:p-8">
        <div
          className="pointer-events-none absolute -right-28 -top-28 size-[24rem] rounded-full bg-[#e11d2e]/10 blur-[120px]"
          aria-hidden="true"
        />

        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-white/35">
              Training analytics
            </p>
            <h1 className="mt-2 font-display text-[clamp(2.8rem,5vw,4.2rem)] font-extrabold leading-[0.88] tracking-[-0.015em] text-[#f7f2e8]">
              Progress,
              <span className="mt-1 block italic text-[#e11d2e]">not perfection.</span>
            </h1>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-white/45">
              Every logged set is evidence. See the trend, protect the streak, and keep showing up.
            </p>
          </div>

          <div className="flex flex-col items-start gap-2 lg:items-end">
            <div
              className="flex items-center gap-5 border-b border-white/10"
              role="group"
              aria-label="Date range"
            >
              {(['week', 'month'] as const).map((value) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={range === value}
                  onClick={() => setRange(value)}
                  className={cn(
                    'relative pb-2 text-sm font-medium transition-colors',
                    range === value
                      ? 'text-[#f7f2e8]'
                      : 'text-white/35 hover:text-white/70'
                  )}
                >
                  {value === 'week' ? 'This week' : '30 days'}
                  <span
                    className={cn(
                      'absolute inset-x-0 -bottom-px h-0.5 rounded-full bg-[#e11d2e] transition-opacity',
                      range === value ? 'opacity-100' : 'opacity-0'
                    )}
                  />
                </button>
              ))}
            </div>
            <p className="text-[11px] text-white/30">{dateRange}</p>
          </div>
        </div>
      </section>

      {isLoading ? (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton key={index} className="h-32 rounded-2xl" />
            ))}
          </div>
          <div className="grid gap-3 xl:grid-cols-[1.35fr_0.65fr]">
            <Skeleton className="h-[340px] rounded-2xl" />
            <Skeleton className="h-[340px] rounded-2xl" />
          </div>
          <div className="grid gap-3 xl:grid-cols-2">
            <Skeleton className="h-[300px] rounded-2xl" />
            <Skeleton className="h-[300px] rounded-2xl" />
          </div>
        </div>
      ) : isError ? (
        <ErrorState
          error={summaryQuery.error ?? heatmapQuery.error}
          onRetry={() => {
            summaryQuery.refetch();
            heatmapQuery.refetch();
          }}
        />
      ) : !summary || summary.setsCompleted === 0 ? (
        <Card className="p-6 sm:p-8">
          <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-[#e11d2e]">
            No data yet
          </p>
          <h2 className="mt-2 font-display text-3xl font-extrabold text-[#f7f2e8] sm:text-4xl">
            Your first workout is the start.
          </h2>
          <p className="mt-3 max-w-lg text-sm leading-relaxed text-white/45">
            Complete a session and your consistency, streak, muscle breakdown, and training history
            will appear here.
          </p>
          <div className="mt-6 flex flex-col gap-2 sm:flex-row">
            <Button
              type="button"
              className="h-11 rounded-full px-5"
              onClick={() => navigate('/plan')}
            >
              Open weekly plan
            </Button>
            <Button
              type="button"
              variant="outline"
              className="h-11 rounded-full border-white/15 px-5 text-white/65 hover:bg-white/[0.05] hover:text-white"
              onClick={() => navigate('/exercises')}
            >
              Browse exercises
            </Button>
          </div>
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Card className="flex h-full flex-col p-5">
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-white/35">
                Consistency
              </p>
              <p className="mt-2 font-display text-4xl font-extrabold leading-none text-[#f7f2e8]">
                {summary.consistencyPct}%
              </p>
              <Progress
                value={summary.consistencyPct}
                label="Consistency"
                className="mt-4 h-1.5 bg-white/10"
                barClassName="bg-[linear-gradient(90deg,#e11d2e,#ff5a6b)]"
              />
              <p className="mt-2 text-[11px] text-white/30">
                {formatNumber(summary.setsCompleted)} of {formatNumber(summary.setsPlanned)} sets
                logged
              </p>
            </Card>

            <Card className="flex h-full flex-col p-5">
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-white/35">
                Current streak
              </p>
              <p className="mt-2 font-display text-4xl font-extrabold leading-none text-[#f7f2e8]">
                {summary.streak.current}
                <span className="ml-1 font-sans text-sm font-medium text-white/30">
                  {summary.streak.current === 1 ? 'day' : 'days'}
                </span>
              </p>
              <p className="mt-auto pt-4 text-[11px] text-white/30">
                Best {summary.streak.best} {summary.streak.best === 1 ? 'day' : 'days'}
              </p>
            </Card>

            <Card className="flex h-full flex-col p-5">
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-white/35">
                Gym time
              </p>
              <p className="mt-2 font-display text-4xl font-extrabold leading-none text-[#f7f2e8]">
                {formatDurationMin(summary.gymTimeMin)}
              </p>
              <p className="mt-auto pt-4 text-[11px] text-white/30">
                {summary.avgSessionMin
                  ? `~${summary.avgSessionMin} min per session`
                  : 'No sessions in this range'}
              </p>
            </Card>

            <Card className="flex h-full flex-col p-5">
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-white/35">
                Sets completed
              </p>
              <p className="mt-2 font-display text-4xl font-extrabold leading-none text-[#f7f2e8]">
                {formatNumber(summary.setsCompleted)}
                <span className="ml-1 font-sans text-sm font-medium text-white/30">
                  / {formatNumber(summary.setsPlanned)}
                </span>
              </p>
              <p className="mt-auto pt-4 text-[11px] text-white/30">
                {summary.failureSets} failure {summary.failureSets === 1 ? 'set' : 'sets'}
              </p>
            </Card>
          </div>

          <div className="grid gap-3 xl:grid-cols-[1.35fr_0.65fr]">
            <Card className="flex h-full min-w-0 flex-col p-5 sm:p-6">
              <div className="flex flex-wrap items-end justify-between gap-2">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/30">
                    Consistency
                  </p>
                  <h2 className="mt-1 font-display text-2xl font-bold text-[#f7f2e8]">
                    The trend.
                  </h2>
                </div>
                <p className="text-[11px] text-white/30">8 weeks</p>
              </div>
              <div className="mt-5">
                <TrendChart summary={summary} />
              </div>
            </Card>

            <Card className="flex h-full min-w-0 flex-col p-5 sm:p-6">
              <div className="flex flex-wrap items-end justify-between gap-2">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/30">
                    Muscle balance
                  </p>
                  <h2 className="mt-1 font-display text-2xl font-bold text-[#f7f2e8]">
                    Where the work lands.
                  </h2>
                </div>
                <p className="text-[11px] text-white/30">Completed / planned</p>
              </div>
              <div className="mt-5">
                <MuscleChart summary={summary} />
              </div>
            </Card>
          </div>

          <div className="grid gap-3 xl:grid-cols-2">
            <Card className="flex h-full min-w-0 flex-col p-5 sm:p-6">
              <div className="flex flex-wrap items-end justify-between gap-2">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/30">
                    Weekly rhythm
                  </p>
                  <h2 className="mt-1 font-display text-2xl font-bold text-[#f7f2e8]">
                    Which days hold.
                  </h2>
                </div>
                <p className="text-[11px] text-white/30">Planned days only</p>
              </div>
              <div className="mt-5">
                <WeekdayChart summary={summary} />
              </div>
            </Card>

            <Card className="flex h-full min-w-0 flex-col p-5 sm:p-6">
              <div className="flex flex-wrap items-end justify-between gap-2">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/30">
                    Training history
                  </p>
                  <h2 className="mt-1 font-display text-2xl font-bold text-[#f7f2e8]">
                    The last 120 days.
                  </h2>
                </div>
                <p className="text-[11px] text-white/30">Darker = more sets</p>
              </div>
              <div className="mt-5 flex flex-1 items-center">
                <div className="w-full">
                  <Heatmap data={heatmapQuery.data} />
                </div>
              </div>
            </Card>
          </div>

          <div className="grid gap-3 xl:grid-cols-[0.8fr_1.2fr]">
            <Card className="flex h-full min-w-0 flex-col p-5 sm:p-6">
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/30">
                Insights
              </p>
              <h2 className="mt-1 font-display text-2xl font-bold text-[#f7f2e8]">
                What the data says.
              </h2>
              {summary.insights.length ? (
                <ul className="mt-5 divide-y divide-white/10">
                  {summary.insights.map((insight, index) => (
                    <li
                      key={insight.key}
                      className="flex gap-4 py-3.5 first:pt-0 last:pb-0"
                    >
                      <span className="font-display text-sm font-bold text-[#e11d2e]">
                        0{index + 1}
                      </span>
                      <p className="text-sm leading-relaxed text-white/55">{insight.text}</p>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-5 text-sm leading-relaxed text-white/30">
                  Complete a few more sessions to unlock insights.
                </p>
              )}
            </Card>

            <Card className="flex h-full min-w-0 flex-col p-5 sm:p-6">
              <div className="flex flex-wrap items-end justify-between gap-2">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/30">
                    Volume
                  </p>
                  <h2 className="mt-1 font-display text-2xl font-bold text-[#f7f2e8]">
                    What moved the most.
                  </h2>
                </div>
                <p className="text-[11px] text-white/30">Logged weight only</p>
              </div>
              {summary.volume.length ? (
                <div
                  className="mt-5"
                  style={{ height: Math.max(220, Math.min(300, summary.volume.length * 30)) }}
                >
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={summary.volume.map((item) => ({
                        name: item.exercise,
                        volume: item.volume
                      }))}
                      layout="vertical"
                      margin={{ left: 8, right: 20, top: 4, bottom: 4 }}
                    >
                      <CartesianGrid horizontal={false} stroke={GRID} />
                      <XAxis
                        type="number"
                        tick={{ fontSize: 11, fill: MUTED }}
                        tickLine={false}
                        axisLine={false}
                      />
                      <YAxis
                        type="category"
                        dataKey="name"
                        width={120}
                        tick={{ fontSize: 11, fill: MUTED }}
                        tickLine={false}
                        axisLine={false}
                      />
                      <Tooltip contentStyle={tooltipStyle} />
                      <Bar dataKey="volume" fill={RED} radius={[0, 6, 6, 0]} barSize={12} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <p className="mt-5 text-sm leading-relaxed text-white/30">
                  Log weight on your sets to unlock volume.
                </p>
              )}
            </Card>
          </div>

          <p className="pt-1 text-center text-[11px] text-white/25">
            Range: {dateRange}
            {summary.streak.current >= 3 ? ' · Keep the run going.' : ''}
          </p>
        </>
      )}
    </div>
  );
}
