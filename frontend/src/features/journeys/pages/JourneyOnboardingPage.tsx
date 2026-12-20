import { useEffect, useMemo, useState } from 'react';
import { Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { getApiError } from '@/lib/api';
import { JOURNEY_META, isJourneyType } from '../config';
import { useStartJourney } from '../api';
import {
  buildJourneyPlan,
  defaultOnboardingAnswers,
  getJourneyState,
  getOnboardingDraft,
  saveOnboardingDraft
} from '../mock';
import { triageFor } from '../triage';
import { PlanRevealCard } from '../components/plan-reveal-card';
import { RedCareScreen, YellowClinicianScreen } from '../components/safety-screens';
import { WizardShell, WizardStepLayout } from '../components/wizard-shell';
import { getJourneySteps } from '../onboarding';
import type { JourneyAnswers, JourneyType } from '../types';

export default function JourneyOnboardingPage() {
  const { type: typeParam } = useParams();
  if (!isJourneyType(typeParam)) return <Navigate to="/journeys" replace />;
  return <OnboardingWizard key={typeParam} type={typeParam} />;
}

function OnboardingWizard({ type }: { type: JourneyType }) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const editMode = searchParams.get('edit') === '1';
  const steps = useMemo(() => getJourneySteps(type), [type]);
  const totalScreens = steps.length + 1;
  const startJourney = useStartJourney();

  const [initial] = useState(() => {
    const record = getJourneyState().records[type];
    const draft = getOnboardingDraft(type);
    const base = { ...defaultOnboardingAnswers(), ...(record?.answers ?? {}) };
    if (editMode) return { answers: base, step: 0 };
    return {
      answers: { ...base, ...(draft?.answers ?? {}) },
      step: draft?.step ?? 0
    };
  });

  const [answers, setAnswers] = useState<JourneyAnswers>(initial.answers);
  const [stepIndex, setStepIndex] = useState(Math.min(initial.step, steps.length - 1));
  const [phase, setPhase] = useState<'steps' | 'result' | 'yellow' | 'red'>('steps');
  const [error, setError] = useState<string | null>(null);
  const [consent, setConsent] = useState(false);

  useEffect(() => {
    saveOnboardingDraft(type, {
      step: phase === 'steps' ? stepIndex : steps.length - 1,
      answers
    });
  }, [answers, stepIndex, phase, steps.length, type]);

  const triage = useMemo(() => triageFor(type, answers), [type, answers]);
  const plan = useMemo(() => buildJourneyPlan(type, answers), [type, answers]);
  const set = (patch: Partial<JourneyAnswers>) =>
    setAnswers((current) => ({ ...current, ...patch }));

  const handleSaveExit = () => {
    toast.success('Progress saved.');
    navigate('/journeys');
  };

  const handleContinue = () => {
    const currentStep = steps[stepIndex];
    const validation = currentStep.validate?.(answers) ?? null;
    if (validation) {
      setError(validation);
      return;
    }
    setError(null);

    if (stepIndex < steps.length - 1) {
      setStepIndex(stepIndex + 1);
      return;
    }

    if (type === 'weight-loss' || type === 'weight-gain') {
      if (triage.level === 'red') {
        setPhase('red');
        return;
      }
      if (triage.level === 'yellow') {
        startJourney.mutate({
          type,
          answers,
          status: 'review_needed',
          preserveProgress: editMode
        });
        setPhase('yellow');
        return;
      }
    }
    setPhase('result');
  };

  const handleStart = () => {
    if (!consent) return;
    startJourney.mutate(
      { type, answers, preserveProgress: editMode },
      {
        onSuccess: () => {
          toast.success('Journey started.');
          navigate(type === 'gym' ? '/plan' : JOURNEY_META[type].dashboardPath);
        },
        onError: (apiError) => toast.error(getApiError(apiError).message)
      }
    );
  };

  const safetyReview = phase === 'yellow' || phase === 'red';
  const stepLabel =
    phase === 'result'
      ? `Step ${totalScreens} of ${totalScreens}`
      : safetyReview
        ? `Step ${steps.length} of ${totalScreens} · Safety review`
        : `Step ${stepIndex + 1} of ${totalScreens}`;
  const progress =
    phase === 'result' ? 100 : Math.round(((stepIndex + 1) / totalScreens) * 100);

  const backToSafetyStep = () => {
    setPhase('steps');
    setStepIndex(steps.length - 1);
    setError(null);
  };

  return (
    <WizardShell stepLabel={stepLabel} progress={progress} onSaveExit={handleSaveExit}>
      {phase === 'result' ? (
        <PlanRevealCard
          type={type}
          plan={plan}
          triage={triage}
          consent={consent}
          onConsentChange={setConsent}
          onStart={handleStart}
          onEditAnswers={() => {
            setPhase('steps');
            setStepIndex(0);
          }}
          pending={startJourney.isPending}
        />
      ) : phase === 'yellow' ? (
        <YellowClinicianScreen
          reasons={triage.reasons}
          onBack={backToSafetyStep}
          onSaveExit={handleSaveExit}
        />
      ) : phase === 'red' ? (
        <RedCareScreen
          reasons={triage.reasons}
          onUnderstand={() => navigate('/journeys')}
          onBack={backToSafetyStep}
        />
      ) : (
        <WizardStepLayout
          title={steps[stepIndex].title}
          helper={steps[stepIndex].helper}
          why={steps[stepIndex].why}
          error={error}
          snapshot={steps[stepIndex].snapshot(answers)}
          onBack={() => {
            setError(null);
            setStepIndex((current) => Math.max(0, current - 1));
          }}
          backDisabled={stepIndex === 0}
          onContinue={handleContinue}
          continueLabel={steps[stepIndex].continueLabel}
          continueDisabled={startJourney.isPending}
        >
          {steps[stepIndex].render({ answers, set })}
        </WizardStepLayout>
      )}
    </WizardShell>
  );
}
