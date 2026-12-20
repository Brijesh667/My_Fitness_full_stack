export type JourneyType = 'weight-loss' | 'weight-gain' | 'gym' | 'home';

export type GuidedJourneyType = 'weight-loss' | 'weight-gain' | 'home';

export type TriageLevel = 'green' | 'yellow' | 'red';

export type JourneyStatus = 'in_progress' | 'review_needed' | 'completed';

export type SnapshotTone = 'default' | 'success' | 'warning' | 'danger';

export interface SnapshotRow {
  label: string;
  value: string;
  tone?: SnapshotTone;
}

export interface TriageResult {
  level: TriageLevel;
  /** Why the plan is blocked/escalated (yellow/red). */
  reasons: string[];
  /** Non-blocking advisory notes (gym/home safety or condition-aware notes). */
  notes: string[];
}

export type Timeframe = '1m' | '3m' | '6m';

export interface JourneyAnswers {
  // Shared goal + basics
  currentWeightKg?: number;
  goalWeightKg?: number;
  timeframe?: Timeframe;
  age?: number;
  sexAtBirth?: 'female' | 'male' | 'intersex' | 'prefer_not_to_say';
  heightCm?: number;

  // Weight loss / gain shared
  activityLevel?: 'sedentary' | 'light' | 'moderate' | 'very_active';
  sleepHours?: number;
  stress?: number;
  mealsPerDay?: number;
  snacksPerDay?: string;
  sugaryDrinks?: '0' | '1-2' | '3+';
  eatingOut?: '0-1' | '2-4' | '5+';
  conditions?: string[];
  medications?: string;
  pregnancy?: 'yes' | 'no';
  dietType?: 'veg' | 'non_veg' | 'eggetarian' | 'vegan';
  allergies?: string[];
  budget?: 'low' | 'medium' | 'high';
  cookingTime?: 'under_15' | '15_30' | 'over_30';
  redFlags?: string[];
  eatingDisorder?: 'yes' | 'no';
  unintentionalLoss?: 'yes' | 'no';

  // Weight loss specifics (uses shared fields above)

  // Weight gain specifics
  reasonForGain?: 'health' | 'muscle' | 'medical' | 'sport';
  appetite?: 'low' | 'normal' | 'high';
  giSymptoms?: string[];
  dental?: 'yes' | 'no';
  fluidsBeforeMeals?: 'yes' | 'no';
  foodAccess?: 'enough' | 'sometimes_short' | 'insecure';
  strengthTraining?: 'yes' | 'no';

  // Gym specifics
  gymGoal?: 'strength' | 'muscle_gain' | 'fat_loss' | 'endurance' | 'general';
  experience?: 'beginner' | 'intermediate' | 'advanced';
  daysPerWeek?: number;
  sessionMinutes?: number;
  split?: 'full_body' | 'ppl' | 'upper_lower' | 'bro';
  equipment?: string[];
  injuries?: string[];

  // Home specifics
  homeGoal?: 'maintain' | 'lose_weight' | 'gain_strength' | 'mobility';
  homeEquipment?: string[];
  homeDaysPerWeek?: number;
  homeMinutes?: number;
  homeLevel?: 'beginner' | 'intermediate' | 'advanced';
}

export interface JourneyProfile {
  conditions: string[];
  medications: string;
  pregnancy: '' | 'yes' | 'no';
  availableFoods: string[];
  budget: '' | 'low' | 'medium' | 'high';
  cookingTime: '' | 'under_15' | '15_30' | 'over_30';
  waistCm?: number;
  waistHistory: { date: string; cm: number }[];
}

export interface JourneyTargets {
  caloriesMin: number;
  caloriesMax: number;
  proteinMinG: number;
  proteinMaxG: number;
  waterGlasses?: number;
}

export interface SampleMeal {
  label: string;
  items: string[];
  kcal: number;
}

export interface MilestonePoint {
  label: string;
  week: number;
  weightKg: number;
}

export interface PlanWeek {
  title: string;
  focus: string;
}

