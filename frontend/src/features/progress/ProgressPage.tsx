import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import { ArrowRight, Dumbbell, Flame, Footprints, Sparkles, TrendingDown, TrendingUp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import { useJourneyCurrent } from '@/features/journey/api';
import { useSaveWeight } from '@/features/stats/api';
import { useProgressSuggestions, useProgressWeek } from './api';
import { toast } from 'sonner';
import { getApiError } from '@/lib/api';
import { JOURNEY_LABELS, formatDateShort, todayKey } from '@/lib/dates';
import { cn, formatNumber } from '@/lib/utils';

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

export default function ProgressPage() {
  const navigate = useNavigate();
  const date = todayKey();
  const journeyQuery = useJourneyCurrent();
  const progressQuery = useProgressWeek(date);
  const suggestionsQuery = useProgressSuggestions(date);
  const saveWeight = useSaveWeight();
  const [weightDraft, setWeightDraft] = useState('');

  useEffect(() => {
    if (!journeyQuery.isLoading && journeyQuery.data === null) {
      navigate('/journey', { replace: true });
    }
  }, [journeyQuery.data, journeyQuery.isLoading, navigate]);

  if (journeyQuery.isLoading || progressQuery.isLoading) {
    return (
      <div className="container-page space-y-3 py-6">
        <Skeleton className="h-9 w-56" />
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-28 rounded-2xl" />
          ))}
        </div>
        <Skeleton className="h-64 w-full rounded-2xl" />
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    );
  }

  const progress = progressQuery.data;
  if (!progress) return null;

  const suggestions = suggestionsQuery.data ?? progress.suggestions;
  const calorieData = progress.calories.days.map((day) => ({
    name: formatDateShort(day.date),
    eaten: day.eaten,
    target: day.target
  }));
  const stepData = progress.steps.days.map((day) => ({
    name: formatDateShort(day.date),
    steps: day.steps
  }));
  const weightData = progress.weight.entries.map((entry) => ({
    name: formatDateShort(entry.date),
    weight: entry.weightKg
  }));

  return (
    <div className="container-page space-y-4 py-5 sm:py-7">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#e11d2e]">
            {formatDateShort(progress.range.from)} – {formatDateShort(progress.range.to)}
          </p>
          <h1 className="mt-1 font-display text-3xl font-extrabold text-[#f7f2e8] sm:text-4xl">
            Weekly <span className="italic text-[#e11d2e]">progress.</span>
          </h1>
          <p className="mt-1 text-sm text-white/40">
            {progress.journey ? JOURNEY_LABELS[progress.journey.type] : 'Journey'} · diet + activity + weight
          </p>
        </div>
        <Button variant="outline" size="sm" className="rounded-full" onClick={() => navigate('/journey/review')}>
          Journey settings
        </Button>
      </header>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card className="p-4 sm:p-5">
          <p className="text-[10px] uppercase tracking-[0.16em] text-white/35">Calories</p>
          <p className="mt-2 font-display text-3xl font-extrabold text-[#f7f2e8]">
            {progress.calories.totalDiff > 0 ? '+' : ''}
            {formatNumber(progress.calories.totalDiff)}
          </p>
          <p className="mt-1 text-xs text-white/35">vs target this week</p>
        </Card>
        <Card className="p-4 sm:p-5">
          <p className="text-[10px] uppercase tracking-[0.16em] text-white/35">Steps avg</p>
          <p className="mt-2 font-display text-3xl font-extrabold text-[#f7f2e8]">
            {formatNumber(progress.steps.avg)}
          </p>
          <p className="mt-1 text-xs text-white/35">
            target {formatNumber(progress.steps.target)} · {progress.steps.daysHit}/7 hit
          </p>
        </Card>
        <Card className="p-4 sm:p-5">
          <p className="text-[10px] uppercase tracking-[0.16em] text-white/35">Workouts</p>
          <p className="mt-2 font-display text-3xl font-extrabold text-[#f7f2e8]">
            {progress.workouts.consistencyPct}%
          </p>
          <p className="mt-1 text-xs text-white/35">
            {progress.workouts.doneDays}/{progress.workouts.plannedDays} planned days
          </p>
        </Card>
        <Card className="p-4 sm:p-5">
          <p className="text-[10px] uppercase tracking-[0.16em] text-white/35">Weight</p>
          <p className="mt-2 flex items-center gap-1.5 font-display text-3xl font-extrabold text-[#f7f2e8]">
            {progress.weight.delta === null ? '—' : `${progress.weight.delta > 0 ? '+' : ''}${progress.weight.delta}`}
            {progress.weight.delta !== null ? (
              progress.weight.delta < 0 ? <TrendingDown className="size-5 text-success" /> : <TrendingUp className="size-5 text-warning" />
            ) : null}
          </p>
          <p className="mt-1 text-xs text-white/35">{progress.weight.message}</p>
        </Card>
      </div>

      <div className="grid gap-3 xl:grid-cols-2">
        <Card className="p-4 sm:p-5">
          <p className="text-[10px] uppercase tracking-[0.18em] text-white/35">Calories vs target</p>
          <div className="mt-4 h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={calorieData} margin={{ left: -20, right: 4, top: 4, bottom: 4 }}>
                <CartesianGrid vertical={false} stroke={GRID} />
                <XAxis dataKey="name" tick={{ fontSize: 10, fill: MUTED }} tickLine={false} axisLine={false} />
                <YAxis tick={{ fontSize: 10, fill: MUTED }} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="target" fill="rgba(247,242,232,0.12)" radius={[6, 6, 0, 0]} />
                <Bar dataKey="eaten" fill={RED} radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-4 sm:p-5">
          <p className="text-[10px] uppercase tracking-[0.18em] text-white/35">Steps</p>
          <div className="mt-4 h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stepData} margin={{ left: -20, right: 4, top: 4, bottom: 4 }}>
                <CartesianGrid vertical={false} stroke={GRID} />
                <XAxis dataKey="name" tick={{ fontSize: 10, fill: MUTED }} tickLine={false} axisLine={false} />
                <YAxis tick={{ fontSize: 10, fill: MUTED }} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="steps" fill={RED} radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-4 sm:p-5">
          <p className="text-[10px] uppercase tracking-[0.18em] text-white/35">Weight trend</p>
          {weightData.length >= 2 ? (
            <div className="mt-4 h-56">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={weightData} margin={{ left: -20, right: 8, top: 8, bottom: 4 }}>
                  <CartesianGrid vertical={false} stroke={GRID} />
                  <XAxis dataKey="name" tick={{ fontSize: 10, fill: MUTED }} tickLine={false} axisLine={false} />
                  <YAxis tick={{ fontSize: 10, fill: MUTED }} tickLine={false} axisLine={false} domain={['dataMin - 1', 'dataMax + 1']} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Line type="monotone" dataKey="weight" stroke={RED} strokeWidth={2.5} dot={{ r: 3, fill: RED }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="mt-4 text-sm text-white/35">Kam se kam 2 weigh-ins add karo trend dekhne ke liye.</p>
          )}
        </Card>

        <Card className="p-4 sm:p-5">
          <div className="flex items-center justify-between">
            <p className="text-[10px] uppercase tracking-[0.18em] text-white/35">Diet health</p>
            <Flame className="size-4 text-[#e11d2e]" />
          </div>
          <p className="mt-2 font-display text-5xl font-extrabold text-[#f7f2e8]">{progress.dietHealth.score}</p>
          <p className="mt-1 text-xs text-white/35">out of 100</p>
          <div className="mt-4 space-y-2">
            {Object.entries(progress.dietHealth.components).map(([key, value]) => (
              <div key={key}>
                <div className="flex items-center justify-between text-[11px]">
                  <span className="capitalize text-white/40">{key.replace(/([A-Z])/g, ' $1')}</span>
                  <span className="text-[#f7f2e8]">{value}</span>
                </div>
                <Progress value={value} label={key} className="mt-1 h-1.5 bg-white/10" barClassName="bg-[#e11d2e]" />
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card className="p-4 sm:p-5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.18em] text-[#e11d2e]">
              <Sparkles className="size-3.5" /> Suggestions
            </p>
            <p className="mt-1 text-sm text-white/45">Simple, guideline-backed next steps.</p>
          </div>
          <Footprints className="size-4 text-white/25" />
        </div>
        <ul className="mt-3 divide-y divide-white/10">
          {suggestions.map((suggestion) => (
            <li key={suggestion.id} className="py-3 text-sm leading-relaxed text-white/55">
              {suggestion.text}
              {suggestion.citation ? (
                <span className="ml-1 text-[10px] text-white/25">
                  ({suggestion.citation.source})
                </span>
              ) : null}
            </li>
          ))}
        </ul>
      </Card>

      <Card className="flex flex-wrap items-end justify-between gap-3 p-4">
        <div className="min-w-[180px] flex-1">
          <p className="text-[10px] uppercase tracking-[0.18em] text-white/35">Log today&apos;s weight</p>
          <div className="mt-2 flex max-w-xs gap-2">
            <Input
              type="number"
              min={20}
              max={400}
              step="0.1"
              placeholder="e.g. 82.5"
              value={weightDraft}
              onChange={(event) => setWeightDraft(event.target.value)}
              className="h-11"
            />
            <Button
              className="h-11 rounded-full"
              disabled={saveWeight.isPending || weightDraft === ''}
              onClick={() =>
                saveWeight.mutate(
                  { date, weightKg: Number(weightDraft) },
                  {
                    onSuccess: () => {
                      setWeightDraft('');
                      toast.success('Weight saved.');
                    },
                    onError: (error) => toast.error(getApiError(error).message)
                  }
                )
              }
            >
              Save
            </Button>
          </div>
        </div>
        <div>
          <p className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.18em] text-white/35">
            <Dumbbell className="size-3.5" /> Sets completed
          </p>
          <p className="mt-1 font-display text-2xl font-bold text-[#f7f2e8]">
            {progress.workouts.setsCompleted}
            <span className="ml-1 text-sm text-white/25">/ {progress.workouts.setsPlanned}</span>
          </p>
          <p className="text-[11px] text-white/30">planned vs completed this week</p>
        </div>
        <Button className="rounded-full" onClick={() => navigate('/diet')}>
          Log today&apos;s food <ArrowRight className="size-4" />
        </Button>
      </Card>

      <p className={cn('text-center text-[11px] text-white/25')}>
        Informational only — not medical advice. Suggestions are based on retrieved guidelines.
      </p>
    </div>
  );
}
