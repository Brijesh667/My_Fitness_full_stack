import { Link } from 'react-router-dom';
import { CONDITION_OPTIONS, INJURY_OPTIONS } from '../triage';
import {
  ChoiceCards,
  ChipSelect,
  InlineNote,
  WizardField
} from '../components/wizard-shell';
import type { JourneyStepDef } from './step-types';
import { toggleMulti, triagePreviewRows } from './step-types';

const GYM_GOAL_OPTIONS: {
  value: NonNullable<import('../types').JourneyAnswers['gymGoal']>;
  label: string;
  description: string;
}[] = [
  { value: 'strength', label: 'Strength', description: 'Get stronger with progressive overload' },
  { value: 'muscle_gain', label: 'Muscle gain', description: 'Build muscle size' },
  { value: 'fat_loss', label: 'Fat loss', description: 'Lose fat while training' },
  { value: 'endurance', label: 'Endurance', description: 'Improve stamina and conditioning' },
  { value: 'general', label: 'General fitness', description: 'Overall health and movement' }
];
const EXPERIENCE_OPTIONS: {
  value: NonNullable<import('../types').JourneyAnswers['experience']>;
  label: string;
  description: string;
}[] = [
  { value: 'beginner', label: 'Beginner', description: 'New to lifting or under 6 months' },
  { value: 'intermediate', label: 'Intermediate', description: '6 months – 2 years consistent' },
  { value: 'advanced', label: 'Advanced', description: '2+ years structured training' }
];
const DAYS_OPTIONS = ['2', '3', '4', '5', '6'].map((value) => ({
  value,
  label: value
}));
const MINUTES_OPTIONS = ['30', '45', '60', '90'].map((value) => ({
  value,
  label: `${value} min`
}));
const SPLIT_OPTIONS: {
  value: NonNullable<import('../types').JourneyAnswers['split']>;
  label: string;
  description: string;
}[] = [
  { value: 'full_body', label: 'Full body', description: 'Each session trains the whole body' },
  { value: 'ppl', label: 'Push–Pull–Legs', description: 'Push, pull and leg focused days' },
  { value: 'upper_lower', label: 'Upper–Lower', description: 'Upper body and lower body days' },
  { value: 'bro', label: 'Bro split', description: 'One main muscle group per day' }
];
const EQUIPMENT_OPTIONS = [
  'Full gym',
  'Dumbbells',
  'Barbell',
  'Machines',
  'Resistance bands',
  'Bodyweight'
].map((value) => ({ value, label: value }));

const goalLabel = (value?: string) =>
  GYM_GOAL_OPTIONS.find((option) => option.value === value)?.label ?? '—';
const experienceLabel = (value?: string) =>
  EXPERIENCE_OPTIONS.find((option) => option.value === value)?.label ?? 'Beginner';
const splitLabel = (value?: string) =>
  SPLIT_OPTIONS.find((option) => option.value === value)?.label ?? '—';