export interface JourneyPlan {
  type: JourneyType;
  title: string;
  durationLabel: string;
  overallGoal?: string;
  safeRate?: string;
  milestoneLabel?: string;
  targets?: JourneyTargets;
  activity?: string;
  highlights: string[];
  sampleDay?: SampleMeal[];
  weekPreview?: { day: string; focus: string }[];
  milestones?: MilestonePoint[];
  streetFoodNote: string;
  disclaimer: string;
  splitLabel?: string;
  daysPerWeek?: number;
  sessionMinutes?: number;
  equipment?: string[];
  weeks?: PlanWeek[];
  intensityNote?: string;
}

export interface JourneyRecord {
  type: JourneyType;
  status: JourneyStatus;
  week: number;
  startedAt: string;
  answers: JourneyAnswers;
  triage: TriageResult;
  plan: JourneyPlan;
  completedWeeks: number[];
}

export interface JourneyState {
  activeGuided: GuidedJourneyType | null;
  gymActive: boolean;
  records: Partial<Record<JourneyType, JourneyRecord>>;
}

export interface OnboardingDraft {
  step: number;
  answers: JourneyAnswers;
}

export type LogSectionKey =
  | 'breakfast'
  | 'lunch'
  | 'evening_snack'
  | 'dinner'
  | 'street_food'
  | 'drinks';

export interface JourneyLogItem {
  id: string;
  name: string;
  portion: string;
  calories: number;
  proteinG: number;
  tags: string[];
  hungerBefore?: number;
  fullnessAfter?: number;
  notes?: string;
}

export type JourneyDayLog = Record<LogSectionKey, JourneyLogItem[]>;

export type SuggestionKind = 'add' | 'swap' | 'habit';

export interface CheckinSuggestion {
  id: string;
  kind: SuggestionKind;
  title: string;
  why: string;
}

export interface CheckinSummary {
  win: string;
  pattern: string;
  caloriesNote: string;
  proteinNote: string;
  streetFoodNote: string;
}

export interface JourneyCheckin {
  date: string;
  dayRating: number;
  weightKg?: number;
  hunger: number;
  energy: number;
  sleepHours: number;
  healthIssue: boolean;
  healthNote?: string;
  redFlag: boolean;
  streetFood: boolean;
  summary?: CheckinSummary;
  suggestions: CheckinSuggestion[];
  acceptedIds: string[];
  skippedIds: string[];
}

export interface WeeklyReview {
  week: number;
  rangeLabel: string;
  weightAvgKg: number | null;
  weightChangeKg: number | null;
  weightSparkline: { date: string; kg: number }[];
  waistCm: number | null;
  waistChangeCm: number | null;
  adherence: { daysLogged: number; days: number; pct: number };
  hungerAvg: number | null;
  energyAvg: number | null;
  patterns: string[];
  win: string;
  barrier: string;
  nextFocus: string;
  nextActions: string[];
  adjustmentNote: string;
  hasData: boolean;
}

export type ProgressRange = 'week' | '3w' | 'all';

export interface JourneyProgressData {
  rangeLabel: string;
  weightTrend: { date: string; kg: number }[];
  waistTrend: { date: string; cm: number }[];
  adherencePct: number;
  loggedDays: number;
  totalDays: number;
  streak: number;
  milestones: { label: string; pct: number; done: boolean }[];
  weeklySummaries: { week: number; label: string; weightAvgKg: number | null; note: string }[];
  streetFoodByWeek: { week: number; count: number; note: string }[];
  isEmpty: boolean;
}

export interface MockFood {
  id: string;
  name: string;
  portion: string;
  calories: number;
  proteinG: number;
  tags: string[];
  section?: LogSectionKey;
}

export interface JourneyMetrics {
  todayLogSections: number;
  todayLogged: boolean;
  weekStreetFoodCount: number;
  streak: number;
  todayCheckinDone: boolean;
  latestCheckin: JourneyCheckin | null;
  weekLogs: { date: string; items: number }[];
}
