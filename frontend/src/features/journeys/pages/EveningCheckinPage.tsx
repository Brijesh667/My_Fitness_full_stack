import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  Moon,
  SkipForward,
  Sparkles
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { GradientButton } from '@/components/ui/gradient-button';
import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { addDaysKey, formatDateLong, formatDateShort, todayKey } from '@/lib/dates';
import { getApiError } from '@/lib/api';
import { cn } from '@/lib/utils';
import type { DietJourneyType } from '../config';
import { isDietJourney, JOURNEY_META } from '../config';
import {
  useJourneyCheckin,
  useJourneyLog,
  useJourneyState,
  useSuggestionAction,
  useSubmitCheckin
} from '../api';
import { emptyDayLog, logTotals } from '../mock';
import type { CheckinSuggestion, JourneyCheckin } from '../types';
import { RedCareScreen } from '../components/safety-screens';
import {
  InlineNote,
  ScaleButtons,
  WizardField,
  YesNoToggle
} from '../components/wizard-shell';

const KIND_LABEL: Record<CheckinSuggestion['kind'], string> = {
  add: 'ADD',
  swap: 'SWAP',
  habit: 'HABIT'
};

function tomorrowLabel(date: string) {
  return new Intl.DateTimeFormat(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric'
  }).format(new Date(`${addDaysKey(date, 1)}T12:00:00`));
}

