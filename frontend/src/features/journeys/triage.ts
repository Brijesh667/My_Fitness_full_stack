import type {
  JourneyAnswers,
  JourneyProfile,
  JourneyType,
  Timeframe,
  TriageResult
} from './types';

export const TIMEFRAME_WEEKS: Record<Timeframe, number> = {
  '1m': 4,
  '3m': 13,
  '6m': 26
};

export const TIMEFRAME_LABELS: Record<Timeframe, string> = {
  '1m': '1 month',
  '3m': '3 months',
  '6m': '6 months'
};

export const CONDITION_OPTIONS = [
  { value: 'diabetes', label: 'Diabetes' },
  { value: 'hypertension', label: 'Hypertension' },
  { value: 'thyroid', label: 'Thyroid' },
  { value: 'pcos', label: 'PCOS' },
  { value: 'heart', label: 'Heart condition' },
  { value: 'kidney', label: 'Kidney (CKD)' },
  { value: 'liver', label: 'Liver' },
  { value: 'gi', label: 'GI / gut condition' },
  { value: 'eating_disorder', label: 'Eating disorder history' },
  { value: 'none', label: 'None' }
];

export const RED_FLAG_OPTIONS = [
  { value: 'blood_stool', label: 'Blood in stool / black stools' },
  { value: 'dysphagia', label: 'Difficulty swallowing' },
  { value: 'persistent_vomiting', label: 'Persistent vomiting' },
  { value: 'severe_pain', label: 'Severe abdominal pain' },
  { value: 'fever_night_sweats', label: 'Fever / night sweats' }
];

export const GI_SYMPTOM_OPTIONS = [
  { value: 'diarrhoea', label: 'Diarrhoea' },
  { value: 'greasy_stools', label: 'Greasy stools' },
  { value: 'bloating', label: 'Bloating' },
  { value: 'pain', label: 'Abdominal pain' },
  { value: 'vomiting', label: 'Vomiting' },
  { value: 'blood', label: 'Blood in stool' }
];

export const INJURY_OPTIONS = [
  { value: 'shoulder', label: 'Shoulder' },
  { value: 'knee', label: 'Knee' },
  { value: 'lower_back', label: 'Lower back' },
  { value: 'wrist', label: 'Wrist' },
  { value: 'neck', label: 'Neck' },
  { value: 'none', label: 'None' }
];

export const ALLERGY_OPTIONS = [
  'peanuts',
  'dairy',
  'gluten',
  'soy',
  'eggs',
  'tree nuts',
  'shellfish',
  'fish',
  'sesame'
];

export const CONDITION_LABELS: Record<string, string> = Object.fromEntries(
  CONDITION_OPTIONS.map((option) => [option.value, option.label])
);

export const INJURY_LABELS: Record<string, string> = Object.fromEntries(
  INJURY_OPTIONS.map((option) => [option.value, option.label])
);

export const MSG_PREGNANCY_LOSS =
  'Pregnancy mein weight loss plan safe nahi hai. Maternity team se guidance lein.';
export const MSG_EATING_DISORDER =
  'Aapki sehat ke liye specialised support zaroori hai. Hum plan nahi bana rahe — professional help best hai.';
export const MSG_UNINTENTIONAL_GAIN =
  "Bina wajah weight ghatna serious ho sakta hai. Doctor se milein; hum 'zyada khao' suggest nahi karenge.";
export const MSG_MINOR =
  '18 se kam umar ke liye adult plan nahi — parent/paediatrician guidance chahiye.';

const ACTIVITY_FACTORS: Record<NonNullable<JourneyAnswers['activityLevel']>, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  very_active: 1.725
};

export function calculateBmi(weightKg?: number, heightCm?: number): number | null {
  if (!weightKg || !heightCm) return null;
  const meters = heightCm / 100;
  if (meters <= 0) return null;
  return weightKg / (meters * meters);
}

export function healthyWeightRange(heightCm?: number): { minKg: number; maxKg: number } | null {
  if (!heightCm) return null;
  const meters = heightCm / 100;
  return { minKg: 18.5 * meters * meters, maxKg: 24.9 * meters * meters };
}

export function calculateMaintenance(answers: JourneyAnswers): number | null {
  const { currentWeightKg, heightCm, age, sexAtBirth } = answers;
  if (!currentWeightKg || !heightCm || !age) return null;
  const sexOffset =
    sexAtBirth === 'male' ? 5 : sexAtBirth === 'female' ? -161 : (-161 + 5) / 2;
  const bmr = 10 * currentWeightKg + 6.25 * heightCm - 5 * age + sexOffset;
  const factor = ACTIVITY_FACTORS[answers.activityLevel ?? 'light'];
  return bmr * factor;
}

