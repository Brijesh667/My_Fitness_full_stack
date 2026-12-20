import {
  ALLERGY_OPTIONS,
  CONDITION_OPTIONS,
  RED_FLAG_OPTIONS,
  calculateBmi,
  calculateMaintenance,
  healthyWeightRange,
  lossCalorieRange,
  lossFirstGoalText,
  safeGoalError,
  threeWeekLossMilestone,
  TIMEFRAME_LABELS
} from '../triage';
import type { JourneyAnswers, SnapshotRow, Timeframe } from '../types';
import {
  ChoiceCards,
  ChipSelect,
  InlineNote,
  ScaleButtons,
  WizardField,
  WizardNumberInput,
  WizardTextInput,
  YesNoToggle
} from '../components/wizard-shell';
import type { JourneyStepDef } from './step-types';
import {
  dietSnapshotBreakfast,
  dietSnapshotMeals,
  toggleMulti,
  togglePlain,
  triagePreviewRows
} from './step-types';

const TIMEFRAME_OPTIONS: { value: Timeframe; label: string }[] = [
  { value: '1m', label: '1 month' },
  { value: '3m', label: '3 months' },
  { value: '6m', label: '6 months' }
];

const ACTIVITY_OPTIONS: {
  value: NonNullable<JourneyAnswers['activityLevel']>;
  label: string;
  description: string;
}[] = [
  { value: 'sedentary', label: 'Mostly sitting', description: 'Desk job, little walking' },
  { value: 'light', label: 'Light', description: 'Some walking / light chores' },
  { value: 'moderate', label: 'Moderate', description: 'Regular movement / exercise' },
  { value: 'very_active', label: 'Very active', description: 'Active job or daily training' }
];

const MEAL_COUNT_OPTIONS = ['1', '2', '3', '4', '5', '6'].map((value) => ({ value, label: value }));
const SNACK_OPTIONS = ['0', '1', '2', '3+'].map((value) => ({ value, label: value }));
const SUGARY_OPTIONS = [
  { value: '0', label: '0' },
  { value: '1-2', label: '1–2' },
  { value: '3+', label: '3+' }
];
const EATING_OUT_OPTIONS = [
  { value: '0-1', label: '0–1 / week' },
  { value: '2-4', label: '2–4 / week' },
  { value: '5+', label: '5+ / week' }
];
const SEX_OPTIONS: {
  value: NonNullable<JourneyAnswers['sexAtBirth']>;
  label: string;
}[] = [
  { value: 'female', label: 'Female' },
  { value: 'male', label: 'Male' },
  { value: 'intersex', label: 'Intersex' },
  { value: 'prefer_not_to_say', label: 'Prefer not to say' }
];
const DIET_OPTIONS: {
  value: NonNullable<JourneyAnswers['dietType']>;
  label: string;
  description: string;
}[] = [
  { value: 'veg', label: 'Vegetarian', description: 'Dairy allowed, no eggs/meat' },
  { value: 'eggetarian', label: 'Eggetarian', description: 'Vegetarian + eggs' },
  { value: 'vegan', label: 'Vegan', description: 'No dairy, eggs or meat' },
  { value: 'non_veg', label: 'Non-vegetarian', description: 'All foods allowed' }
];
const BUDGET_OPTIONS: {
  value: NonNullable<JourneyAnswers['budget']>;
  label: string;
}[] = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' }
];
const COOKING_OPTIONS = [
  { value: 'under_15', label: 'Under 15 min' },
  { value: '15_30', label: '15–30 min' },
  { value: 'over_30', label: '30+ min' }
];

