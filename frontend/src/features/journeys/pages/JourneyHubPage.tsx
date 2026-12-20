import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, FlaskConical } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { ErrorState } from '@/components/error-state';
import { cn } from '@/lib/utils';
import { JOURNEY_META, JOURNEY_ORDER } from '../config';
import { useClearActiveGuided, useJourneyState } from '../api';
import { JourneyCard } from '../components/journey-card';
import type { JourneyType } from '../types';

type ConfirmState =
  | { mode: 'end' }
  | { mode: 'switch'; target: JourneyType }
  | null;

export default function JourneyHubPage() {
  const navigate = useNavigate();
  const stateQuery = useJourneyState();
  const clearActiveGuided = useClearActiveGuided();
  const [confirm, setConfirm] = useState<ConfirmState>(null);

  const state = stateQuery.data;
  const activeGuided = state?.activeGuided ?? null;
  const gymActive = Boolean(state?.gymActive);
  const primaryActive: JourneyType | null = activeGuided ?? (gymActive ? 'gym' : null);
  const activeRecord = primaryActive ? state?.records[primaryActive] : undefined;
  const activeHighlighted = primaryActive
    ? activeRecord?.triage.level === 'yellow'
      ? 'warning'
      : activeRecord?.triage.level === 'red'
        ? 'danger'
        : 'success'
    : 'success';

  const handleSelect = (type: JourneyType) => {
    const isActive =
      type === primaryActive || (type === 'gym' && gymActive && primaryActive === 'gym');
    if (isActive) {
      navigate(JOURNEY_META[type].dashboardPath);
      return;
    }
    if (type !== 'gym' && activeGuided && activeGuided !== type) {
      setConfirm({ mode: 'switch', target: type });
      return;
    }
    navigate(JOURNEY_META[type].onboardingPath);
  };

  const handleConfirm = () => {
    const current = confirm;
    clearActiveGuided.mutate(undefined, {
      onSuccess: () => {
        setConfirm(null);
        if (current?.mode === 'switch') {
          navigate(JOURNEY_META[current.target].onboardingPath);
        }
      }
    });
  };

  if (stateQuery.isLoading) {
    return (
      <div className="container-page py-6 sm:py-8">
        <div className="space-y-3">
          <Skeleton className="h-5 w-24" />
          <Skeleton className="h-10 w-72 max-w-full" />
          <Skeleton className="h-4 w-96 max-w-full" />
        </div>
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-[260px] rounded-2xl" />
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

  return (
    <div className="container-page py-5 sm:py-8">
      <header className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full border border-[#e11d2e]/40 px-3.5 py-1 text-[10px] font-semibold uppercase tracking-[0.22em] text-[#e11d2e]">
            JOURNEYS
          </span>
          <h1 className="mt-3 font-display text-[clamp(2.4rem,4.6vw,3.6rem)] font-extrabold leading-[0.92] tracking-[-0.015em] text-[#f7f2e8]">
            Choose your <span className="italic text-[#e11d2e]">journey.</span>
          </h1>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-white/45">
            Aap apna goal choose karo — hum plan, tracking aur daily guidance denge.
          </p>
        </div>
        <p className="shrink-0 text-xs text-white/35 lg:text-right">2–3 min setup · Free</p>
      </header>

      {primaryActive ? (
        <section
          className={cn(
            'mt-5 flex flex-col gap-4 rounded-2xl border p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between',
            activeHighlighted === 'warning'
              ? 'border-warning/30 bg-warning/[0.07]'
              : activeHighlighted === 'danger'
                ? 'border-destructive/35 bg-destructive/[0.07]'
                : 'border-success/25 bg-success/[0.05]'
          )}
        >
          <div className="flex items-start gap-3">
            <span
              className={cn(
                'mt-1.5 size-2.5 shrink-0 rounded-full',
                activeHighlighted === 'warning'
                  ? 'bg-warning'
                  : activeHighlighted === 'danger'
                    ? 'bg-destructive'
                    : 'bg-success'
              )}
              aria-hidden="true"
            />
            <div className="min-w-0">
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-white/40">
                Active journey
              </p>
              <p className="mt-1 font-display text-2xl font-bold leading-tight text-[#f7f2e8]">
                {JOURNEY_META[primaryActive].label}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-white/50">
                {primaryActive === 'gym'
                  ? `Ongoing${activeRecord?.plan.highlights[0] ? ` · ${activeRecord.plan.highlights[0]}` : ''}`
                  : activeRecord
                    ? `Week ${activeRecord.week} of 3 · ${activeRecord.plan.overallGoal ?? activeRecord.plan.durationLabel}${
                        activeRecord.triage.level === 'yellow'
                          ? ' · Clinician review needed'
                          : activeRecord.triage.level === 'red'
                            ? ' · Urgent care needed'
                            : ' · Green status'
                      }`
                    : 'In progress'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {activeRecord?.triage.level === 'green' ||
            (!activeRecord && primaryActive === 'gym') ? (
              <Button
                type="button"
                className="rounded-full"
                onClick={() => navigate(JOURNEY_META[primaryActive].dashboardPath)}
              >
                Resume journey <ArrowRight className="size-4" aria-hidden="true" />
              </Button>
            ) : (
              <Button
                type="button"
                variant="outline"
                className="rounded-full border-warning/35 text-warning hover:bg-warning/10 hover:text-warning"
                onClick={() => navigate('/profile')}
              >
                Update health details
              </Button>
            )}
            {primaryActive !== 'gym' ? (
              <Button
                type="button"
                variant="outline"
                className="rounded-full border-white/15 text-white/65 hover:bg-white/[0.05] hover:text-white"
                onClick={() => setConfirm({ mode: 'end' })}
              >
                Switch journey
              </Button>
            ) : null}
          </div>
        </section>
      ) : null}

      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        {JOURNEY_ORDER.map((type) => {
          const record = state?.records[type];
          const active =
            type === primaryActive || (type === 'gym' && gymActive && primaryActive === 'gym');
          return (
            <JourneyCard
              key={type}
              type={type}
              active={active}
              activeStatus={record?.status ?? 'in_progress'}
              onSelect={() => handleSelect(type)}
            />
          );
        })}
      </div>

      <section className="mt-6 flex flex-col gap-3 rounded-2xl border border-white/10 bg-white/[0.02] p-4 text-xs leading-relaxed text-white/45 sm:flex-row sm:items-center sm:justify-between">
        <p className="flex items-start gap-2">
          <FlaskConical className="mt-0.5 size-4 shrink-0 text-white/30" aria-hidden="true" />
          Ye plans educational hain. Pregnancy, eating disorder, ya medical condition ho to pehle
          clinician se milein.
        </p>
        <button
          type="button"
          onClick={() => navigate('/profile')}
          className="shrink-0 text-left text-xs font-medium text-[#e11d2e] transition-colors hover:text-[#ff5a6b]"
        >
          Read safety guidelines
        </button>
      </section>

      <ConfirmDialog
        open={Boolean(confirm)}
        onOpenChange={(open) => {
          if (!open) setConfirm(null);
        }}
        title={confirm?.mode === 'switch' ? 'Switch journey?' : 'End active journey?'}
        description={
          confirm?.mode === 'switch'
            ? 'Aapka current 3-week plan band ho jayega. Continue?'
            : 'Aapka current 3-week plan band ho jayega. Aap baad me koi naya journey choose kar sakte hain.'
        }
        confirmLabel={confirm?.mode === 'switch' ? 'Switch journey' : 'End journey'}
        destructive
        pending={clearActiveGuided.isPending}
        onConfirm={handleConfirm}
        className="plan-theme"
      />
    </div>
  );
}