function roundTo50(value: number) {
  return Math.round(value / 50) * 50;
}

export function lossCalorieRange(answers: JourneyAnswers): { min: number; max: number } | null {
  const maintenance = calculateMaintenance(answers);
  if (!maintenance) return null;
  const min = Math.max(1200, roundTo50(maintenance - 750));
  const max = Math.max(min, roundTo50(maintenance - 500));
  return { min, max };
}

export function gainCalorieRange(answers: JourneyAnswers): { min: number; max: number } | null {
  const maintenance = calculateMaintenance(answers);
  if (!maintenance) return null;
  const muscleFocused = answers.reasonForGain === 'muscle' || answers.reasonForGain === 'sport';
  const lowSurplus = muscleFocused ? maintenance * 0.1 : 300;
  const highSurplus = muscleFocused ? maintenance * 0.2 : 500;
  const min = roundTo50(maintenance + lowSurplus);
  const max = Math.max(min, roundTo50(maintenance + highSurplus));
  return { min, max };
}

export function proteinRangeG(
  weightKg: number | undefined,
  mode: 'loss' | 'gain_general' | 'gain_muscle'
): { min: number; max: number } | null {
  if (!weightKg) return null;
  const [minFactor, maxFactor] = mode === 'gain_muscle' ? [1.6, 2.2] : [1.2, 1.6];
  return { min: Math.round(weightKg * minFactor), max: Math.round(weightKg * maxFactor) };
}

export function safeGoalError(
  type: 'weight-loss' | 'weight-gain',
  answers: JourneyAnswers
): string | null {
  const { currentWeightKg, goalWeightKg, timeframe, heightCm } = answers;
  if (!currentWeightKg || !goalWeightKg || !timeframe) {
    return 'Enter current weight, goal weight and timeframe.';
  }
  const weeks = TIMEFRAME_WEEKS[timeframe];
  const label = TIMEFRAME_LABELS[timeframe];
  // Height is collected on the Basics step — BMI-based goal checks run once it is available.
  const range = healthyWeightRange(heightCm);

  if (type === 'weight-loss') {
    if (goalWeightKg >= currentWeightKg) {
      return 'Goal weight current weight se kam hona chahiye.';
    }
    if (range && goalWeightKg < range.minKg) {
      return `Goal weight BMI 18.5 se neeche hai (healthy range ${range.minKg.toFixed(0)}–${range.maxKg.toFixed(0)} kg). Yeh safe nahi hai.`;
    }
    const diff = currentWeightKg - goalWeightKg;
    const rate = diff / weeks;
    if (rate > 1) {
      const sixMonthLoss = Math.min(diff, Math.max(2, Math.round(currentWeightKg * 0.1)));
      const fivePercent = Math.max(2, Math.round(currentWeightKg * 0.05));
      return `${diff} kg in ${label} is not safe (${rate.toFixed(1)} kg/week). Safe rate 0.5–1 kg/week hai — 6-month plan (${fivePercent}–${sixMonthLoss} kg) better hai.`;
    }
    return null;
  }

  if (goalWeightKg <= currentWeightKg) {
    return 'Goal weight current weight se zyada hona chahiye.';
  }
  if (range && goalWeightKg > range.maxKg) {
    return `Goal weight BMI 24.9 se upar hai (healthy range ${range.minKg.toFixed(0)}–${range.maxKg.toFixed(0)} kg). ${range.maxKg.toFixed(0)} kg tak ka goal better hai.`;
  }
  const diff = goalWeightKg - currentWeightKg;
  const rate = diff / weeks;
  if (rate > 0.5) {
    const safeWeeks = Math.ceil(diff / 0.5);
    return `${diff} kg in ${label} is not safe (${rate.toFixed(1)} kg/week). Safe gain 0.25–0.5 kg/week hai — ${safeWeeks} weeks ka plan better hai (1–2 kg/month realistic hai).`;
  }
  return null;
}

export function mergeProfileIntoTriage(
  answers: JourneyAnswers,
  profile?: JourneyProfile
): JourneyAnswers {
  if (!profile) return answers;
  const mergedConditions = Array.from(
    new Set([
      ...(answers.conditions ?? []).filter((value) => value !== 'none'),
      ...profile.conditions.filter((value) => value !== 'none')
    ])
  );
  return {
    ...answers,
    conditions: mergedConditions.length ? mergedConditions : answers.conditions,
    pregnancy: profile.pregnancy || answers.pregnancy,
    medications: profile.medications || answers.medications
  };
}

