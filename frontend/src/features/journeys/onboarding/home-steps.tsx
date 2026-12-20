import { Link } from 'react-router-dom';
import { CONDITION_OPTIONS, INJURY_OPTIONS } from '../triage';
import {
  ChoiceCards,
  ChipSelect,
  InlineNote,
  WizardField,
  YesNoToggle
} from '../components/wizard-shell';
import type { JourneyStepDef } from './step-types';
import { toggleMulti, triagePreviewRows } from './step-types';

const HOME_GOAL_OPTIONS: {
  value: NonNullable<import('../types').JourneyAnswers['homeGoal']>;
  label: string;
  description: string;
}[] = [
  { value: 'maintain', label: 'Maintain fitness', description: 'Stay active and consistent at home' },
  { value: 'lose_weight', label: 'Lose weight', description: 'Move more and lose fat' },
  { value: 'gain_strength', label: 'Gain strength', description: 'Bodyweight and band strength' },
  { value: 'mobility', label: 'Mobility', description: 'Flexibility and easier movement' }
];
const EQUIPMENT_OPTIONS = ['None', 'Yoga mat', 'Resistance bands', 'Dumbbells'].map((value) => ({
  value,
  label: value
}));
const DAYS_OPTIONS = ['3', '4', '5', '6'].map((value) => ({ value, label: value }));
const MINUTES_OPTIONS = ['15', '20', '30'].map((value) => ({ value, label: `${value} min` }));
const LEVEL_OPTIONS: {
  value: NonNullable<import('../types').JourneyAnswers['homeLevel']>;
  label: string;
  description: string;
}[] = [
  { value: 'beginner', label: 'Beginner', description: 'New or returning after a break' },
  { value: 'intermediate', label: 'Intermediate', description: 'Comfortable with basic moves' },
  { value: 'advanced', label: 'Advanced', description: 'Ready for harder progressions' }
];

const goalLabel = (value?: string) =>
  HOME_GOAL_OPTIONS.find((option) => option.value === value)?.label ?? '—';
const levelLabel = (value?: string) =>
  LEVEL_OPTIONS.find((option) => option.value === value)?.label ?? 'Beginner';

export const HOME_STEPS: JourneyStepDef[] = [
  {
    key: 'goal',
    title: 'Goal',
    helper: 'Ghar par fitness se aap kya chahte hain?',
    validate: (answers) => (answers.homeGoal ? null : 'Select a goal.'),
    snapshot: (answers) => [{ label: 'Goal', value: goalLabel(answers.homeGoal) }],
    render: ({ answers, set }) => (
      <>
        <WizardField label="Primary goal">
          <ChoiceCards
            columns={2}
            options={HOME_GOAL_OPTIONS}
            value={answers.homeGoal}
            onChange={(value) => set({ homeGoal: value })}
          />
        </WizardField>
        {answers.homeGoal === 'lose_weight' ? (
          <InlineNote>
            Weight loss ke saath daily meal log aur guidance chahiye?{' '}
            <Link
              to="/journeys/onboarding/weight-loss"
              className="font-medium text-[#e11d2e] underline underline-offset-2"
            >
              Weight Loss journey dekhein
            </Link>
            . (Dono goals combine ho sakte hain.)
          </InlineNote>
        ) : null}
      </>
    )
  },
  {
    key: 'equipment',
    title: 'Equipment',
    helper: 'Ghar par kya equipment available hai?',
    snapshot: (answers) => [
      {
        label: 'Equipment',
        value: answers.homeEquipment?.length ? answers.homeEquipment.join(', ') : 'None'
      }
    ],
    render: ({ answers, set }) => (
      <WizardField label="Equipment at home" hint="Multiple select karein">
        <ChipSelect
          options={EQUIPMENT_OPTIONS}
          selected={answers.homeEquipment?.length ? answers.homeEquipment : ['None']}
          onToggle={(value) =>
            set({
              homeEquipment: toggleMulti(
                answers.homeEquipment?.length ? answers.homeEquipment : ['None'],
                value,
                'None'
              )
            })
          }
          label="Equipment at home"
        />
      </WizardField>
    )
  },
  {
    key: 'time',
    title: 'Time',
    helper: 'Hafte me kitne din aur roz kitne minute?',
    validate: (answers) => {
      if (!answers.homeDaysPerWeek) return 'Select days per week.';
      if (!answers.homeMinutes) return 'Select minutes per day.';
      return null;
    },
    snapshot: (answers) => [
      {
        label: 'Schedule',
        value: `${answers.homeDaysPerWeek ?? '—'} days/week · ${answers.homeMinutes ?? '—'} min`
      }
    ],
    render: ({ answers, set }) => (
      <>
        <WizardField label="Days per week">
          <ChipSelect
            options={DAYS_OPTIONS}
            selected={answers.homeDaysPerWeek ? [String(answers.homeDaysPerWeek)] : []}
            onToggle={(value) => set({ homeDaysPerWeek: Number(value) })}
            label="Days per week"
          />
        </WizardField>
        <WizardField label="Minutes per day">
          <ChipSelect
            options={MINUTES_OPTIONS}
            selected={answers.homeMinutes ? [String(answers.homeMinutes)] : []}
            onToggle={(value) => set({ homeMinutes: Number(value) })}
            label="Minutes per day"
          />
        </WizardField>
      </>
    )
  },
  {
    key: 'level',
    title: 'Level',
    helper: 'Aapka current fitness level kya hai?',
    validate: (answers) => (answers.homeLevel ? null : 'Select your level.'),
    snapshot: (answers) => [
      { label: 'Level', value: levelLabel(answers.homeLevel) },
      {
        label: 'Plan',
        value: `${answers.homeDaysPerWeek ?? '—'} days · ${answers.homeMinutes ?? '—'} min`
      }
    ],
    render: ({ answers, set }) => (
      <WizardField label="Fitness level">
        <ChoiceCards
          columns={1}
          options={LEVEL_OPTIONS}
          value={answers.homeLevel}
          onChange={(value) => set({ homeLevel: value })}
        />
      </WizardField>
    )
  },
  {
    key: 'safety',
    title: 'Safety',
    helper: 'Injury, condition ya pregnancy? Plan low-intensity adjust hoga aur clinician note dikhega.',
    why: 'Safe home exercises chunne ke liye.',
    snapshot: (answers) => triagePreviewRows('home', answers),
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
        <WizardField label="Pregnancy / breastfeeding">
          <YesNoToggle
            value={answers.pregnancy}
            onChange={(value) => set({ pregnancy: value })}
          />
        </WizardField>
        <InlineNote tone="warning">
          Pregnancy ya medical condition ho to plan low-intensity rahega — clinician se confirm
          karein.
        </InlineNote>
      </>
    )
  }
];