export const GYM_STEPS: JourneyStepDef[] = [
  {
    key: 'goal',
    title: 'Goal',
    helper: 'Gym me aap kya achieve karna chahte hain?',
    validate: (answers) => (answers.gymGoal ? null : 'Select a goal.'),
    snapshot: (answers) => [{ label: 'Goal', value: goalLabel(answers.gymGoal) }],
    render: ({ answers, set }) => (
      <>
        <WizardField label="Primary goal">
          <ChoiceCards
            columns={2}
            options={GYM_GOAL_OPTIONS}
            value={answers.gymGoal}
            onChange={(value) => set({ gymGoal: value })}
          />
        </WizardField>
        {answers.gymGoal === 'fat_loss' ? (
          <InlineNote>
            Weight loss ke saath daily meal log aur guidance chahiye?{' '}
            <Link
              to="/journeys/onboarding/weight-loss"
              className="font-medium text-[#e11d2e] underline underline-offset-2"
            >
              Weight Loss journey better hai
            </Link>
            .
          </InlineNote>
        ) : null}
      </>
    )
  },
  {
    key: 'experience',
    title: 'Experience',
    helper: 'Aapka training experience kya hai?',
    validate: (answers) => (answers.experience ? null : 'Select your experience level.'),
    snapshot: (answers) => [
      {
        label: 'Recommended',
        value:
          answers.experience === 'advanced'
            ? '4–5 days/week'
            : answers.experience === 'intermediate'
              ? '4 days/week'
              : '3 days/week'
      },
      { label: 'Level', value: experienceLabel(answers.experience) }
    ],
    render: ({ answers, set }) => (
      <WizardField label="Experience">
        <ChoiceCards
          columns={1}
          options={EXPERIENCE_OPTIONS}
          value={answers.experience}
          onChange={(value) => set({ experience: value })}
        />
      </WizardField>
    )
  },
  {
    key: 'schedule',
    title: 'Schedule',
    helper: 'Hafte me kitne din aur kitni der train kar sakte hain?',
    validate: (answers) => {
      if (!answers.daysPerWeek) return 'Select days per week.';
      if (!answers.sessionMinutes) return 'Select session duration.';
      return null;
    },
    snapshot: (answers) => [
      {
        label: 'Schedule',
        value: `${answers.daysPerWeek ?? '—'} days/week · ${answers.sessionMinutes ?? '—'} min`
      }
    ],
    render: ({ answers, set }) => (
      <>
        <WizardField label="Days per week">
          <ChipSelect
            options={DAYS_OPTIONS}
            selected={answers.daysPerWeek ? [String(answers.daysPerWeek)] : []}
            onToggle={(value) => set({ daysPerWeek: Number(value) })}
            label="Days per week"
          />
        </WizardField>
        <WizardField label="Session duration">
          <ChipSelect
            options={MINUTES_OPTIONS}
            selected={answers.sessionMinutes ? [String(answers.sessionMinutes)] : []}
            onToggle={(value) => set({ sessionMinutes: Number(value) })}
            label="Session duration"
          />
        </WizardField>
      </>
    )
  },
  {
    key: 'split',
    title: 'Split preference',
    helper: 'Apna favourite split aur available equipment chunein.',
    validate: (answers) => (answers.split ? null : 'Select a split preference.'),
    snapshot: (answers) => [
      { label: 'Split', value: splitLabel(answers.split) },
      {
        label: 'Equipment',
        value: answers.equipment?.length ? answers.equipment.join(', ') : '—'
      }
    ],
    render: ({ answers, set }) => (
      <>
        <WizardField label="Split preference">
          <ChoiceCards
            columns={2}
            options={SPLIT_OPTIONS}
            value={answers.split}
            onChange={(value) => set({ split: value })}
          />
        </WizardField>
        <WizardField label="Equipment available">
          <ChipSelect
            options={EQUIPMENT_OPTIONS}
            selected={answers.equipment ?? []}
            onToggle={(value) => {
              const current = answers.equipment ?? [];
              set({
                equipment: current.includes(value)
                  ? current.filter((item) => item !== value)
                  : [...current, value]
              });
            }}
            label="Equipment available"
          />
        </WizardField>
      </>
    )
  },
  {
    key: 'safety',
    title: 'Safety',
    helper: 'Koi injury ya medical condition? Ye plan ko lock nahi karta, lekin note zaroor dikhega.',
    why: 'Safe exercise selection ke liye — gym plan exercise guidance hai.',
    snapshot: (answers) => triagePreviewRows('gym', answers),
    render: ({ answers, set }) => (
      <>
        <WizardField label="Injuries" hint="Select all that apply">
          <ChipSelect
            options={INJURY_OPTIONS}
            selected={answers.injuries ?? ['none']}
            onToggle={(value) => set({ injuries: toggleMulti(answers.injuries, value) })}
            label="Injuries"
          />
        </WizardField>
        <WizardField label="Medical conditions" hint="Select all that apply">
          <ChipSelect
            options={CONDITION_OPTIONS}
            selected={answers.conditions ?? ['none']}
            onToggle={(value) => set({ conditions: toggleMulti(answers.conditions, value) })}
            label="Medical conditions"
          />
        </WizardField>
        <InlineNote>
          Injury ya condition positive ho to bhi plan continue hota hai, lekin clinician/trainer se
          confirm karein. 18 se kam umar par parent/guardian + coach supervision.
        </InlineNote>
      </>
    )
  }
];