export const WEIGHT_LOSS_STEPS: JourneyStepDef[] = [
  {
    key: 'goal',
    title: 'Your goal',
    helper:
      'Kitna weight kam karna hai aur kitne time me? Hum pehle check karenge ki goal safe hai ya nahi.',
    why: 'Safe rate 0.5–1 kg/week hai — hum aapko realistic milestone batayenge.',
    validate: (answers) => safeGoalError('weight-loss', answers),
    snapshot: (answers) => [
      { label: 'Safe first goal', value: lossFirstGoalText(answers.currentWeightKg) },
      {
        label: '3-week milestone',
        value: threeWeekLossMilestone(answers.currentWeightKg, answers.goalWeightKg)
      },
      {
        label: 'Timeframe',
        value: answers.timeframe ? TIMEFRAME_LABELS[answers.timeframe] : '—'
      }
    ],
    render: ({ answers, set }) => (
      <>
        <div className="grid gap-4 sm:grid-cols-2">
          <WizardField id="wl-current" label="Current weight (kg)">
            <WizardNumberInput
              id="wl-current"
              value={answers.currentWeightKg}
              onChange={(value) => set({ currentWeightKg: value })}
              placeholder="e.g. 82"
              min={30}
              max={300}
              step={0.1}
            />
          </WizardField>
          <WizardField id="wl-goal" label="Goal weight (kg)">
            <WizardNumberInput
              id="wl-goal"
              value={answers.goalWeightKg}
              onChange={(value) => set({ goalWeightKg: value })}
              placeholder="e.g. 74"
              min={30}
              max={300}
              step={0.1}
            />
          </WizardField>
        </div>
        <WizardField label="Timeframe">
          <ChoiceCards
            columns={3}
            options={TIMEFRAME_OPTIONS}
            value={answers.timeframe}
            onChange={(value) => set({ timeframe: value })}
          />
        </WizardField>
      </>
    )
  },
  {
    key: 'basics',
    title: 'Basics',
    helper: 'BMI aur calorie estimate ke liye basic details.',
    why: 'Calorie estimate aur safe goal check karne ke liye — ye medical diagnosis nahi hai.',
    validate: (answers) => {
      if (!answers.age || answers.age < 13 || answers.age > 100) {
        return 'Enter an age between 13 and 100.';
      }
      if (!answers.sexAtBirth) return 'Select sex at birth.';
      if (!answers.heightCm || answers.heightCm < 100 || answers.heightCm > 230) {
        return 'Enter a valid height in cm.';
      }
      return safeGoalError('weight-loss', answers);
    },
    snapshot: (answers): SnapshotRow[] => {
      const bmi = calculateBmi(answers.currentWeightKg, answers.heightCm);
      const range = healthyWeightRange(answers.heightCm);
      const rows: SnapshotRow[] = [
        {
          label: 'BMI',
          value:
            bmi !== null && range
              ? `BMI ${bmi.toFixed(1)} · Healthy range ${range.minKg.toFixed(0)}–${range.maxKg.toFixed(0)} kg`
              : 'Add weight and height',
          tone: bmi !== null && (bmi < 18.5 || bmi >= 30) ? 'warning' : 'default'
        }
      ];
      if (answers.age && answers.age < 18) {
        rows.push({
          label: 'Under 18',
          value: 'Adult plan nahi — parent/paediatrician guidance chahiye.',
          tone: 'warning'
        });
      }
      return rows;
    },
    render: ({ answers, set }) => (
      <>
        <div className="grid gap-4 sm:grid-cols-2">
          <WizardField id="wl-age" label="Age">
            <WizardNumberInput
              id="wl-age"
              value={answers.age}
              onChange={(value) => set({ age: value })}
              placeholder="e.g. 34"
              min={13}
              max={100}
              step={1}
            />
          </WizardField>
          <WizardField id="wl-height" label="Height (cm)">
            <WizardNumberInput
              id="wl-height"
              value={answers.heightCm}
              onChange={(value) => set({ heightCm: value })}
              placeholder="e.g. 162"
              min={100}
              max={230}
              step={0.1}
            />
          </WizardField>
        </div>
        <WizardField label="Sex at birth">
          <ChoiceCards
            columns={2}
            options={SEX_OPTIONS}
            value={answers.sexAtBirth}
            onChange={(value) => set({ sexAtBirth: value })}
          />
        </WizardField>
        {answers.age && answers.age < 18 ? (
          <InlineNote tone="warning">
            18 se kam umar ke liye adult plan nahi — parent/paediatrician guidance chahiye.
          </InlineNote>
        ) : null}
      </>
    )
  },
  {
    key: 'activity',
    title: 'Activity & sleep',
    helper: 'Aapka din kaisa hota hai — movement, neend aur stress.',
    validate: (answers) => {
      if (!answers.activityLevel) return 'Select your activity level.';
      if (answers.sleepHours === undefined || answers.sleepHours < 0 || answers.sleepHours > 12) {
        return 'Enter sleep hours between 0 and 12.';
      }
      if (!answers.stress) return 'Select your stress level.';
      return null;
    },
    snapshot: (answers) => {
      const maintenance = calculateMaintenance(answers);
      const range = lossCalorieRange(answers);
      return [
        {
          label: 'Maintenance',
          value: maintenance ? `~${Math.round(maintenance).toLocaleString()} kcal` : 'Add basics first'
        },
        {
          label: 'Target',
          value: range
            ? `${range.min.toLocaleString()}–${range.max.toLocaleString()} kcal`
            : 'Add basics first'
        }
      ];
    },
    render: ({ answers, set }) => (
      <>
        <WizardField label="Activity level">
          <ChoiceCards
            columns={2}
            options={ACTIVITY_OPTIONS}
            value={answers.activityLevel}
            onChange={(value) => set({ activityLevel: value })}
          />
        </WizardField>
        <div className="grid gap-4 sm:grid-cols-2">
          <WizardField id="wl-sleep" label="Sleep (hours per night)" hint="0–12 hours">
            <WizardNumberInput
              id="wl-sleep"
              value={answers.sleepHours}
              onChange={(value) => set({ sleepHours: value })}
              min={0}
              max={12}
              step={0.5}
            />
          </WizardField>
          <WizardField label="Stress level" hint="1 = low, 5 = high">
            <ScaleButtons
              value={answers.stress}
              onChange={(value) => set({ stress: value })}
              lowLabel="Low"
              highLabel="High"
            />
          </WizardField>
        </div>
      </>
    )
  },
  {
    key: 'eating',
    title: 'Eating pattern',
    helper: 'Aapke din ke khaane-peene ka pattern — bina judgement ke.',
    why: 'Calorie sources samajhne ke liye — hum sirf pattern dekhte hain, galti nahi.',
    validate: (answers) => {
      if (!answers.mealsPerDay) return 'Select meals per day.';
      if (!answers.snacksPerDay) return 'Select snacks per day.';
      if (!answers.sugaryDrinks) return 'Select sugary drinks.';
      if (!answers.eatingOut) return 'Select how often you eat out.';
      return null;
    },
    snapshot: (answers) => [
      { label: 'Top calorie opportunities', value: dietSnapshotMeals(answers) },
      {
        label: 'Meals & snacks',
        value: `${answers.mealsPerDay ?? '—'} meals · ${answers.snacksPerDay ?? '—'} snacks / day`
      }
    ],
    render: ({ answers, set }) => (
      <>
        <WizardField label="Meals per day">
          <ChipSelect
            options={MEAL_COUNT_OPTIONS}
            selected={answers.mealsPerDay ? [String(answers.mealsPerDay)] : []}
            onToggle={(value) => set({ mealsPerDay: Number(value) })}
            label="Meals per day"
          />
        </WizardField>
        <WizardField label="Snacks per day">
          <ChipSelect
            options={SNACK_OPTIONS}
            selected={answers.snacksPerDay ? [answers.snacksPerDay] : []}
            onToggle={(value) => set({ snacksPerDay: value })}
            label="Snacks per day"
          />
        </WizardField>
        <WizardField label="Sugary drinks per day">
          <ChipSelect
            options={SUGARY_OPTIONS}
            selected={answers.sugaryDrinks ? [answers.sugaryDrinks] : []}
            onToggle={(value) => set({ sugaryDrinks: value as JourneyAnswers['sugaryDrinks'] })}
            label="Sugary drinks"
          />
        </WizardField>
        <WizardField label="Eating out / ordering in">
          <ChipSelect
            options={EATING_OUT_OPTIONS}
            selected={answers.eatingOut ? [answers.eatingOut] : []}
            onToggle={(value) => set({ eatingOut: value as JourneyAnswers['eatingOut'] })}
            label="Eating out"
          />
        </WizardField>
      </>
    )
  },
  {
    key: 'health',
    title: 'Health',
    helper: 'Conditions, medications aur pregnancy — sirf safety aur personalization ke liye.',
    why: 'Ye sirf plan ko safe banane ke liye hai; doctor ki salah replace nahi karta.',
    snapshot: (answers) => triagePreviewRows('weight-loss', answers),
    render: ({ answers, set }) => (
      <>
        <WizardField label="Medical conditions" hint="Select all that apply">
          <ChipSelect
            options={CONDITION_OPTIONS}
            selected={answers.conditions ?? ['none']}
            onToggle={(value) => set({ conditions: toggleMulti(answers.conditions, value) })}
            label="Medical conditions"
          />
        </WizardField>
        <WizardField id="wl-meds" label="Medications / supplements" hint="Optional — prescribed, OTC ya herbal">
          <WizardTextInput
            id="wl-meds"
            value={answers.medications}
            onChange={(value) => set({ medications: value })}
            placeholder="e.g. Metformin, vitamin D"
            maxLength={300}
          />
        </WizardField>
        <WizardField label="Pregnancy / breastfeeding">
          <YesNoToggle
            value={answers.pregnancy}
            onChange={(value) => set({ pregnancy: value })}
          />
        </WizardField>
      </>
    )
  },
  {
    key: 'preferences',
    title: 'Preferences',
    helper: 'Aapko kya khana pasand hai aur kya avoid karna hai.',
    snapshot: (answers) => [
      { label: 'Sample breakfast', value: dietSnapshotBreakfast(answers) }
    ],
    render: ({ answers, set }) => (
      <>
        <WizardField label="Diet type">
          <ChoiceCards
            columns={2}
            options={DIET_OPTIONS}
            value={answers.dietType}
            onChange={(value) => set({ dietType: value })}
          />
        </WizardField>
        <WizardField label="Allergies" hint="Select all that apply">
          <ChipSelect
            options={ALLERGY_OPTIONS.map((item) => ({ value: item, label: item }))}
            selected={answers.allergies ?? []}
            onToggle={(value) => set({ allergies: togglePlain(answers.allergies, value) })}
            label="Allergies"
          />
        </WizardField>
        <div className="grid gap-4 sm:grid-cols-2">
          <WizardField label="Budget">
            <ChoiceCards
              columns={3}
              options={BUDGET_OPTIONS}
              value={answers.budget}
              onChange={(value) => set({ budget: value })}
            />
          </WizardField>
          <WizardField label="Cooking time">
            <ChipSelect
              options={COOKING_OPTIONS}
              selected={answers.cookingTime ? [answers.cookingTime] : []}
              onToggle={(value) =>
                set({ cookingTime: value as JourneyAnswers['cookingTime'] })
              }
              label="Cooking time"
            />
          </WizardField>
        </div>
      </>
    )
  },
  {
    key: 'safety',
    title: 'Safety check',
    helper: 'Aakhri 3 sawal — inke jawab se hum safety status decide karte hain.',
    why: 'Kuch symptoms me plan ki jagah doctor se milna zaroori hota hai.',
    snapshot: (answers) => triagePreviewRows('weight-loss', answers),
    render: ({ answers, set }) => (
      <>
        <WizardField label="Koi red-flag symptom hai?">
          <ChipSelect
            tone="danger"
            options={RED_FLAG_OPTIONS}
            selected={answers.redFlags ?? []}
            onToggle={(value) => set({ redFlags: togglePlain(answers.redFlags, value) })}
            label="Red flag symptoms"
          />
        </WizardField>
        <WizardField label="Eating disorder history?">
          <YesNoToggle
            value={answers.eatingDisorder}
            onChange={(value) => set({ eatingDisorder: value })}
          />
        </WizardField>
        <WizardField label="Bina wajah / unintentional weight loss?">
          <YesNoToggle
            value={answers.unintentionalLoss}
            onChange={(value) => set({ unintentionalLoss: value })}
          />
        </WizardField>
        <InlineNote>
          Agar koi red flag yes hai to plan hide ho jayega aur hum urgent care ki salah denge.
        </InlineNote>
      </>
    )
  }
];