function redFlagLabels(answers: JourneyAnswers) {
  const values = answers.redFlags ?? [];
  return RED_FLAG_OPTIONS.filter((option) => values.includes(option.value)).map(
    (option) => option.label
  );
}

function conditionLabels(answers: JourneyAnswers) {
  return (answers.conditions ?? [])
    .filter((value) => value !== 'none')
    .map((value) => CONDITION_LABELS[value] ?? value);
}

function triageLoss(answers: JourneyAnswers): TriageResult {
  const reasons: string[] = [];
  const redReasons: string[] = [];
  const notes: string[] = [];

  const flags = redFlagLabels(answers);
  if (flags.length) {
    redReasons.push(`Red flag symptom: ${flags.join(', ')}. Please seek medical care.`);
  }
  if (answers.unintentionalLoss === 'yes') {
    redReasons.push(MSG_UNINTENTIONAL_GAIN);
  }

  if (answers.eatingDisorder === 'yes') reasons.push(MSG_EATING_DISORDER);
  if (answers.pregnancy === 'yes') reasons.push(MSG_PREGNANCY_LOSS);
  if (answers.age && answers.age < 18) reasons.push(MSG_MINOR);

  const bmi = calculateBmi(answers.currentWeightKg, answers.heightCm);
  if (bmi !== null) {
    if (bmi < 18.5) reasons.push('BMI 18.5 se kam hai — weight loss plan safe nahi.');
    else if (bmi >= 30) {
      reasons.push('BMI 30+ (obesity range) — calorie deficit se pehle clinician/dietitian review zaroori hai.');
    }
  }

  const clinicalConditions = conditionLabels(answers).filter((label) =>
    ['Diabetes', 'Heart condition', 'Kidney (CKD)', 'Liver', 'GI / gut condition', 'Eating disorder history'].includes(label)
  );
  if (clinicalConditions.length) {
    reasons.push(
      `${clinicalConditions.join(', ')} ke saath plan clinician/dietitian review ke baad.`
    );
  }
  if (answers.age && answers.age >= 65) {
    notes.push('65+ umar me BMI caution zaroori hai — clinician se confirm karein.');
  }

  if (redReasons.length) {
    return { level: 'red', reasons: redReasons, notes };
  }
  if (reasons.length) {
    return { level: 'yellow', reasons, notes };
  }
  return { level: 'green', reasons: [], notes };
}

function triageGain(answers: JourneyAnswers): TriageResult {
  const reasons: string[] = [];
  const redReasons: string[] = [];
  const notes: string[] = [];
  const gi = answers.giSymptoms ?? [];

  const flags = redFlagLabels(answers);
  if (flags.length) {
    redReasons.push(`Red flag symptom: ${flags.join(', ')}. Please seek medical care.`);
  }
  if (answers.unintentionalLoss === 'yes') {
    redReasons.push(MSG_UNINTENTIONAL_GAIN);
  }
  if (gi.includes('blood') || gi.includes('vomiting')) {
    redReasons.push('GI bleeding / persistent vomiting — urgent medical review chahiye.');
  }

  if (answers.eatingDisorder === 'yes') reasons.push(MSG_EATING_DISORDER);
  if (answers.pregnancy === 'yes') {
    reasons.push('Pregnancy/breastfeeding me surplus plan maternity team ke saath hi. Obstetric guidance lein.');
  }
  if (answers.age && answers.age < 18) reasons.push(MSG_MINOR);

  const bmi = calculateBmi(answers.currentWeightKg, answers.heightCm);
  if (bmi !== null) {
    if (bmi < 18.5) {
      reasons.push('BMI 18.5 se kam (underweight) — clinician/dietitian review ke baad surplus plan.');
    } else if (bmi >= 25) {
      reasons.push('Aapka BMI already 25+ hai — gain plan aapke liye zaroori nahi; clinician se confirm karein.');
    }
  }

  const giOther = gi.filter((value) => !['blood', 'vomiting'].includes(value));
  if (giOther.length) {
    reasons.push('GI symptoms (digestion) pehle doctor se assess karwayein.');
  }
  if (answers.foodAccess === 'insecure') {
    reasons.push('Food access limited hai — pehle community/dietitian support lein.');
  }
  const clinicalConditions = conditionLabels(answers).filter((label) =>
    ['Diabetes', 'Thyroid', 'Kidney (CKD)', 'Liver', 'GI / gut condition', 'Eating disorder history'].includes(label)
  );
  if (clinicalConditions.length) {
    reasons.push(`${clinicalConditions.join(', ')} ke saath gain plan clinician/dietitian review ke baad.`);
  }
  if (answers.age && answers.age >= 65) {
    notes.push('65+ umar me protein aur strength plan clinician se confirm karein.');
  }

  if (redReasons.length) {
    return { level: 'red', reasons: redReasons, notes };
  }
  if (reasons.length) {
    return { level: 'yellow', reasons, notes };
  }
  return { level: 'green', reasons: [], notes };
}