function SuggestionCards({
  checkin,
  onAction,
  pending
}: {
  checkin: JourneyCheckin;
  onAction: (id: string, action: 'accept' | 'skip') => void;
  pending: boolean;
}) {
  return (
    <Card className="border-white/10 bg-[#0a0a0c] p-4 sm:p-5">
      <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#e11d2e]">
        Next day · {tomorrowLabel(checkin.date)}
      </p>
      <p className="mt-1.5 text-xs leading-relaxed text-white/40">
        Kal ke 3 chhote suggestions — prediction nahi, suggestions. Jo suit kare wahi karein.
      </p>

      <ul className="mt-4 space-y-2.5">
        {checkin.suggestions.map((suggestion) => {
          const accepted = checkin.acceptedIds.includes(suggestion.id);
          const skipped = checkin.skippedIds.includes(suggestion.id);
          return (
            <li
              key={suggestion.id}
              className={cn(
                'rounded-2xl border p-3.5 transition-colors',
                accepted
                  ? 'border-success/30 bg-success/[0.07]'
                  : skipped
                    ? 'border-white/8 bg-white/[0.01] opacity-60'
                    : 'border-white/10 bg-white/[0.02]'
              )}
            >
              <div className="flex items-start gap-2.5">
                <span className="mt-0.5 shrink-0 rounded-full border border-[#e11d2e]/30 bg-[#e11d2e]/10 px-2 py-0.5 text-[9px] font-semibold tracking-[0.12em] text-[#e11d2e]">
                  {KIND_LABEL[suggestion.kind]}
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[#f7f2e8]">{suggestion.title}</p>
                  <p className="mt-1 text-[11px] leading-relaxed text-white/40">
                    <span className="font-medium text-white/55">Kyun?</span> {suggestion.why}
                  </p>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant={accepted ? 'default' : 'outline'}
                  className={cn(
                    'rounded-full',
                    accepted
                      ? 'bg-success text-[#0a0a0c] hover:bg-success/90'
                      : 'border-white/12 text-white/65 hover:bg-white/[0.05] hover:text-white'
                  )}
                  disabled={pending}
                  onClick={() => onAction(suggestion.id, 'accept')}
                >
                  {accepted ? (
                    <>
                      <CheckCircle2 className="size-3.5" aria-hidden="true" /> I&apos;ll do it
                    </>
                  ) : (
                    "I'll do it"
                  )}
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  className="rounded-full text-white/40 hover:bg-white/[0.05] hover:text-white/70"
                  disabled={pending}
                  onClick={() => onAction(suggestion.id, 'skip')}
                >
                  <SkipForward className="size-3.5" aria-hidden="true" /> {skipped ? 'Skipped' : 'Skip'}
                </Button>
              </div>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

function SummaryCard({ checkin, streetCount }: { checkin: JourneyCheckin; streetCount: number }) {
  const summary = checkin.summary;
  if (!summary) return null;
  return (
    <Card className="border-white/10 bg-[#0a0a0c] p-4 sm:p-5">
      <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/35">
        Today&apos;s summary
      </p>
      <div className="mt-3 space-y-2.5 text-sm leading-relaxed">
        <p className="text-white/70">
          <span className="font-semibold text-success">✓ Win:</span> {summary.win}
        </p>
        <p className="text-white/70">
          <span className="font-semibold text-warning">△ Pattern:</span> {summary.pattern}
        </p>
        <div className="rounded-xl border border-white/8 bg-white/[0.02] p-3 text-xs leading-relaxed text-white/55">
          <p>{summary.caloriesNote}</p>
          <p className="mt-1">{summary.proteinNote}</p>
          <p className="mt-2 text-white/40">
            Street food: {streetCount}× ({streetCount ? 'logged' : 'none'})
          </p>
          <p className="mt-1 text-white/40">{summary.streetFoodNote}</p>
        </div>
      </div>
    </Card>
  );
}

export default function EveningCheckinPage() {
  const { type: typeParam } = useParams();
  if (!isDietJourney(typeParam)) return <Navigate to="/journeys" replace />;
  return <EveningCheckin key={typeParam} type={typeParam} />;
}

function EveningCheckin({ type }: { type: DietJourneyType }) {
  const navigate = useNavigate();
  const date = todayKey();
  const stateQuery = useJourneyState();
  const logQuery = useJourneyLog(type, date);
  const checkinQuery = useJourneyCheckin(type, date);
  const submit = useSubmitCheckin(type, date);
  const suggestionAction = useSuggestionAction(type, date);

  const [dayRating, setDayRating] = useState(3);
  const [weightText, setWeightText] = useState('');
  const [hunger, setHunger] = useState(3);
  const [energy, setEnergy] = useState(3);
  const [sleepHours, setSleepHours] = useState(7);
  const [healthIssue, setHealthIssue] = useState(false);
  const [healthNote, setHealthNote] = useState('');
  const [redFlag, setRedFlag] = useState(false);
  const [streetFood, setStreetFood] = useState<'yes' | 'no'>('no');
  const [showForm, setShowForm] = useState(true);
  const [hydrated, setHydrated] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const log = logQuery.data ?? emptyDayLog();
  const logStreetCount = log.street_food.length;
  const logTotalsValue = logTotals(log);

  useEffect(() => {
    if (hydrated || checkinQuery.isLoading || logQuery.isLoading) return;
    const existing = checkinQuery.data ?? null;
    if (existing) {
      setDayRating(existing.dayRating);
      setWeightText(existing.weightKg ? String(existing.weightKg) : '');
      setHunger(existing.hunger);
      setEnergy(existing.energy);
      setSleepHours(existing.sleepHours);
      setHealthIssue(existing.healthIssue);
      setHealthNote(existing.healthNote ?? '');
      setStreetFood(existing.streetFood ? 'yes' : 'no');
      setShowForm(false);
    } else {
      setStreetFood(logStreetCount > 0 ? 'yes' : 'no');
    }
    setHydrated(true);
  }, [hydrated, checkinQuery.isLoading, checkinQuery.data, logQuery.isLoading, logStreetCount]);

  const record = stateQuery.data?.records[type];

  if (stateQuery.isLoading || logQuery.isLoading || checkinQuery.isLoading) {
    return (
      <div className="container-page space-y-4 py-4 sm:py-6">
        <Skeleton className="h-5 w-32" />
        <Skeleton className="h-10 w-64 max-w-full" />
        <div className="grid gap-4 lg:grid-cols-2">
          <Skeleton className="h-[380px] rounded-2xl" />
          <Skeleton className="h-[280px] rounded-2xl" />
        </div>
      </div>
    );
  }

  if (stateQuery.isError || logQuery.isError) {
    return (
      <div className="container-page py-8">
        <ErrorState
          error={stateQuery.error ?? logQuery.error}
          onRetry={() => {
            stateQuery.refetch();
            logQuery.refetch();
          }}
        />
      </div>
    );
  }

  if (!record) {
    return (
      <div className="container-page py-8">
        <EmptyState
          icon={Moon}
          title={`No ${JOURNEY_META[type].label} journey yet`}
          description="Pehle onboarding complete karo, phir evening check-in unlock hoga."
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

  if (redFlag) {
    return (
      <div className="container-page py-6 sm:py-8">
        <RedCareScreen
          reasons={[
            'Aapne serious symptom (red flag) report kiya hai. Check-in rok diya gaya hai — pehle doctor/urgent care se milein.'
          ]}
          onUnderstand={() => setRedFlag(false)}
        />
      </div>
    );
  }

  const existing = checkinQuery.data ?? null;
  const streetCountForSummary = existing?.streetFood ? logStreetCount : 0;

  const onSubmit = () => {
    setFormError(null);
    if (sleepHours < 0 || sleepHours > 12) {
      setFormError('Sleep hours 0–12 ke beech hone chahiye.');
      return;
    }
    let weightKg: number | undefined;
    if (weightText.trim()) {
      weightKg = Number(weightText);
      if (!Number.isFinite(weightKg) || weightKg < 20 || weightKg > 400) {
        setFormError('Weight 20–400 kg ke beech enter karein (ya khaali chhod dein).');
        return;
      }
    }
    submit.mutate(
      {
        dayRating,
        weightKg,
        hunger,
        energy,
        sleepHours,
        healthIssue,
        healthNote: healthIssue ? healthNote.trim() : undefined,
        streetFood: streetFood === 'yes'
      },
      {
        onSuccess: () => {
          toast.success('Check-in saved. Summary ready.');
          setShowForm(false);
        },
        onError: (error) => setFormError(getApiError(error).message)
      }
    );
  };

  return (
    <div className="container-page space-y-4 py-4 sm:py-6">
      <Link
        to={`/journeys/${type}`}
        className="inline-flex items-center gap-1 text-sm text-white/45 transition-colors hover:text-white"
      >
        <ChevronLeft className="size-4" aria-hidden="true" /> Journey dashboard
      </Link>

      <header>
        <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#e11d2e]">
          {JOURNEY_META[type].label} · Evening check-in
        </p>
        <h1 className="mt-1 font-display text-3xl font-extrabold leading-none sm:text-4xl">
          How was today?
        </h1>
        <p className="mt-2 text-sm text-white/45">
          {formatDateLong(date)} · 60-second check-in — sirf pattern, koi shame nahi.
        </p>
      </header>

      {logTotalsValue.sectionsLogged === 0 ? (
        <InlineNote tone="warning">
          Aaj abhi koi meal log nahi hui.{' '}
          <Link
            to={`/journeys/${type}/log`}
            className="font-medium underline underline-offset-2"
          >
            Pehle meals log karo
          </Link>{' '}
          — ya phir bhi check-in kar sakte hain.
        </InlineNote>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
        <div className="space-y-4">
          {existing && !showForm ? (
            <Card className="border-success/25 bg-[#0a0a0c] p-4 sm:p-5">
              <div className="flex items-start gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-2xl border border-success/30 bg-success/10 text-success">
                  <CheckCircle2 className="size-5" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-success">
                    Check-in done ✓ — kal milte hain.
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-white/45">
                    {formatDateLong(date)} ka summary aur kal ke suggestions right side me hain.
                  </p>
                </div>
              </div>
              <Button
                variant="outline"
                size="sm"
                className="mt-4 rounded-full border-white/12 text-white/60 hover:bg-white/[0.05] hover:text-white"
                onClick={() => setShowForm(true)}
              >
                Edit check-in
              </Button>
            </Card>
          ) : (
            <Card className="border-white/10 bg-[#0a0a0c] p-4 sm:p-5">
              <h2 className="font-display text-xl font-bold">Daily check-in</h2>
              <p className="mt-1 text-xs leading-relaxed text-white/40">
                4–6 chhote sawal — bilkul honest jawab dein, koi judgement nahi.
              </p>

              <div className="mt-5 space-y-5">
                <WizardField label="Aaj ka din kaisa raha?" hint="1 = rough, 5 = great">
                  <ScaleButtons
                    value={dayRating}
                    onChange={setDayRating}
                    lowLabel="Rough"
                    highLabel="Great"
                  />
                </WizardField>

                <WizardField
                  label="Aaj ka weight (kg)"
                  hint="Optional — 7-day average ke liye hafte me 3+ din helpful hain"
                  id="checkin-weight"
                >
                  <Input
                    id="checkin-weight"
                    type="number"
                    inputMode="decimal"
                    min={20}
                    max={400}
                    step="0.1"
                    placeholder="e.g. 81.4"
                    value={weightText}
                    onChange={(event) => setWeightText(event.target.value)}
                    className="h-12 rounded-xl border-white/12 bg-white/[0.03]"
                  />
                </WizardField>

                <WizardField label="Hunger / cravings?" hint="1 = very low, 5 = very high">
                  <ScaleButtons value={hunger} onChange={setHunger} lowLabel="Low" highLabel="High" />
                </WizardField>

                <WizardField label="Energy / mood?" hint="1 = drained, 5 = energetic">
                  <ScaleButtons value={energy} onChange={setEnergy} lowLabel="Low" highLabel="High" />
                </WizardField>

                <WizardField label="Sleep (hours)" hint="0–12 hours" id="checkin-sleep">
                  <Input
                    id="checkin-sleep"
                    type="number"
                    inputMode="decimal"
                    min={0}
                    max={12}
                    step="0.5"
                    value={sleepHours}
                    onChange={(event) => setSleepHours(Number(event.target.value))}
                    className="h-12 rounded-xl border-white/12 bg-white/[0.03]"
                  />
                </WizardField>

                <WizardField label="Koi stomach / health problem?">
                  <YesNoToggle
                    value={healthIssue ? 'yes' : 'no'}
                    onChange={(value) => setHealthIssue(value === 'yes')}
                  />
                </WizardField>
                {healthIssue ? (
                  <WizardField label="Kya problem thi?" id="checkin-health-note">
                    <Input
                      id="checkin-health-note"
                      value={healthNote}
                      onChange={(event) => setHealthNote(event.target.value)}
                      maxLength={200}
                      placeholder="e.g. acidity, bloating, headache"
                      className="h-12 rounded-xl border-white/12 bg-white/[0.03]"
                    />
                  </WizardField>
                ) : null}

                <WizardField label="Aaj street food / restaurant tha?">
                  <YesNoToggle
                    value={streetFood}
                    onChange={setStreetFood}
                    yesLabel="Haan"
                    noLabel="Nahi"
                  />
                </WizardField>

                <WizardField
                  label="Koi serious symptom? (chest pain, fainting, blood in stool, persistent vomiting)"
                  hint="Haan par check-in ruk jayega aur care screen dikhegi"
                >
                  <YesNoToggle
                    value="no"
                    onChange={(value) => {
                      if (value === 'yes') setRedFlag(true);
                    }}
                  />
                </WizardField>

                {formError ? (
                  <p
                    role="alert"
                    className="rounded-xl border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive"
                  >
                    {formError}
                  </p>
                ) : null}

                <GradientButton
                  type="button"
                  className="w-full"
                  loading={submit.isPending}
                  onClick={onSubmit}
                >
                  {submit.isPending
                    ? 'Analyzing your day…'
                    : existing
                      ? 'Update check-in'
                      : 'Get my summary'}
                </GradientButton>
              </div>
            </Card>
          )}
        </div>

        <div className="space-y-4">
          {submit.isPending ? (
            <Card className="border-white/10 bg-[#0a0a0c] p-4 sm:p-5">
              <p className="flex items-center gap-2 text-sm font-medium text-white/65">
                <Sparkles className="size-4 text-[#e11d2e]" aria-hidden="true" /> Analyzing your
                day…
              </p>
              <div className="mt-4 space-y-3">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-20 w-full rounded-xl" />
                <Skeleton className="h-4 w-2/3" />
              </div>
            </Card>
          ) : submit.isError ? (
            <Card className="border-destructive/30 bg-destructive/5 p-4 sm:p-5">
              <p className="flex items-center gap-2 text-sm font-semibold text-destructive">
                <AlertTriangle className="size-4" aria-hidden="true" /> Could not generate a summary
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-white/50">
                {getApiError(submit.error).message}
              </p>
              <Button
                variant="outline"
                size="sm"
                className="mt-3 rounded-full border-white/12 text-white/60 hover:bg-white/[0.05] hover:text-white"
                onClick={onSubmit}
              >
                Try again
              </Button>
            </Card>
          ) : existing?.summary ? (
            <>
              <SummaryCard checkin={existing} streetCount={streetCountForSummary} />
              <SuggestionCards
                checkin={existing}
                pending={suggestionAction.isPending}
                onAction={(id, action) =>
                  suggestionAction.mutate(
                    { id, action },
                    {
                      onSuccess: () =>
                        toast.success(
                          action === 'accept'
                            ? "Saved — dashboard ke next-day suggestions me dikhega."
                            : 'Skipped — koi punishment nahi.'
                        ),
                      onError: (error) => toast.error(getApiError(error).message)
                    }
                  )
                }
              />
            </>
          ) : (
            <Card className="flex min-h-[240px] flex-col items-center justify-center border-white/10 bg-[#0a0a0c] p-6 text-center">
              <div className="flex size-12 items-center justify-center rounded-2xl bg-[#e11d2e]/10 text-[#e11d2e]">
                <Sparkles className="size-6" aria-hidden="true" />
              </div>
              <h2 className="mt-4 font-display text-xl font-bold">A summary will appear here</h2>
              <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-white/40">
                Form submit karein — right side me aaj ka summary (1 win + 1 pattern) aur kal ke 3
                suggestions (add · swap · habit) aa jayenge.
              </p>
            </Card>
          )}

          <p className="text-center text-[11px] leading-relaxed text-white/30">
            Ye suggestions general guidance hain, prediction ya medical advice nahi. Ek meal din ko
            define nahi karta.
          </p>
        </div>
      </div>

      {existing ? (
        <div className="flex justify-end">
          <Badge variant="success">
            <CheckCircle2 className="mr-1 size-3" aria-hidden="true" /> Check-in saved for{' '}
            {formatDateShort(date)}
          </Badge>
        </div>
      ) : null}
    </div>
  );
}
