import { useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronLeft,
  Copy,
  Pencil,
  Plus,
  Trash2
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { MacroBar } from '@/components/macro-bar';
import { formatDateLong, todayKey } from '@/lib/dates';
import { getApiError } from '@/lib/api';
import { cn } from '@/lib/utils';
import type { DietJourneyType } from '../config';
import { isDietJourney, JOURNEY_META } from '../config';
import {
  useCopyYesterdayLog,
  useJourneyLog,
  useJourneyState,
  useSaveDayLog
} from '../api';
import { emptyDayLog, LOG_SECTIONS, logTotals } from '../mock';
import type {
  JourneyDayLog,
  JourneyLogItem,
  JourneyTargets,
  LogSectionKey
} from '../types';
import { AddFoodSheet } from '../components/AddFoodSheet';

function SummaryCard({
  type,
  totals,
  targets,
  onComplete
}: {
  type: DietJourneyType;
  totals: ReturnType<typeof logTotals>;
  targets?: JourneyTargets;
  onComplete: () => void;
}) {
  const loss = type === 'weight-loss';
  const inRange = targets
    ? loss
      ? totals.calories <= targets.caloriesMax
      : totals.calories >= targets.caloriesMin
    : false;
  const note = !targets
    ? 'Targets available nahi — plan edit karein.'
    : loss
      ? totals.calories <= targets.caloriesMax && totals.calories > 0
        ? 'Deficit ke andar — achha.'
        : 'Target se thoda upar — kal balance karein.'
      : totals.calories >= targets.caloriesMin && totals.calories > 0
        ? 'Surplus range ke andar.'
        : 'Surplus thoda kam — kal +300 kcal add karo (nuts + milk).';

  return (
    <Card className="plan-theme border-white/10 bg-[#0a0a0c] p-4 sm:p-5">
      <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/35">
        Today&apos;s estimate
      </p>
      <p className="mt-1 text-[11px] text-white/35">Estimates from portions; exact nahi.</p>

      <div className="mt-4 space-y-3">
        {targets ? (
          <>
            <MacroBar
              label="Calories"
              value={totals.calories}
              target={targets.caloriesMax}
              unit=" kcal"
            />
            <MacroBar
              label="Protein"
              value={totals.proteinG}
              target={targets.proteinMaxG}
            />
          </>
        ) : (
          <p className="text-sm text-white/60">
            ~{totals.calories} kcal · Protein {totals.proteinG} g
          </p>
        )}
      </div>

      {targets ? (
        <p className="mt-2 text-[11px] text-white/40">
          Target: {targets.caloriesMin.toLocaleString()}–{targets.caloriesMax.toLocaleString()} kcal ·
          Protein {targets.proteinMinG}–{targets.proteinMaxG} g
        </p>
      ) : null}

      <p
        className={cn(
          'mt-3 text-xs leading-relaxed',
          inRange ? 'text-success' : totals.calories ? 'text-warning' : 'text-white/40'
        )}
      >
        {note}
      </p>
      <p className="mt-2 text-[11px] text-white/35">
        Sections logged: {totals.sectionsLogged} of 6
      </p>

      <Button className="mt-4 w-full rounded-full" onClick={onComplete}>
        Complete day <ArrowRight className="size-4" aria-hidden="true" />
      </Button>
    </Card>
  );
}

export default function DailyMealLogPage() {
  const { type: typeParam } = useParams();
  if (!isDietJourney(typeParam)) return <Navigate to="/journeys" replace />;
  return <DailyMealLog key={typeParam} type={typeParam} />;
}

function DailyMealLog({ type }: { type: DietJourneyType }) {
  const navigate = useNavigate();
  const date = todayKey();
  const stateQuery = useJourneyState();
  const logQuery = useJourneyLog(type, date);
  const saveLog = useSaveDayLog(type, date);
  const copyYesterday = useCopyYesterdayLog(type, date);
  const [sheet, setSheet] = useState<{
    mode: 'add' | 'edit';
    section: LogSectionKey;
    item?: JourneyLogItem;
  } | null>(null);

  const record = stateQuery.data?.records[type];

  if (stateQuery.isLoading || logQuery.isLoading) {
    return (
      <div className="container-page space-y-4 py-4 sm:py-6">
        <Skeleton className="h-5 w-32" />
        <Skeleton className="h-10 w-64 max-w-full" />
        <Skeleton className="h-[80px] w-full rounded-2xl" />
        <Skeleton className="h-[140px] w-full rounded-2xl" />
        <Skeleton className="h-[140px] w-full rounded-2xl" />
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
          icon={Plus}
          title={`No ${JOURNEY_META[type].label} journey yet`}
          description="Pehle onboarding complete karo, phir daily meal log khul jayega."
          action={
            <Button className="rounded-full" onClick={() => navigate(JOURNEY_META[type].onboardingPath)}>
              Start {JOURNEY_META[type].label} journey
            </Button>
          }
        />
      </div>
    );
  }

  const log: JourneyDayLog = logQuery.data ?? emptyDayLog();
  const totals = logTotals(log);
  const targets = record.plan.targets;
  const streetNote =
    type === 'weight-loss'
      ? 'Limit — high calorie / low satiety. Khao to log karo, no guilt.'
      : 'Not primary surplus — calorie-dense nutrient-dense foods better hain. Khaya to log karo, no guilt.';

  const persist = (next: JourneyDayLog, successMessage?: string) => {
    saveLog.mutate(next, {
      onSuccess: () => {
        if (successMessage) toast.success(successMessage);
      },
      onError: (error) => toast.error(getApiError(error).message)
    });
  };

  const onSheetSave = (item: JourneyLogItem) => {
    if (!sheet) return;
    const section = sheet.section;
    const nextSection =
      sheet.mode === 'edit' && sheet.item
        ? log[section].map((entry) => (entry.id === sheet.item!.id ? item : entry))
        : [...log[section], item];
    persist({ ...log, [section]: nextSection }, sheet.mode === 'edit' ? 'Food updated.' : 'Food logged.');
    setSheet(null);
  };

  const removeItem = (section: LogSectionKey, id: string) => {
    persist(
      { ...log, [section]: log[section].filter((item) => item.id !== id) },
      'Food removed.'
    );
  };

  const onCopyYesterday = () => {
    copyYesterday.mutate(undefined, {
      onSuccess: (copied) =>
        toast.success(copied ? 'Yesterday ka log copy ho gaya.' : 'Kal ka koi log nahi mila.'),
      onError: (error) => toast.error(getApiError(error).message)
    });
  };

  const allLogged = totals.sectionsLogged === 6;

  return (
    <div className="container-page space-y-4 py-4 pb-6 sm:py-6">
      <Link
        to={`/journeys/${type}`}
        className="inline-flex items-center gap-1 text-sm text-white/45 transition-colors hover:text-white"
      >
        <ChevronLeft className="size-4" aria-hidden="true" /> Journey dashboard
      </Link>

      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#e11d2e]">
            {JOURNEY_META[type].label} · Daily log
          </p>
          <h1 className="mt-1 font-display text-3xl font-extrabold leading-none sm:text-4xl">
            {formatDateLong(date)}
          </h1>
          <p className="mt-2 text-sm text-white/45">
            {totals.sectionsLogged} of 6 sections logged
          </p>
          <Progress
            value={(totals.sectionsLogged / 6) * 100}
            label="Sections logged"
            className="mt-2 h-1.5 max-w-xs bg-white/10"
          />
        </div>
        <Button
          variant="outline"
          size="sm"
          className="w-fit rounded-full border-white/12 text-white/60 hover:bg-white/[0.05] hover:text-white"
          onClick={onCopyYesterday}
          disabled={copyYesterday.isPending}
        >
          <Copy className="size-3.5" aria-hidden="true" /> Same as yesterday
        </Button>
      </header>

      {totals.sectionsLogged === 0 ? (
        <p className="rounded-2xl border border-dashed border-white/12 px-4 py-3 text-center text-xs text-white/40">
          Aaj abhi kuch log nahi — pehla meal add karo.
        </p>
      ) : null}

      {allLogged ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-success/30 bg-success/[0.07] px-4 py-3 text-sm text-success">
          <span className="inline-flex items-center gap-2 font-medium">
            <CheckCircle2 className="size-4" aria-hidden="true" /> Day complete — all 6 sections
            logged.
          </span>
          <Button
            size="sm"
            variant="outline"
            className="rounded-full border-success/30 text-success hover:bg-success/10 hover:text-success"
            onClick={() => navigate(`/journeys/${type}/checkin`)}
          >
            Evening check-in <ArrowRight className="size-3.5" aria-hidden="true" />
          </Button>
        </div>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
        <div className="space-y-3">
          <div className="lg:hidden">
            <SummaryCard
              type={type}
              totals={totals}
              targets={targets}
              onComplete={() => navigate(`/journeys/${type}/checkin`)}
            />
          </div>

          {LOG_SECTIONS.map((section) => {
            const items = log[section.key];
            const isStreet = section.key === 'street_food';
            const isDrinks = section.key === 'drinks';
            const waterLogged = isDrinks && items.some((item) => item.tags.includes('water'));
            return (
              <section
                key={section.key}
                className={cn(
                  'rounded-2xl border bg-[#0a0a0c] p-4 sm:p-5',
                  isStreet ? 'border-warning/25' : 'border-white/10'
                )}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-display text-xl font-bold text-[#f7f2e8]">
                        {section.label}
                      </h2>
                      {isStreet ? (
                        <Badge variant="warning">
                          {type === 'weight-loss' ? 'Limit' : 'Not primary surplus'}
                        </Badge>
                      ) : null}
                      {waterLogged ? (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-success">
                          <Check className="size-3.5" aria-hidden="true" /> Water logged
                        </span>
                      ) : null}
                    </div>
                    {isStreet ? (
                      <p className="mt-1 max-w-md text-xs leading-relaxed text-white/40">
                        {streetNote}
                      </p>
                    ) : null}
                    {isDrinks ? (
                      <p className="mt-1 text-[11px] text-white/30">
                        Pani positive hai — water log karna achhi habit hai.
                      </p>
                    ) : null}
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    className={cn(
                      'rounded-full border-white/12 text-white/65 hover:bg-white/[0.05] hover:text-white',
                      isStreet &&
                        'border-warning/30 text-warning hover:bg-warning/10 hover:text-warning'
                    )}
                    onClick={() => setSheet({ mode: 'add', section: section.key })}
                    disabled={saveLog.isPending}
                  >
                    <Plus className="size-4" aria-hidden="true" /> {section.addLabel}
                  </Button>
                </div>

                {items.length ? (
                  <ul className="mt-3 space-y-2">
                    {items.map((item) => (
                      <li
                        key={item.id}
                        className="rounded-xl border border-white/8 bg-white/[0.02] p-3"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-[#f7f2e8]">
                              {item.name}{' '}
                              <span className="font-normal text-white/35">· {item.portion}</span>
                            </p>
                            <p className="mt-0.5 text-xs text-white/45">
                              ~{item.calories} kcal · P {item.proteinG} g
                            </p>
                            {item.tags.filter((tag) => tag !== 'water').length ? (
                              <div className="mt-1.5 flex flex-wrap gap-1">
                                {item.tags
                                  .filter((tag) => tag !== 'water')
                                  .map((tag) => (
                                    <span
                                      key={tag}
                                      className="rounded-full border border-white/10 px-2 py-0.5 text-[10px] text-white/45"
                                    >
                                      {tag}
                                    </span>
                                  ))}
                              </div>
                            ) : null}
                            {item.hungerBefore !== undefined || item.fullnessAfter !== undefined ? (
                              <p className="mt-1.5 text-[11px] text-white/35">
                                Hunger {item.hungerBefore ?? '—'}/5 · Fullness{' '}
                                {item.fullnessAfter ?? '—'}/5
                              </p>
                            ) : null}
                            {item.notes ? (
                              <p className="mt-1 text-[11px] text-white/35">{item.notes}</p>
                            ) : null}
                          </div>
                          <div className="flex shrink-0 gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              aria-label={`Edit ${item.name}`}
                              className="h-8 w-8 text-white/45 hover:bg-white/[0.05] hover:text-white"
                              onClick={() =>
                                setSheet({ mode: 'edit', section: section.key, item })
                              }
                            >
                              <Pencil className="size-3.5" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              aria-label={`Remove ${item.name}`}
                              className="h-8 w-8 text-white/40 hover:bg-destructive/10 hover:text-destructive"
                              onClick={() => removeItem(section.key, item.id)}
                              disabled={saveLog.isPending}
                            >
                              <Trash2 className="size-3.5" />
                            </Button>
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-3 rounded-xl border border-dashed border-white/10 px-3 py-3 text-center text-xs text-white/30">
                    Abhi kuch log nahi — {section.addLabel.toLowerCase()} se shuru karein.
                  </p>
                )}
              </section>
            );
          })}
        </div>

        <aside className="hidden space-y-3 lg:sticky lg:top-24 lg:block">
          <SummaryCard
            type={type}
            totals={totals}
            targets={targets}
            onComplete={() => navigate(`/journeys/${type}/checkin`)}
          />
          <p className="px-1 text-[11px] leading-relaxed text-white/30">
            Har item edit ya remove ho sakta hai. Totals items se estimate hote hain.
          </p>
        </aside>
      </div>

      <div className="sticky bottom-[calc(0.75rem+env(safe-area-inset-bottom))] z-20 lg:hidden">
        <Card className="flex items-center justify-between gap-3 border-white/10 bg-[#0a0a0c]/95 p-3 shadow-2xl backdrop-blur">
          <p className="text-xs text-white/45">{totals.sectionsLogged} of 6 logged</p>
          <Button
            className="rounded-full"
            onClick={() => navigate(`/journeys/${type}/checkin`)}
          >
            Complete day <ArrowRight className="size-4" aria-hidden="true" />
          </Button>
        </Card>
      </div>

      <AddFoodSheet
        open={Boolean(sheet)}
        onOpenChange={(open) => {
          if (!open) setSheet(null);
        }}
        section={sheet?.section ?? 'breakfast'}
        initial={sheet?.mode === 'edit' ? sheet.item ?? null : null}
        onSave={onSheetSave}
      />
    </div>
  );
}