function triageGym(answers: JourneyAnswers): TriageResult {
  const notes: string[] = [];
  const injuries = (answers.injuries ?? []).filter((value) => value !== 'none');
  const conditions = (answers.conditions ?? []).filter((value) => value !== 'none');

  if (injuries.length) {
    notes.push('Injury noted — clinician/trainer se confirm karein before starting.');
  }
  if (conditions.length) {
    notes.push('Medical condition noted — clinician/trainer se confirm karein.');
  }
  if (answers.age && answers.age < 18) {
    notes.push('Parent/guardian + coach supervision.');
  }
  if (answers.age && answers.age >= 65) {
    notes.push('65+ ke liye low-impact options rakhein; clinician se confirm karein.');
  }
  return { level: 'green', reasons: [], notes };
}

function triageHome(answers: JourneyAnswers): TriageResult {
  const notes: string[] = [];
  const injuries = (answers.injuries ?? []).filter((value) => value !== 'none');
  const conditions = (answers.conditions ?? []).filter((value) => value !== 'none');

  if (answers.pregnancy === 'yes' || conditions.length) {
    notes.push('Clinician note: plan low-intensity rakhein aur clinician se confirm karein.');
  }
  if (injuries.length) {
    notes.push('Injury noted — low-impact options chunein aur clinician/trainer se confirm karein.');
  }
  if (answers.age && answers.age < 18) {
    notes.push('Parent/guardian supervision.');
  }
  return { level: 'green', reasons: [], notes };
}

export function triageFor(
  type: JourneyType,
  answers: JourneyAnswers,
  profile?: JourneyProfile
): TriageResult {
  const merged = mergeProfileIntoTriage(answers, profile);
  switch (type) {
    case 'weight-loss':
      return triageLoss(merged);
    case 'weight-gain':
      return triageGain(merged);
    case 'gym':
      return triageGym(merged);
    case 'home':
      return triageHome(merged);
  }
}

export function lossFirstGoalText(currentKg?: number): string {
  if (!currentKg) return '4–8 kg in 6 months';
  const low = Math.max(2, Math.round(currentKg * 0.05));
  const high = Math.max(low + 1, Math.round(currentKg * 0.1));
  return `${low}–${high} kg in 6 months`;
}

export function threeWeekLossMilestone(currentKg?: number, goalKg?: number): string {
  if (!currentKg) return '1.5–3 kg loss';
  const maxLoss = goalKg ? Math.max(0, currentKg - goalKg) : 3;
  const lowLoss = Math.min(maxLoss, 1.5);
  const highLoss = Math.min(maxLoss, 3);
  if (highLoss <= 0) return 'Maintain';
  return `${(currentKg - highLoss).toFixed(1)}–${(currentKg - lowLoss).toFixed(1)} kg (${lowLoss}–${highLoss} kg loss)`;
}

export function threeWeekGainMilestone(currentKg?: number, goalKg?: number): string {
  if (!currentKg) return '0.75–1.5 kg gain';
  const maxGain = goalKg ? Math.max(0, goalKg - currentKg) : 1.5;
  const lowGain = Math.min(maxGain, 0.75);
  const highGain = Math.min(maxGain, 1.5);
  if (highGain <= 0) return 'Maintain';
  return `${(currentKg + lowGain).toFixed(1)}–${(currentKg + highGain).toFixed(1)} kg (+${lowGain}–${highGain} kg)`;
}

export function bmiText(answers: JourneyAnswers): string {
  const bmi = calculateBmi(answers.currentWeightKg, answers.heightCm);
  const range = healthyWeightRange(answers.heightCm);
  if (bmi === null || !range) return 'Add weight and height to see BMI';
  return `BMI ${bmi.toFixed(1)} · Healthy range ${range.minKg.toFixed(0)}–${range.maxKg.toFixed(0)} kg`;
}
