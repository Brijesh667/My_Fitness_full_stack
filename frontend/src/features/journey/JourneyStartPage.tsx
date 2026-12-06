import { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import {
  Stepper,
  StepperIndicator,
  StepperItem,
  StepperSeparator,
  StepperTitle,
  StepperTrigger
} from '@/components/ui/stepper';
import { useCreateJourney } from './api';
import { JOURNEY_LABELS } from '@/lib/dates';
import type { JourneyType } from '@/lib/types';
import { getApiError } from '@/lib/api';

const ACTIVITY = [
  ['sedentary', 'Sedentary'],
  ['lightly_active', 'Lightly active'],
  ['moderately_active', 'Moderately active'],
  ['very_active', 'Very active'],
  ['extremely_active', 'Extremely active']
] as const;
const EQUIPMENT = [
  ['bodyweight', 'Bodyweight'],
  ['dumbbells', 'Dumbbells'],
  ['barbell', 'Barbell'],
  ['machines', 'Machines'],
  ['resistance_bands', 'Bands'],
  ['cardio_machine', 'Cardio machine']
] as const;
const GYM_GOALS = [
  ['muscle_gain', 'Muscle gain', 'Size aur volume build karna'],
  ['strength', 'Strength', 'Heavy compound lifts par focus'],
  ['recomposition', 'Recomposition', 'Fat loss + muscle retention']
] as const;
const MAINTAIN_FOCUS = [
  ['general_fitness', 'General fitness', 'Balanced training aur diet'],
  ['steps_first', 'Steps first', 'Daily movement aur walking'],
  ['stay_active', 'Stay active', 'Consistency aur mobility']
] as const;

function Choice({
  active,
  title,
  description,
  onClick
}: {
  active: boolean;
  title: string;
  description?: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`w-full rounded-2xl border p-4 text-left transition-colors ${
        active
          ? 'border-[#e11d2e]/60 bg-[#e11d2e]/10'
          : 'border-white/10 bg-white/[0.02] hover:border-white/20'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-[#f7f2e8]">{title}</p>
          {description ? <p className="mt-1 text-xs leading-relaxed text-white/40">{description}</p> : null}
        </div>
        {active ? <Check className="mt-0.5 size-4 shrink-0 text-[#e11d2e]" /> : null}
      </div>
    </button>
  );
}

function injuriesToArray(value: string) {
  return value
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean)
    .slice(0, 10);
}

export default function JourneyStartPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const createJourney = useCreateJourney();
  const type = params.get('type') as JourneyType | null;

  const steps = useMemo(() => {
    if (type === 'weight_loss') return ['Weight', 'Target', 'Pace', 'Safety'];
    if (type === 'weight_gain') return ['Weight', 'Target', 'Safety'];
    if (type === 'gym') return ['Goal', 'Schedule', 'Equipment', 'Safety'];
    if (type === 'maintain_fitness') return ['Focus', 'Activity', 'Safety'];
    return [];
  }, [type]);

  const [step, setStep] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    currentWeightKg: 70,
    targetWeightKg: 65,
    weeklyPace: 'moderate',
    goal: 'muscle_gain',
    workoutDaysPerWeek: 4,
    focus: 'general_fitness',
    activityLevel: 'moderately_active',
    gender: 'male',
    equipment: ['bodyweight'] as string[],
    injuries: ''
  });

  if (!type || steps.length === 0) {
    return (
      <div className="container-page py-10">
        <p className="text-sm text-white/50">Journey not found.</p>
        <Button className="mt-4" onClick={() => navigate('/journey')}>
          Choose a journey
        </Button>
      </div>
    );
  }

  const update = (patch: Partial<typeof form>) => setForm((current) => ({ ...current, ...patch }));
  const toggleEquipment = (value: string) =>
    setForm((current) => ({
      ...current,
      equipment: current.equipment.includes(value)
        ? current.equipment.filter((item) => item !== value)
        : [...current.equipment, value]
    }));

  const canNext = (() => {
    if (type === 'weight_loss' || type === 'weight_gain') {
      if (step === 0) return form.currentWeightKg >= 20 && form.currentWeightKg <= 400;
      if (step === 1) return form.targetWeightKg >= 20 && form.targetWeightKg <= 400;
      return true;
    }
    if (type === 'gym') {
      if (step === 2) return form.equipment.length > 0;
      return true;
    }
    return true;
  })();

  const submit = () => {
    setError(null);
    const payload =
      type === 'weight_loss' || type === 'weight_gain'
        ? {
            type,
            currentWeightKg: form.currentWeightKg,
            targetWeightKg: form.targetWeightKg,
            ...(type === 'weight_loss' ? { weeklyPace: form.weeklyPace } : {}),
            activityLevel: form.activityLevel,
            injuries: injuriesToArray(form.injuries)
          }
        : type === 'gym'
          ? {
              type,
              goal: form.goal,
              workoutDaysPerWeek: form.workoutDaysPerWeek,
              equipment: form.equipment,
              injuries: injuriesToArray(form.injuries)
            }
          : {
              type,
              focus: form.focus,
              activityLevel: form.activityLevel,
              injuries: injuriesToArray(form.injuries)
            };

    createJourney.mutate(payload, {
      onSuccess: () => navigate('/journey/review'),
      onError: (apiError) => {
        const parsed = getApiError(apiError);
        setError(parsed.message);
      }
    });
  };

  const next = () => {
    if (!canNext) return;
    if (step === steps.length - 1) {
      submit();
      return;
    }
    setStep((current) => current + 1);
  };

  return (
    <div className="container-page py-5 sm:py-8">
      <div className="mx-auto max-w-2xl">
        <button
          type="button"
          onClick={() => navigate('/journey')}
          className="inline-flex items-center gap-1.5 text-sm text-white/45 hover:text-white"
        >
          <ArrowLeft className="size-4" /> Journeys
        </button>

        <div className="mt-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#e11d2e]">
              {JOURNEY_LABELS[type]}
            </p>
            <h1 className="mt-1 font-display text-3xl font-extrabold text-[#f7f2e8]">
              Step {step + 1} of {steps.length}
            </h1>
          </div>
        </div>

        <div className="mt-5 hidden sm:block">
          <Stepper value={step} onValueChange={setStep}>
            {steps.map((title, index) => (
              <StepperItem key={title} step={index} className="flex-1">
                <StepperTrigger className="w-full">
                  <StepperIndicator />
                  <StepperTitle className="hidden md:block">{title}</StepperTitle>
                </StepperTrigger>
                {index < steps.length - 1 ? <StepperSeparator /> : null}
              </StepperItem>
            ))}
          </Stepper>
        </div>

        <Card className="mt-4 p-5 sm:p-6">
          <h2 className="font-display text-2xl font-bold text-[#f7f2e8]">{steps[step]}</h2>

          <div className="mt-5 space-y-4">
            {(type === 'weight_loss' || type === 'weight_gain') && step === 0 ? (
              <div>
                <label className="text-sm font-medium text-white/70" htmlFor="current-weight">
                  Current weight (kg)
                </label>
                <Input
                  id="current-weight"
                  type="number"
                  min={20}
                  max={400}
                  value={form.currentWeightKg}
                  onChange={(event) => update({ currentWeightKg: Number(event.target.value) })}
                  className="mt-2 h-12"
                />
              </div>
            ) : null}

            {(type === 'weight_loss' || type === 'weight_gain') && step === 1 ? (
              <div>
                <label className="text-sm font-medium text-white/70" htmlFor="target-weight">
                  Target weight (kg)
                </label>
                <Input
                  id="target-weight"
                  type="number"
                  min={20}
                  max={400}
                  value={form.targetWeightKg}
                  onChange={(event) => update({ targetWeightKg: Number(event.target.value) })}
                  className="mt-2 h-12"
                />
                <p className="mt-2 text-xs text-white/35">
                  Safe range: {type === 'weight_loss' ? '0.25–1%' : '0.25–0.5%'} bodyweight per week.
                </p>
              </div>
            ) : null}

            {type === 'weight_loss' && step === 2 ? (
              <div className="space-y-2">
                {[
                  ['slow', 'Slow', '0.25% per week'],
                  ['moderate', 'Moderate', '0.5% per week'],
                  ['aggressive', 'Aggressive', '0.75% per week'],
                  ['fast', 'Fast', '1% per week']
                ].map(([value, title, description]) => (
                  <Choice
                    key={value}
                    active={form.weeklyPace === value}
                    title={title}
                    description={description}
                    onClick={() => update({ weeklyPace: value })}
                  />
                ))}
              </div>
            ) : null}

            {type === 'weight_gain' && step === 1 ? (
              <p className="rounded-xl border border-white/10 bg-white/[0.02] p-3 text-xs leading-relaxed text-white/45">
                Weight gain plan moderate pace (0.5% per week) par banega. Target 25% se zyada change nahi ho sakta.
              </p>
            ) : null}

            {type === 'gym' && step === 0 ? (
              <div className="space-y-2">
                {GYM_GOALS.map(([value, title, description]) => (
                  <Choice
                    key={value}
                    active={form.goal === value}
                    title={title}
                    description={description}
                    onClick={() => update({ goal: value })}
                  />
                ))}
              </div>
            ) : null}

            {type === 'gym' && step === 1 ? (
              <div>
                <label className="text-sm font-medium text-white/70" htmlFor="workout-days">
                  Workout days per week
                </label>
                <Input
                  id="workout-days"
                  type="number"
                  min={2}
                  max={6}
                  value={form.workoutDaysPerWeek}
                  onChange={(event) => update({ workoutDaysPerWeek: Number(event.target.value) })}
                  className="mt-2 h-12"
                />
              </div>
            ) : null}

            {type === 'gym' && step === 2 ? (
              <div className="grid gap-2 sm:grid-cols-2">
                {EQUIPMENT.map(([value, label]) => (
                  <Choice
                    key={value}
                    active={form.equipment.includes(value)}
                    title={label}
                    onClick={() => toggleEquipment(value)}
                  />
                ))}
              </div>
            ) : null}

            {type === 'maintain_fitness' && step === 0 ? (
              <div className="space-y-2">
                {MAINTAIN_FOCUS.map(([value, title, description]) => (
                  <Choice
                    key={value}
                    active={form.focus === value}
                    title={title}
                    description={description}
                    onClick={() => update({ focus: value })}
                  />
                ))}
              </div>
            ) : null}

            {(type === 'weight_loss' || type === 'weight_gain' || type === 'maintain_fitness') &&
            (type === 'weight_loss' ? step === 3 : type === 'weight_gain' ? step === 2 : step === 1) ? (
              <div>
                <label className="text-sm font-medium text-white/70" htmlFor="activity">
                  Activity level
                </label>
                <Select
                  id="activity"
                  value={form.activityLevel}
                  onChange={(event) => update({ activityLevel: event.target.value })}
                  className="mt-2 h-12"
                >
                  {ACTIVITY.map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </Select>
              </div>
            ) : null}

            {(type === 'gym' && step === 3) ||
            (type === 'maintain_fitness' && step === 2) ||
            (type === 'weight_loss' && step === 3) ||
            (type === 'weight_gain' && step === 2) ? (
              <div>
                <label className="text-sm font-medium text-white/70" htmlFor="injuries">
                  Injuries / medical conditions (optional)
                </label>
                <Input
                  id="injuries"
                  placeholder="e.g. lower back, knee"
                  value={form.injuries}
                  onChange={(event) => update({ injuries: event.target.value })}
                  className="mt-2 h-12"
                />
                <p className="mt-2 text-xs leading-relaxed text-white/35">
                  Informational only — not medical advice. Medical condition ho to qualified professional se consult karo.
                </p>
              </div>
            ) : null}
          </div>

          {error ? (
            <p role="alert" className="mt-4 rounded-xl border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {error}
            </p>
          ) : null}

          <div className="mt-6 flex items-center justify-between gap-2">
            <Button
              type="button"
              variant="outline"
              className="rounded-full"
              onClick={() => (step === 0 ? navigate('/journey') : setStep((current) => current - 1))}
            >
              <ArrowLeft className="size-4" /> Back
            </Button>
            <Button
              type="button"
              className="rounded-full"
              onClick={next}
              disabled={!canNext || createJourney.isPending}
            >
              {createJourney.isPending ? 'Saving…' : step === steps.length - 1 ? 'Review' : 'Next'}
              {!createJourney.isPending ? <ArrowRight className="size-4" /> : null}
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
}
