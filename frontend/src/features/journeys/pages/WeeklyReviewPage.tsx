import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import {
  AlertTriangle,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  Pencil,
  Scale,
  Sparkles,
  Target,
  TrendingUp,
  UtensilsCrossed
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { getApiError } from '@/lib/api';
import type { DietJourneyType } from '../config';
import { isDietJourney, JOURNEY_META } from '../config';
import { useJourneyReview, useJourneyState, useNextJourneyWeek } from '../api';
import { JourneyHero, StatusPill } from '../components/journey-dashboard-parts';
import type { WeeklyReview } from '../types';

function Sparkline({ points }: { points: WeeklyReview['weightSparkline'] }) {
  if (points.length < 2) {
    return (
      <p className="mt-3 text-[11px] text-white/30">
        {points.length === 1 ? 'Ek weight entry — trend ke liye 3+ din chahiye.' : 'No weight entries yet.'}
      </p>
    );
  }
  const values = points.map((point) => point.kg);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  const width = 120;
  const height = 34;
  const path = values
    .map((value, index) => {
      const x = (index / (values.length - 1)) * width;
      const y = height - 4 - ((value - min) / range) * (height - 8);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="mt-3 h-9 w-28" aria-hidden="true">
      <polyline
        points={path}
        fill="none"
        stroke="#e11d2e"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function changeText(change: number | null, unit: string) {
  if (change === null) return 'Add entries to see change';
  if (change === 0) return `No change vs previous (${unit})`;
  return `${change > 0 ? '+' : ''}${change} ${unit} vs previous`;
}

export default function WeeklyReviewPage() {
  const { type: typeParam } = useParams();
  if (!isDietJourney(typeParam)) return <Navigate to="/journeys" replace />;
  return <WeeklyReviewView key={typeParam} type={typeParam} />;
}

function WeeklyReviewView({ type }: { type: DietJourneyType }) {
  const navigate = useNavigate();
  const stateQuery = useJourneyState();
  const record = stateQuery.data?.records[type];
  const week = record?.week ?? 1;
  const reviewQuery = useJourneyReview(type, week);
  const nextWeek = useNextJourneyWeek(type);

  if (stateQuery.isLoading || reviewQuery.isLoading) {
    return (
      <div className="container-page space-y-4 py-4 sm:py-6">
        <Skeleton className="h-[190px] rounded-3xl" />
        <div className="grid gap-3 sm:grid-cols-2">
          {Array.from({ length: 6 }).map((_, index) => (
            <Skeleton key={index} className="h-[150px] rounded-2xl" />
          ))}
        </div>
      </div>
    );
  }

  if (stateQuery.isError || reviewQuery.isError) {
    return (
      <div className="container-page py-8">
        <ErrorState
          error={stateQuery.error ?? reviewQuery.error}
          onRetry={() => {
            stateQuery.refetch();
            reviewQuery.refetch();
          }}
        />
      </div>
    );
  }

  if (!record) {
    return (
      <div className="container-page py-8">
        <EmptyState
          icon={CalendarDays}
          title={`No ${JOURNEY_META[type].label} journey yet`}
          description="Pehle onboarding complete karo, phir weekly review unlock hoga."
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

  const review = reviewQuery.data;
  if (!review) return null;

  const completed = record.status === 'completed';

  const onNextWeek = () => {
    nextWeek.mutate(undefined, {
      onSuccess: (result) => {
        if (result.finished) {
          toast.success('3-week journey complete. Progress dekhein.');
          navigate(`/journeys/${type}/progress`);
        } else {
          toast.success(`Week ${result.week} shuru — ek focus set karein.`);
        }
      },
      onError: (error) => toast.error(getApiError(error).message)
    });
  };

  return (
    <div className="container-page space-y-4 py-4 sm:py-6">
      <Link
        to={`/journeys/${type}`}
        className="inline-flex items-center gap-1 text-sm text-white/45 transition-colors hover:text-white"
      >
        <ChevronLeft className="size-4" aria-hidden="true" /> Journey dashboard
      </Link>

      <JourneyHero
        eyebrow={`${JOURNEY_META[type].label} · Weekly review`}
        title={`Week ${week} review.`}
        description={`${review.rangeLabel} · 7-day average weight, adherence, hunger/energy aur ek agla focus.`}
        right={
          <>
            <StatusPill triage={record.triage} status={record.status} />
            <Button
              variant="outline"
              size="sm"
              className="rounded-full border-white/15 text-white/65 hover:bg-white/[0.05] hover:text-white"
              onClick={() => navigate(`/journeys/onboarding/${type}?edit=1`)}
            >
              <Pencil className="size-3.5" aria-hidden="true" /> Adjust plan
            </Button>
            <Button
              type="button"
              size="sm"
              className="rounded-full"
              onClick={onNextWeek}
              disabled={nextWeek.isPending || completed}
            >
              {completed ? 'Journey complete' : week >= 3 ? 'Finish journey' : 'Next week'}
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </Button>
          </>
        }
      />

      {!review.hasData ? (
        <p className="rounded-2xl border border-dashed border-white/12 px-4 py-3 text-center text-xs text-white/40">
          Is hafte ka data abhi kam hai — check-ins aur meal logs add karte hi review bhar jayega.
        </p>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2">
        <Card className="border-white/10 bg-[#0a0a0c] p-5">
          <div className="flex items-center gap-2">
            <Scale className="size-4 text-[#e11d2e]" aria-hidden="true" />
            <h2 className="text-sm font-semibold">Weight</h2>
            <Badge variant="muted" className="ml-auto">
              7-day average
            </Badge>
          </div>
          <p className="mt-3 font-display text-4xl font-extrabold leading-none text-[#f7f2e8]">
            {review.weightAvgKg !== null ? `${review.weightAvgKg} kg` : '—'}
          </p>
          <p className="mt-2 text-xs text-white/45">{changeText(review.weightChangeKg, 'kg')}</p>
          <Sparkline points={review.weightSparkline} />
          <p className="mt-2 text-[11px] text-white/30">
            Daily fluctuations normal hain — 7-day average dekhein.
          </p>
        </Card>

        <Card className="border-white/10 bg-[#0a0a0c] p-5">
          <div className="flex items-center gap-2">
            <Target className="size-4 text-[#e11d2e]" aria-hidden="true" />
            <h2 className="text-sm font-semibold">Waist</h2>
          </div>
          <p className="mt-3 font-display text-4xl font-extrabold leading-none text-[#f7f2e8]">
            {review.waistCm !== null ? `${review.waistCm} cm` : 'Not logged'}
          </p>
          <p className="mt-2 text-xs text-white/45">{changeText(review.waistChangeCm, 'cm')}</p>
          <p className="mt-2 text-[11px] text-white/30">
            {type === 'weight-gain'
              ? 'Waist tezi se na badhe — strength aur portion track karein.'
              : 'Waist profile me update karein (weekly ya 2-weekly).'}
          </p>
        </Card>

        <Card className="border-white/10 bg-[#0a0a0c] p-5">
          <div className="flex items-center gap-2">
            <CalendarDays className="size-4 text-[#e11d2e]" aria-hidden="true" />
            <h2 className="text-sm font-semibold">Adherence</h2>
          </div>
          <p className="mt-3 font-display text-4xl font-extrabold leading-none text-[#f7f2e8]">
            {review.adherence.daysLogged} / 7
          </p>
          <p className="mt-1.5 text-xs text-white/45">
            {review.adherence.daysLogged} of 7 days logged
          </p>
          <Progress
            value={review.adherence.pct}
            label="Weekly adherence"
            className="mt-3 h-1.5 bg-white/10"
          />
        </Card>

        <Card className="border-white/10 bg-[#0a0a0c] p-5">
          <div className="flex items-center gap-2">
            <TrendingUp className="size-4 text-[#e11d2e]" aria-hidden="true" />
            <h2 className="text-sm font-semibold">Hunger / Energy</h2>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <div className="rounded-xl border border-white/10 bg-white/[0.02] p-3">
              <p className="text-[10px] uppercase tracking-[0.12em] text-white/35">Hunger</p>
              <p className="mt-1 font-display text-3xl font-bold text-[#f7f2e8]">
                {review.hungerAvg !== null ? `${review.hungerAvg}/5` : '—'}
              </p>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/[0.02] p-3">
              <p className="text-[10px] uppercase tracking-[0.12em] text-white/35">Energy</p>
              <p className="mt-1 font-display text-3xl font-bold text-[#f7f2e8]">
                {review.energyAvg !== null ? `${review.energyAvg}/5` : '—'}
              </p>
            </div>
          </div>
          <p className="mt-2 text-[11px] text-white/30">
            Check-in ke averages — lowest area pe agle hafte dhyan dein.
          </p>
        </Card>

        <Card className="border-white/10 bg-[#0a0a0c] p-5 sm:col-span-2">
          <div className="flex items-center gap-2">
            <UtensilsCrossed className="size-4 text-[#e11d2e]" aria-hidden="true" />
            <h2 className="text-sm font-semibold">Food patterns</h2>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {review.patterns.map((pattern) => (
              <span
                key={pattern}
                className="rounded-full border border-white/10 bg-white/[0.02] px-3 py-1.5 text-xs text-white/60"
              >
                {pattern}
              </span>
            ))}
          </div>
        </Card>

        <Card className="border-success/25 bg-success/[0.04] p-5">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="size-4 text-success" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-success">Win</h2>
          </div>
          <p className="mt-2 text-sm leading-relaxed text-white/70">{review.win}</p>
        </Card>

        <Card className="border-warning/25 bg-warning/[0.04] p-5">
          <div className="flex items-center gap-2">
            <AlertTriangle className="size-4 text-warning" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-warning">Barrier</h2>
          </div>
          <p className="mt-2 text-sm leading-relaxed text-white/70">{review.barrier}</p>
          <p className="mt-2 text-[11px] text-white/30">
            Barrier ko blame nahi — next plan ka input samjhein.
          </p>
        </Card>

        <Card className="border-[#e11d2e]/25 bg-[#e11d2e]/[0.05] p-5 sm:col-span-2">
          <div className="flex items-center gap-2">
            <Sparkles className="size-4 text-[#e11d2e]" aria-hidden="true" />
            <h2 className="text-sm font-semibold">Next week focus</h2>
          </div>
          <p className="mt-2 text-sm font-medium text-[#f7f2e8]">{review.nextFocus}</p>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {review.nextActions.map((action) => (
              <li
                key={action}
                className="rounded-xl border border-white/10 bg-white/[0.02] px-3 py-2.5 text-xs text-white/65"
              >
                • {action}
              </li>
            ))}
          </ul>
        </Card>

        <Card className="border-white/10 bg-[#0a0a0c] p-5 sm:col-span-2">
          <p className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#e11d2e]">
            <Sparkles className="size-3.5" aria-hidden="true" /> Adjustment note (AI)
          </p>
          <p className="mt-2 text-sm leading-relaxed text-white/65">{review.adjustmentNote}</p>
          <p className="mt-2 text-[11px] leading-relaxed text-white/30">
            Ye general guidance hai, medical advice nahi. Drastic calorie cuts na karein — clinician
            ki salah priority hai.
          </p>
        </Card>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.02] p-4">
        <p className="text-xs text-white/40">
          {week >= 3
            ? 'Week 3 complete karne par journey finish ho jayegi — progress me milestones dekhein.'
            : `Next week ${week + 1} shuru karein, ya answers edit karke plan adjust karein.`}
        </p>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            size="sm"
            className="rounded-full border-white/15 text-white/65 hover:bg-white/[0.05] hover:text-white"
            onClick={() => navigate(`/journeys/onboarding/${type}?edit=1`)}
          >
            <Pencil className="size-3.5" aria-hidden="true" /> Adjust plan
          </Button>
          <Button
            size="sm"
            className="rounded-full"
            onClick={onNextWeek}
            disabled={nextWeek.isPending || completed}
          >
            {completed ? (
              'Journey complete'
            ) : week >= 3 ? (
              'Finish journey'
            ) : (
              <>
                Next week <ArrowRight className="size-3.5" aria-hidden="true" />
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
