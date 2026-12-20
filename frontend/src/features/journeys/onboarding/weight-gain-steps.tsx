import {
  ALLERGY_OPTIONS,
  CONDITION_OPTIONS,
  GI_SYMPTOM_OPTIONS,
  RED_FLAG_OPTIONS,
  calculateBmi,
  healthyWeightRange,
  safeGoalError,
  threeWeekGainMilestone,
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
import { dietSnapshotSnack, toggleMulti, togglePlain, triagePreviewRows } from './step-types';

const TIMEFRAME_OPTIONS: { value: Timeframe; label: string }[] = [
  { value: '1m', label: '1 month' },
  { value: '3m', label: '3 months' },
  { value: '6m', label: '6 months' }
];
const REASON_OPTIONS: {
  value: NonNullable<JourneyAnswers['reasonForGain']>;
  label: string;
  description: string;
}[] = [
  { value: 'health', label: 'General health', description: 'Healthy weight gain' },
  { value: 'muscle', label: 'Muscle', description: 'Muscle-focused gain' },
  { value: 'medical', label: 'Medical recovery', description: 'After illness or surgery' },
  { value: 'sport', label: 'Sport / training', description: 'Sport performance' }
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
const APPETITE_OPTIONS: {
  value: NonNullable<JourneyAnswers['appetite']>;
  label: string;
}[] = [
  { value: 'low', label: 'Low' },
  { value: 'normal', label: 'Normal' },
  { value: 'high', label: 'High' }
];
const FOOD_ACCESS_OPTIONS: {
  value: NonNullable<JourneyAnswers['foodAccess']>;
  label: string;
  description: string;
}[] = [
  { value: 'enough', label: 'Enough food', description: 'Regular meals and snacks' },
  { value: 'sometimes_short', label: 'Sometimes short', description: 'Some days are tight' },
  { value: 'insecure', label: 'Limited access', description: 'Often not enough food' }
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
const MEAL_COUNT_OPTIONS = ['1', '2', '3', '4', '5', '6'].map((value) => ({ value, label: value }));
const SNACK_OPTIONS = ['0', '1', '2', '3+'].map((value) => ({ value, label: value }));

export const WEIGHT_GAIN_STEPS: JourneyStepDef[] = [
  {
    key: 'goal',
    title: 'Your goal',
    helper: 'Kitna weight gain karna hai, kyun, aur kitne time me? Hum pehle goal safety check karte hain.',
    why: 'Safe gain 0.25–0.5 kg/week hai — hum realistic milestone batayenge.',
    validate: (answers) => safeGoalError('weight-gain', answers),
    snapshot: (answers) => [
      { label: 'Safe gain', value: '0.25–0.5 kg/week (1–2 kg/month)' },
      {
        label: '3-week milestone',
        value: threeWeekGainMilestone(answers.currentWeightKg, answers.goalWeightKg)
      },
      {
        label: 'Timeframe',
        value: answers.timeframe ? TIMEFRAME_LABELS[answers.timeframe] : '—'
      }
    ],
    render: ({ answers, set }) => (
      <>
        <div className="grid gap-4 sm:grid-cols-2">
          <WizardField id="wg-current" label="Current weight (kg)">
            <WizardNumberInput
              id="wg-current"
              value={answers.currentWeightKg}
              onChange={(value) => set({ currentWeightKg: value })}
              placeholder="e.g. 55"
              min={20}
              max={300}
              step={0.1}
            />
          </WizardField>
          <WizardField id="wg-goal" label="Goal weight (kg)">
            <WizardNumberInput
              id="wg-goal"
              value={answers.goalWeightKg}
              onChange={(value) => set({ goalWeightKg: value })}
              placeholder="e.g. 60"
              min={20}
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
        <WizardField label="Reason for gain">
          <ChoiceCards
            columns={2}
            options={REASON_OPTIONS}
            value={answers.reasonForGain}
            onChange={(value) => set({ reasonForGain: value })}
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
      return safeGoalError('weight-gain', answers);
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
          tone: bmi !== null && bmi < 18.5 ? 'warning' : 'default'
        }
      ];
      if (answers.age && answers.age < 18) {
        rows.push({
          label: 'Under 18',
          value: 'Paediatrician guidance chahiye — adult calorie target nahi.',
          tone: 'warning'
        });
      }
      return rows;
    },
    render: ({ answers, set }) => (
      <>
        <div className="grid gap-4 sm:grid-cols-2">
          <WizardField id="wg-age" label="Age">
            <WizardNumberInput
              id="wg-age"
              value={answers.age}
              onChange={(value) => set({ age: value })}
              placeholder="e.g. 28"
              min={13}
              max={100}
              step={1}
            />
          </WizardField>
          <WizardField id="wg-height" label="Height (cm)">
            <WizardNumberInput
              id="wg-height"
              value={answers.heightCm}
              onChange={(value) => set({ heightCm: value })}
              placeholder="e.g. 175"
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
    key: 'cause',
    title: 'Cause check',
    helper: 'Weight gain se pehle ye samajhna zaroori hai ki weight kyun kam hai.',
    why: 'Unintentional weight loss ya GI symptoms ke liye doctor se milna zaroori hai.',
    snapshot: (answers) => triagePreviewRows('weight-gain', answers),
    render: ({ answers, set }) => (
      <>
        <WizardField label="Bina wajah / unintentional weight loss?">
          <YesNoToggle
            value={answers.unintentionalLoss}
            onChange={(value) => set({ unintentionalLoss: value })}
          />
        </WizardField>
        <WizardField label="Appetite">
          <ChoiceCards
            columns={3}
            options={APPETITE_OPTIONS}
            value={answers.appetite}
            onChange={(value) => set({ appetite: value })}
          />
        </WizardField>
        <WizardField label="GI symptoms" hint="Bloating, loose motions, blood, vomiting etc.">
          <ChipSelect
            tone="danger"
            options={GI_SYMPTOM_OPTIONS}
            selected={answers.giSymptoms ?? []}
            onToggle={(value) => set({ giSymptoms: togglePlain(answers.giSymptoms, value) })}
            label="GI symptoms"
          />
        </WizardField>
        <WizardField label="Dental / swallowing problem?">
          <YesNoToggle
            value={answers.dental}
            onChange={(value) => set({ dental: value })}
          />
        </WizardField>
        {answers.unintentionalLoss === 'yes' ? (
          <InlineNote tone="danger">
            Bina wajah weight ghatna serious ho sakta hai. Doctor se milein; hum &quot;zyada khao&quot;
            suggest nahi karenge.
          </InlineNote>
        ) : null}
      </>
    )
  },
  {
    key: 'eating',
    title: 'Eating pattern',
    helper: 'Aap din me kitna khate hain aur kya cheezein intake kam karti hain.',
    validate: (answers) => {
      if (!answers.mealsPerDay) return 'Select meals per day.';
      if (!answers.snacksPerDay) return 'Select snacks per day.';
      if (!answers.fluidsBeforeMeals) return 'Select fluids before meals.';
      if (!answers.foodAccess) return 'Select food access.';
      return null;
    },
    snapshot: (answers) => {
      const rows: SnapshotRow[] = [
        { label: 'Calorie gap', value: '+300–500 kcal/day needed (gentle surplus)' }
      ];
      if (answers.fluidsBeforeMeals === 'yes') {
        rows.push({
          label: 'Tip',
          value: 'Fluids meals ke beech lein — pehle pet bharne se bachne ke liye.',
          tone: 'warning'
        });
      }
      return rows;
    },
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
        <WizardField label="Fluids (water, tea, juice) before meals?">
          <YesNoToggle
            value={answers.fluidsBeforeMeals}
            onChange={(value) => set({ fluidsBeforeMeals: value })}
          />
        </WizardField>
        <WizardField label="Food access & budget">
          <ChoiceCards
            columns={1}
            options={FOOD_ACCESS_OPTIONS}
            value={answers.foodAccess}
            onChange={(value) => set({ foodAccess: value })}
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
    snapshot: (answers) => triagePreviewRows('weight-gain', answers),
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
        <WizardField id="wg-meds" label="Medications / supplements" hint="Optional — prescribed, OTC ya herbal">
          <WizardTextInput
            id="wg-meds"
            value={answers.medications}
            onChange={(value) => set({ medications: value })}
            placeholder="e.g. thyroid tablet, vitamin D"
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
    key: 'lifestyle',
    title: 'Lifestyle',
    helper: 'Movement, strength training, neend aur stress.',
    validate: (answers) => {
      if (!answers.activityLevel) return 'Select your activity level.';
      if (!answers.strengthTraining) return 'Select strength training.';
      if (answers.sleepHours === undefined || answers.sleepHours < 0 || answers.sleepHours > 12) {
        return 'Enter sleep hours between 0 and 12.';
      }
      if (!answers.stress) return 'Select your stress level.';
      return null;
    },
    snapshot: (answers) => {
      const muscleFocused = answers.reasonForGain === 'muscle' || answers.reasonForGain === 'sport';
      return [
        {
          label: 'Training',
          value:
            answers.strengthTraining === 'yes'
              ? 'Strength 2–3×/week · keep it up'
              : 'Strength 2–3×/week add karein'
        },
        {
          label: 'Protein',
          value: muscleFocused ? '1.6–2.2 g/kg/day (muscle-focused)' : '1.2–1.6 g/kg/day'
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
        <WizardField label="Strength training?">
          <YesNoToggle
            value={answers.strengthTraining}
            onChange={(value) => set({ strengthTraining: value })}
          />
        </WizardField>
        <div className="grid gap-4 sm:grid-cols-2">
          <WizardField id="wg-sleep" label="Sleep (hours per night)" hint="0–12 hours">
            <WizardNumberInput
              id="wg-sleep"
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
    key: 'preferences',
    title: 'Preferences',
    helper: 'Aapko kya khana pasand hai aur kya avoid karna hai.',
    snapshot: (answers) => [
      { label: 'Sample snack', value: dietSnapshotSnack(answers) }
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
    helper: 'Aakhri sawal — inke jawab se hum safety status decide karte hain.',
    why: 'Kuch symptoms me plan ki jagah doctor se milna zaroori hota hai.',
    snapshot: (answers) => triagePreviewRows('weight-gain', answers),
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
        <InlineNote>
          BMI 18.5 se kam, unintentional loss, ya GI symptoms par clinician review — plan lock ho
          jayega.
        </InlineNote>
      </>
    )
  }
];
