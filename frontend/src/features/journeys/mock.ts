import { addDaysKey, formatDateLong, formatDateShort, todayKey } from '@/lib/dates';
import { JOURNEY_META } from './config';
import {
  calculateBmi,
  gainCalorieRange,
  lossCalorieRange,
  mergeProfileIntoTriage,
  proteinRangeG,
  threeWeekGainMilestone,
  threeWeekLossMilestone,
  triageFor
} from './triage';
import type {
  CheckinSuggestion,
  CheckinSummary,
  JourneyAnswers,
  JourneyCheckin,
  JourneyDayLog,
  JourneyLogItem,
  JourneyMetrics,
  JourneyPlan,
  JourneyProfile,
  JourneyProgressData,
  JourneyRecord,
  JourneyState,
  JourneyStatus,
  JourneyTargets,
  JourneyType,
  LogSectionKey,
  MockFood,
  OnboardingDraft,
  PlanWeek,
  ProgressRange,
  SampleMeal,
  TriageResult,
  WeeklyReview
} from './types';

// ---------------------------------------------------------------------------
// localStorage store
// ---------------------------------------------------------------------------

const STATE_KEY = 'fitzone.journey.state.v1';
const ONBOARDING_PREFIX = 'fitzone.journey.onboarding.v1.';
const LOGS_PREFIX = 'fitzone.journey.logs.v1.';
const CHECKINS_PREFIX = 'fitzone.journey.checkins.v1.';
const PROFILE_KEY = 'fitzone.journey.profile.v1';

function readStorage<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeStorage(key: string, value: unknown) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota/private-mode errors — mock data is best-effort.
  }
}

function emptyState(): JourneyState {
  return { activeGuided: null, gymActive: false, records: {} };
}

export function getJourneyState(): JourneyState {
  const state = readStorage<JourneyState>(STATE_KEY, emptyState());
  return {
    activeGuided: state.activeGuided ?? null,
    gymActive: Boolean(state.gymActive),
    records: state.records ?? {}
  };
}

export function setJourneyState(state: JourneyState) {
  writeStorage(STATE_KEY, state);
}

export function getOnboardingDraft(type: JourneyType): OnboardingDraft | null {
  return readStorage<OnboardingDraft | null>(`${ONBOARDING_PREFIX}${type}`, null);
}

export function saveOnboardingDraft(type: JourneyType, draft: OnboardingDraft) {
  writeStorage(`${ONBOARDING_PREFIX}${type}`, draft);
}

export function clearOnboardingDraft(type: JourneyType) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(`${ONBOARDING_PREFIX}${type}`);
  } catch {
    // ignore
  }
}

export function defaultJourneyProfile(): JourneyProfile {
  return {
    conditions: [],
    medications: '',
    pregnancy: '',
    availableFoods: [],
    budget: '',
    cookingTime: '',
    waistHistory: []
  };
}

export function getJourneyProfile(): JourneyProfile {
  const stored = readStorage<Partial<JourneyProfile>>(PROFILE_KEY, {});
  const defaults = defaultJourneyProfile();
  return {
    ...defaults,
    ...stored,
    conditions: Array.isArray(stored.conditions) ? stored.conditions : [],
    availableFoods: Array.isArray(stored.availableFoods) ? stored.availableFoods : [],
    waistHistory: Array.isArray(stored.waistHistory) ? stored.waistHistory : []
  };
}

export function saveJourneyProfile(input: Partial<JourneyProfile>): JourneyProfile {
  const existing = getJourneyProfile();
  const next: JourneyProfile = {
    ...existing,
    ...input,
    conditions: input.conditions ?? existing.conditions,
    availableFoods: input.availableFoods ?? existing.availableFoods,
    medications: input.medications ?? existing.medications,
    pregnancy: input.pregnancy ?? existing.pregnancy,
    budget: input.budget ?? existing.budget,
    cookingTime: input.cookingTime ?? existing.cookingTime,
    waistHistory: existing.waistHistory
  };
  if (input.waistCm !== undefined && input.waistCm > 0) {
    const today = todayKey();
    const history = next.waistHistory.filter((entry) => entry.date !== today);
    history.push({ date: today, cm: input.waistCm });
    history.sort((a, b) => a.date.localeCompare(b.date));
    next.waistHistory = history;
    next.waistCm = input.waistCm;
  } else if (input.waistCm === undefined) {
    next.waistCm = existing.waistCm;
  }
  writeStorage(PROFILE_KEY, next);

  // Re-triage the active guided journey after profile safety data changes.
  const state = getJourneyState();
  const active = state.activeGuided;
  if (active) {
    const record = state.records[active];
    if (record) {
      const triage = triageFor(active, record.answers, next);
      state.records[active] = {
        ...record,
        triage,
        status: statusFromTriage(record.status, triage)
      };
      setJourneyState(state);
    }
  }
  return next;
}

function statusFromTriage(current: JourneyStatus, triage: TriageResult): JourneyStatus {
  if (triage.level === 'yellow' || triage.level === 'red') return 'review_needed';
  return current === 'review_needed' ? 'in_progress' : current;
}

// ---------------------------------------------------------------------------
// Journey records
// ---------------------------------------------------------------------------

export function startJourneyRecord(input: {
  type: JourneyType;
  answers: JourneyAnswers;
  triage: TriageResult;
  plan: JourneyPlan;
  status?: JourneyStatus;
  preserveProgress?: boolean;
}): JourneyState {
  const state = getJourneyState();
  const existing = state.records[input.type];
  const preserve = Boolean(input.preserveProgress && existing);
  const status = input.status ?? statusFromTriage('in_progress', input.triage);
  const record: JourneyRecord = {
    type: input.type,
    status,
    week: preserve ? existing!.week : 1,
    startedAt: preserve ? existing!.startedAt : todayKey(),
    answers: input.answers,
    triage: input.triage,
    plan: input.plan,
    completedWeeks: preserve ? existing!.completedWeeks : []
  };
  state.records[input.type] = record;
  if (input.type === 'gym') {
    state.gymActive = true;
  } else {
    state.activeGuided = input.type;
  }
  setJourneyState(state);
  return state;
}

export function clearActiveGuided() {
  const state = getJourneyState();
  state.activeGuided = null;
  setJourneyState(state);
}

export function clearAllJourneyData() {
  if (typeof window === 'undefined') return;
  try {
    const keys: string[] = [];
    for (let index = 0; index < window.localStorage.length; index += 1) {
      const key = window.localStorage.key(index);
      if (key && key.startsWith('fitzone.journey.')) keys.push(key);
    }
    keys.forEach((key) => window.localStorage.removeItem(key));
  } catch {
    // ignore
  }
}

export function advanceJourneyWeek(type: JourneyType): { finished: boolean; week: number } {
  const state = getJourneyState();
  const record = state.records[type];
  if (!record) return { finished: false, week: 1 };
  const completedWeeks = Array.from(new Set([...record.completedWeeks, record.week]));
  if (record.week >= 3) {
    state.records[type] = { ...record, status: 'completed', completedWeeks };
    setJourneyState(state);
    return { finished: true, week: record.week };
  }
  const nextWeek = record.week + 1;
  state.records[type] = { ...record, week: nextWeek, completedWeeks };
  setJourneyState(state);
  return { finished: false, week: nextWeek };
}

export function getLatestCheckin(type: JourneyType): JourneyCheckin | null {
  const checkins = readStorage<Record<string, JourneyCheckin>>(`${CHECKINS_PREFIX}${type}`, {});
  const dates = Object.keys(checkins).sort();
  if (!dates.length) return null;
  return checkins[dates[dates.length - 1]];
}

// ---------------------------------------------------------------------------
// Food database (mock) + search
// ---------------------------------------------------------------------------

export const LOG_SECTIONS: { key: LogSectionKey; label: string; addLabel: string }[] = [
  { key: 'breakfast', label: 'Breakfast', addLabel: 'Add food' },
  { key: 'lunch', label: 'Lunch', addLabel: 'Add food' },
  { key: 'evening_snack', label: 'Evening snack', addLabel: 'Add food' },
  { key: 'dinner', label: 'Dinner', addLabel: 'Add food' },
  { key: 'street_food', label: 'Street food / extras', addLabel: 'Add food' },
  { key: 'drinks', label: 'Drinks', addLabel: 'Add drink' }
];

export const LOG_TAGS = [
  'home-cooked',
  'restaurant',
  'street food',
  'fried',
  'sugary',
  'refined carb',
  'high salt',
  'processed',
  'large portion',
  'late night',
  'social/festival',
  'craving',
  'alcohol'
];

export const LOG_SECTION_LABELS: Record<LogSectionKey, string> = {
  breakfast: 'Breakfast',
  lunch: 'Lunch',
  evening_snack: 'Evening snack',
  dinner: 'Dinner',
  street_food: 'Street food / extras',
  drinks: 'Drinks'
};

export const MOCK_FOODS: MockFood[] = [
  { id: 'poha', name: 'Poha', portion: '1 bowl', calories: 270, proteinG: 6, tags: ['home-cooked', 'refined carb'], section: 'breakfast' },
  { id: 'poha-peanuts', name: 'Poha + peanuts', portion: '1 bowl', calories: 320, proteinG: 9, tags: ['home-cooked', 'refined carb'], section: 'breakfast' },
  { id: 'paneer-bhurji', name: 'Paneer bhurji', portion: '1 bowl', calories: 280, proteinG: 18, tags: ['home-cooked'], section: 'breakfast' },
  { id: 'roti', name: 'Roti (2)', portion: '2 piece', calories: 240, proteinG: 8, tags: ['home-cooked', 'refined carb'], section: 'lunch' },
  { id: 'dal', name: 'Dal', portion: '1 bowl', calories: 180, proteinG: 12, tags: ['home-cooked'], section: 'lunch' },
  { id: 'rice', name: 'Rice', portion: '1 bowl', calories: 210, proteinG: 4, tags: ['home-cooked'], section: 'lunch' },
  { id: 'rajma', name: 'Rajma', portion: '1 bowl', calories: 280, proteinG: 15, tags: ['home-cooked'], section: 'lunch' },
  { id: 'chole', name: 'Chole', portion: '1 bowl', calories: 300, proteinG: 16, tags: ['home-cooked'], section: 'lunch' },
  { id: 'curd', name: 'Curd', portion: '1 bowl', calories: 120, proteinG: 8, tags: ['home-cooked'], section: 'lunch' },
  { id: 'eggs', name: 'Boiled eggs (2)', portion: '2 piece', calories: 150, proteinG: 13, tags: ['home-cooked'], section: 'breakfast' },
  { id: 'omelette', name: 'Omelette (2 eggs)', portion: '1 plate', calories: 220, proteinG: 14, tags: ['home-cooked'], section: 'breakfast' },
  { id: 'chicken-curry', name: 'Chicken curry', portion: '1 bowl', calories: 320, proteinG: 30, tags: ['home-cooked'], section: 'dinner' },
  { id: 'grilled-chicken', name: 'Grilled chicken breast', portion: '150 g', calories: 250, proteinG: 46, tags: ['home-cooked'], section: 'lunch' },
  { id: 'fish-curry', name: 'Fish curry', portion: '1 bowl', calories: 260, proteinG: 28, tags: ['home-cooked'], section: 'dinner' },
  { id: 'idli', name: 'Idli (2)', portion: '2 piece', calories: 140, proteinG: 5, tags: ['home-cooked'], section: 'breakfast' },
  { id: 'upma', name: 'Upma', portion: '1 bowl', calories: 250, proteinG: 7, tags: ['home-cooked', 'refined carb'], section: 'breakfast' },
  { id: 'oats', name: 'Oats with milk', portion: '1 bowl', calories: 220, proteinG: 10, tags: ['home-cooked'], section: 'breakfast' },
  { id: 'banana', name: 'Banana', portion: '1 piece', calories: 105, proteinG: 1, tags: ['home-cooked'], section: 'evening_snack' },
  { id: 'apple', name: 'Apple', portion: '1 piece', calories: 95, proteinG: 0.5, tags: ['home-cooked'], section: 'evening_snack' },
  { id: 'roasted-chana', name: 'Roasted chana', portion: '50 g', calories: 180, proteinG: 10, tags: ['home-cooked'], section: 'evening_snack' },
  { id: 'peanuts', name: 'Peanuts', portion: '30 g', calories: 170, proteinG: 7, tags: ['home-cooked'], section: 'evening_snack' },
  { id: 'peanut-butter', name: 'Peanut butter', portion: '2 tbsp', calories: 190, proteinG: 7, tags: ['home-cooked'], section: 'evening_snack' },
  { id: 'nuts', name: 'Mixed nuts', portion: '30 g', calories: 180, proteinG: 5, tags: ['home-cooked'], section: 'evening_snack' },
  { id: 'milk', name: 'Milk', portion: '1 glass', calories: 150, proteinG: 8, tags: ['home-cooked'], section: 'drinks' },
  { id: 'buttermilk', name: 'Buttermilk', portion: '1 glass', calories: 60, proteinG: 3, tags: ['home-cooked'], section: 'drinks' },
  { id: 'lassi', name: 'Lassi', portion: '1 glass', calories: 180, proteinG: 6, tags: ['home-cooked', 'sugary'], section: 'drinks' },
  { id: 'tea', name: 'Tea with sugar', portion: '1 cup', calories: 90, proteinG: 1, tags: ['home-cooked', 'sugary'], section: 'drinks' },
  { id: 'black-tea', name: 'Black tea / green tea', portion: '1 cup', calories: 2, proteinG: 0, tags: ['home-cooked'], section: 'drinks' },
  { id: 'coffee', name: 'Coffee with milk', portion: '1 cup', calories: 80, proteinG: 3, tags: ['home-cooked'], section: 'drinks' },
  { id: 'cola', name: 'Sugary drink / cola', portion: '330 ml', calories: 140, proteinG: 0, tags: ['sugary', 'processed'], section: 'drinks' },
  { id: 'juice', name: 'Fruit juice', portion: '1 glass', calories: 120, proteinG: 1, tags: ['sugary'], section: 'drinks' },
  { id: 'alcohol', name: 'Alcohol', portion: '1 drink', calories: 150, proteinG: 0, tags: ['alcohol'], section: 'drinks' },
  { id: 'water', name: 'Water', portion: '1 glass', calories: 0, proteinG: 0, tags: ['water'], section: 'drinks' },
  { id: 'samosa', name: 'Samosa (2)', portion: '2 piece', calories: 520, proteinG: 8, tags: ['street food', 'fried', 'high salt'], section: 'street_food' },
  { id: 'vada-pav', name: 'Vada pav', portion: '1 piece', calories: 290, proteinG: 7, tags: ['street food', 'refined carb', 'fried'], section: 'street_food' },
  { id: 'chips', name: 'Chips', portion: '50 g', calories: 270, proteinG: 3, tags: ['processed', 'high salt', 'large portion'], section: 'street_food' },
  { id: 'pizza', name: 'Pizza slice', portion: '1 slice', calories: 300, proteinG: 12, tags: ['restaurant', 'processed'], section: 'street_food' },
  { id: 'burger', name: 'Burger', portion: '1 piece', calories: 450, proteinG: 18, tags: ['restaurant', 'processed'], section: 'street_food' },
  { id: 'fries', name: 'French fries', portion: 'medium', calories: 340, proteinG: 4, tags: ['restaurant', 'fried'], section: 'street_food' },
  { id: 'chaat', name: 'Street food chaat', portion: '1 plate', calories: 260, proteinG: 6, tags: ['street food', 'high salt'], section: 'street_food' },
  { id: 'momos', name: 'Momos (6)', portion: '6 piece', calories: 300, proteinG: 10, tags: ['street food'], section: 'street_food' },
  { id: 'chocolate', name: 'Chocolate', portion: '40 g', calories: 220, proteinG: 3, tags: ['sugary', 'processed'], section: 'street_food' },
  { id: 'ice-cream', name: 'Ice cream', portion: '1 scoop', calories: 130, proteinG: 2, tags: ['sugary'], section: 'street_food' },
  { id: 'soy-chunks', name: 'Soy chunks', portion: '1 bowl', calories: 230, proteinG: 22, tags: ['home-cooked'], section: 'dinner' },
  { id: 'tofu', name: 'Tofu', portion: '100 g', calories: 150, proteinG: 15, tags: ['home-cooked'], section: 'dinner' },
  { id: 'sprouts', name: 'Sprouts', portion: '1 bowl', calories: 140, proteinG: 10, tags: ['home-cooked'], section: 'evening_snack' },
  { id: 'protein-shake', name: 'Protein shake', portion: '1 scoop', calories: 130, proteinG: 25, tags: ['home-cooked'], section: 'evening_snack' }
];

export function searchFoods(query: string, section?: LogSectionKey): MockFood[] {
  const term = query.trim().toLowerCase();
  const pool = term
    ? MOCK_FOODS.filter((food) => food.name.toLowerCase().includes(term))
    : MOCK_FOODS;
  const sorted = section
    ? [...pool].sort((a, b) => Number(b.section === section) - Number(a.section === section))
    : pool;
  return sorted.slice(0, 30);
}

// ---------------------------------------------------------------------------
// Plan builder (safe, deterministic mock)
// ---------------------------------------------------------------------------

type DietType = NonNullable<JourneyAnswers['dietType']>;

interface MealOption {
  items: string[];
  kcal: number;
  okFor: DietType[];
  allergens?: string[];
}

function mealAllowed(option: MealOption, answers: JourneyAnswers) {
  const diet = answers.dietType ?? 'veg';
  const allergies = (answers.allergies ?? []).map((value) => value.toLowerCase());
  if (!option.okFor.includes(diet)) return false;
  if (option.allergens?.some((allergen) => allergies.includes(allergen))) return false;
  return true;
}

function chooseMeal(options: MealOption[], answers: JourneyAnswers, fallback: MealOption): MealOption {
  return options.find((option) => mealAllowed(option, answers)) ?? fallback;
}

const SAFE_FALLBACK: MealOption = {
  items: ['Fruit + roasted chana'],
  kcal: 230,
  okFor: ['veg', 'non_veg', 'eggetarian', 'vegan'],
  allergens: []
};

function lossSampleDay(answers: JourneyAnswers): SampleMeal[] {
  const breakfast = chooseMeal(
    [
      { items: ['Vegetable poha (1 bowl)', 'Sprouts chaat'], kcal: 340, okFor: ['veg', 'eggetarian', 'vegan', 'non_veg'], allergens: [] },
      { items: ['2 boiled eggs', '1 slice whole-wheat toast'], kcal: 280, okFor: ['eggetarian', 'non_veg'], allergens: ['eggs', 'gluten'] },
      { items: ['Vegetable poha + sprouts', 'Soy milk (1 glass)'], kcal: 380, okFor: ['vegan', 'non_veg'], allergens: ['soy'] }
    ],
    answers,
    SAFE_FALLBACK
  );
  const lunch = chooseMeal(
    [
      { items: ['2 rotis + dal (1 bowl)', 'Mixed vegetables + salad'], kcal: 480, okFor: ['veg', 'eggetarian'], allergens: ['gluten'] },
      { items: ['Grilled chicken/fish (120 g) + rice (1 bowl)', 'Salad'], kcal: 520, okFor: ['non_veg'], allergens: ['fish'] },
      { items: ['Rice (1 bowl) + rajma/chole (1 bowl)', 'Salad'], kcal: 520, okFor: ['veg', 'eggetarian', 'vegan', 'non_veg'], allergens: [] }
    ],
    answers,
    SAFE_FALLBACK
  );
  const snack: MealOption = {
    items: ['Roasted chana (50 g) + fruit'],
    kcal: 180,
    okFor: ['veg', 'non_veg', 'eggetarian', 'vegan']
  };
  const dinner = chooseMeal(
    [
      { items: ['Paneer bhurji (1 bowl) + 1 roti', 'Vegetables'], kcal: 420, okFor: ['veg', 'eggetarian'], allergens: ['dairy', 'gluten'] },
      { items: ['Chicken/fish curry (1 bowl) + 1 roti', 'Vegetables'], kcal: 450, okFor: ['non_veg'], allergens: ['fish', 'gluten'] },
      { items: ['Tofu / soy chunks (1 bowl) + 1 roti', 'Vegetables'], kcal: 420, okFor: ['vegan', 'non_veg'], allergens: ['soy', 'gluten'] },
      { items: ['2 rotis + dal + vegetables', 'Salad'], kcal: 420, okFor: ['veg', 'eggetarian', 'vegan', 'non_veg'], allergens: ['gluten'] }
    ],
    answers,
    SAFE_FALLBACK
  );
  return [
    { label: 'Breakfast', items: breakfast.items, kcal: breakfast.kcal },
    { label: 'Lunch', items: lunch.items, kcal: lunch.kcal },
    { label: 'Evening snack', items: snack.items, kcal: snack.kcal },
    { label: 'Dinner', items: dinner.items, kcal: dinner.kcal }
  ];
}

function gainSampleDay(answers: JourneyAnswers): SampleMeal[] {
  const breakfast = chooseMeal(
    [
      { items: ['Poha with peanuts + banana', 'Milk (1 glass)'], kcal: 430, okFor: ['veg', 'eggetarian', 'non_veg'], allergens: ['peanuts', 'dairy'] },
      { items: ['2 eggs + 2 rotis', 'Banana'], kcal: 460, okFor: ['eggetarian', 'non_veg'], allergens: ['eggs', 'gluten'] },
      { items: ['Oats with soy milk + banana', 'Roasted chana'], kcal: 450, okFor: ['vegan', 'non_veg'], allergens: ['soy'] }
    ],
    answers,
    SAFE_FALLBACK
  );
  const morningSnack = chooseMeal(
    [
      { items: ['Mixed nuts (30 g) + fruit'], kcal: 270, okFor: ['veg', 'non_veg', 'eggetarian', 'vegan'], allergens: ['tree nuts'] },
      { items: ['Roasted chana (50 g) + banana'], kcal: 285, okFor: ['veg', 'non_veg', 'eggetarian', 'vegan'], allergens: [] }
    ],
    answers,
    SAFE_FALLBACK
  );
  const lunch = chooseMeal(
    [
      { items: ['2 rotis + dal/paneer curry', 'Curd + salad'], kcal: 560, okFor: ['veg', 'eggetarian'], allergens: ['dairy', 'gluten'] },
      { items: ['Rice (1 bowl) + chicken/fish curry', 'Salad'], kcal: 600, okFor: ['non_veg'], allergens: ['fish'] },
      { items: ['Rice (1 bowl) + rajma/chole', 'Salad'], kcal: 560, okFor: ['veg', 'eggetarian', 'vegan', 'non_veg'], allergens: [] }
    ],
    answers,
    SAFE_FALLBACK
  );
  const eveningSnack = chooseMeal(
    [
      { items: ['Peanut butter toast + banana'], kcal: 300, okFor: ['veg', 'eggetarian', 'non_veg'], allergens: ['peanuts', 'gluten'] },
      { items: ['Nuts + banana + milk/soy milk'], kcal: 330, okFor: ['veg', 'eggetarian', 'non_veg'], allergens: ['tree nuts', 'dairy'] },
      { items: ['Roasted chana + jaggery + fruit'], kcal: 290, okFor: ['veg', 'eggetarian', 'vegan'], allergens: [] }
    ],
    answers,
    SAFE_FALLBACK
  );
  const dinner = chooseMeal(
    [
      { items: ['Rice (1 bowl) + rajma/paneer + vegetables'], kcal: 560, okFor: ['veg', 'eggetarian'], allergens: ['dairy'] },
      { items: ['2 rotis + chicken/fish curry', 'Vegetables'], kcal: 580, okFor: ['non_veg'], allergens: ['fish', 'gluten'] },
      { items: ['Rice (1 bowl) + soy chunks/tofu + vegetables'], kcal: 540, okFor: ['vegan', 'non_veg'], allergens: ['soy'] },
      { items: ['Rice (1 bowl) + dal + vegetables', 'Salad'], kcal: 520, okFor: ['veg', 'eggetarian', 'vegan', 'non_veg'], allergens: [] }
    ],
    answers,
    SAFE_FALLBACK
  );
  return [
    { label: 'Breakfast', items: breakfast.items, kcal: breakfast.kcal },
    { label: 'Morning snack', items: morningSnack.items, kcal: morningSnack.kcal },
    { label: 'Lunch', items: lunch.items, kcal: lunch.kcal },
    { label: 'Evening snack', items: eveningSnack.items, kcal: eveningSnack.kcal },
    { label: 'Dinner', items: dinner.items, kcal: dinner.kcal }
  ];
}

export const LOSS_WEEKS: PlanWeek[] = [
  { title: 'Week 1 — Log & learn', focus: 'Har meal log karo + 1 habit (10-min post-dinner walk).' },
  { title: 'Week 2 — Swap & portion', focus: 'AI swaps + portion control; protein at breakfast.' },
  { title: 'Week 3 — Consistency & next steps', focus: 'Social/festival plan + maintenance preview.' }
];

export const GAIN_WEEKS: PlanWeek[] = [
  { title: 'Week 1 — Log + 1 calorie-dense snack add karo', focus: 'Meal log + peanut butter/banana jaisa ek snack.' },
  { title: 'Week 2 — Protein har meal + strength 2×', focus: 'Protein at every meal + 2 strength sessions.' },
  { title: 'Week 3 — Consistency + surplus adjust (+100–200 kcal)', focus: 'Consistent logs + gentle surplus adjustment.' }
];

const DISCLAIMER =
  'Illustration only — results vary. Educational estimates, not medical advice. Ye plan kisi bhi health condition ke liye clinician ki salah replace nahi karta.';

export function buildJourneyPlan(type: JourneyType, answers: JourneyAnswers): JourneyPlan {
  const current = answers.currentWeightKg;
  const goal = answers.goalWeightKg;

  if (type === 'weight-loss') {
    const calories = lossCalorieRange(answers);
    const protein = proteinRangeG(current, 'loss');
    const targets: JourneyTargets | undefined =
      calories && protein
        ? {
            caloriesMin: calories.min,
            caloriesMax: calories.max,
            proteinMinG: protein.min,
            proteinMaxG: protein.max,
            waterGlasses: 8
          }
        : undefined;
    const goalWeeks = current && goal ? Math.ceil(Math.abs(current - goal) / 0.75) : 26;
    const milestoneTarget =
      current && goal ? Math.min(goal, Math.max(goal, current - 1.5)) : undefined;
    const milestone3Week = current
      ? Math.max(goal ?? current - 3, current - 3)
      : undefined;
    return {
      type,
      title: 'Weight Loss · 3-week plan (first milestone)',
      durationLabel: '3 weeks',
      overallGoal: current && goal ? `${current} → ${goal} kg` : 'Safe gradual loss',
      safeRate: '0.5–1 kg/week',
      milestoneLabel: threeWeekLossMilestone(current, goal),
      targets,
      activity: '150 min/week walk + strength 2×/week',
      highlights: [
        '150 min/week brisk walk',
        'Strength training 2×/week (home-friendly)',
        'Protein at every meal',
        '7–9 hours sleep'
      ],
      sampleDay: lossSampleDay(answers),
      milestones: current && goal
        ? [
            { label: 'Now', week: 0, weightKg: current },
            { label: '3-week milestone', week: 3, weightKg: milestone3Week ?? milestoneTarget ?? current },
            { label: 'Overall goal', week: goalWeeks, weightKg: goal }
          ]
        : undefined,
      weeks: LOSS_WEEKS,
      streetFoodNote: 'Street food: limit — log if eaten.',
      disclaimer: DISCLAIMER
    };
  }

  if (type === 'weight-gain') {
    const calories = gainCalorieRange(answers);
    const muscleFocused = answers.reasonForGain === 'muscle' || answers.reasonForGain === 'sport';
    const protein = proteinRangeG(current, muscleFocused ? 'gain_muscle' : 'gain_general');
    const targets: JourneyTargets | undefined =
      calories && protein
        ? {
            caloriesMin: calories.min,
            caloriesMax: calories.max,
            proteinMinG: protein.min,
            proteinMaxG: protein.max
          }
        : undefined;
    const goalWeeks = current && goal ? Math.ceil(Math.abs(goal - current) / 0.375) : 16;
    const milestone3Week = current ? Math.min(goal ?? current + 1.5, current + 1.5) : undefined;
    return {
      type,
      title: 'Weight Gain · 3-week plan (first milestone)',
      durationLabel: '3 weeks',
      overallGoal: current && goal ? `${current} → ${goal} kg` : 'Healthy gradual gain',
      safeRate: '0.25–0.5 kg/week',
      milestoneLabel: threeWeekGainMilestone(current, goal),
      targets,
      activity: 'Strength 2–3×/week + 150 min/week activity',
      highlights: [
        'Strength training 2–3×/week',
        'Calorie-dense, nutrient-dense foods',
        '3 meals + 2–3 snacks',
        '7–9 hours sleep'
      ],
      sampleDay: gainSampleDay(answers),
      milestones: current && goal
        ? [
            { label: 'Now', week: 0, weightKg: current },
            { label: '3-week milestone', week: 3, weightKg: milestone3Week ?? current + 1.5 },
            { label: 'Overall goal', week: goalWeeks, weightKg: goal }
          ]
        : undefined,
      weeks: GAIN_WEEKS,
      streetFoodNote: 'Street food: not primary surplus — log if eaten.',
      disclaimer: DISCLAIMER
    };
  }

  if (type === 'gym') {
    const split = answers.split ?? 'full_body';
    const splitLabel =
      split === 'ppl'
        ? 'Push / Pull / Legs'
        : split === 'upper_lower'
          ? 'Upper / Lower'
          : split === 'bro'
            ? 'Bro split'
            : 'Full body';
    const days = answers.daysPerWeek ?? 3;
    const minutes = answers.sessionMinutes ?? 45;
    const equipment = answers.equipment?.length ? answers.equipment : ['Bodyweight'];
    const dayNames =
      split === 'ppl'
        ? ['Push', 'Pull', 'Legs', 'Full body', 'Push', 'Pull', 'Legs']
        : split === 'upper_lower'
          ? ['Upper A', 'Lower A', 'Upper B', 'Lower B', 'Upper A', 'Lower A', 'Upper B']
          : split === 'bro'
            ? ['Chest & Triceps', 'Back & Biceps', 'Legs', 'Shoulders & Arms', 'Full body', 'Chest & Triceps', 'Back & Biceps']
            : ['Full body A', 'Full body B', 'Full body C', 'Full body A', 'Full body B', 'Full body C', 'Full body A'];
    return {
      type,
      title: 'Gym plan ready',
      durationLabel: 'Ongoing',
      overallGoal: `Goal: ${(answers.gymGoal ?? 'general').replace('_', ' ')}`,
      splitLabel,
      daysPerWeek: days,
      sessionMinutes: minutes,
      equipment,
      highlights: [
        `Split: ${splitLabel}${split === 'ppl' && days === 4 ? ' + 1 full body' : ''}`,
        `${days} days/week · ${minutes} min`,
        `Experience: ${answers.experience ?? 'beginner'}`,
        `Equipment: ${equipment.join(', ')}`
      ],
      weekPreview: Array.from({ length: Math.min(7, days) }, (_, index) => ({
        day: `Day ${index + 1}`,
        focus: dayNames[index] ?? 'Full body'
      })),
      streetFoodNote: '',
      disclaimer: DISCLAIMER
    };
  }

  const days = answers.homeDaysPerWeek ?? 4;
  const minutes = answers.homeMinutes ?? 20;
  const equipmentList = (answers.homeEquipment ?? []).map((item) => item.toLowerCase());
  const hasBands = equipmentList.some((item) => item.includes('band'));
  const hasDumbbells = equipmentList.some((item) => item.includes('dumbbell'));
  const homeDays: { day: string; focus: string }[] = [
    { day: 'Day 1', focus: 'Squats, Push-ups (wall), Plank' },
    { day: 'Day 2', focus: hasBands ? 'Lunges, Band rows, Glute bridge' : 'Lunges, Superman, Glute bridge' },
    { day: 'Day 3', focus: 'Mobility + Core' },
    { day: 'Day 4', focus: hasDumbbells ? 'Dumbbell rows, Squats, Shoulder press' : 'Squats, Wall push-ups, Dead bug' }
  ];
  return {
    type: 'home',
    title: 'Home plan ready',
    durationLabel: `${days} days/week · ${minutes} min · ${answers.homeLevel ?? 'beginner'}`,
    overallGoal: `Goal: ${(answers.homeGoal ?? 'maintain').replace('_', ' ')}`,
    daysPerWeek: days,
    sessionMinutes: minutes,
    equipment: answers.homeEquipment?.length ? answers.homeEquipment : ['None'],
    highlights: [
      `${days} days/week · ${minutes} min sessions`,
      `Level: ${answers.homeLevel ?? 'beginner'}`,
      `Equipment: ${(answers.homeEquipment?.length ? answers.homeEquipment : ['None']).join(', ')}`
    ],
    weekPreview: homeDays.slice(0, Math.min(4, days)),
    intensityNote:
      answers.pregnancy === 'yes' || (answers.conditions ?? []).some((value) => value !== 'none')
        ? 'Low-intensity options chunein; clinician se confirm karein.'
        : undefined,
    streetFoodNote: '',
    disclaimer: DISCLAIMER
  };
}

// ---------------------------------------------------------------------------
// Logs
// ---------------------------------------------------------------------------

export function emptyDayLog(): JourneyDayLog {
  return {
    breakfast: [],
    lunch: [],
    evening_snack: [],
    dinner: [],
    street_food: [],
    drinks: []
  };
}

function normalizeDayLog(input: Partial<JourneyDayLog> | undefined): JourneyDayLog {
  const base = emptyDayLog();
  if (!input) return base;
  (Object.keys(base) as LogSectionKey[]).forEach((key) => {
    base[key] = Array.isArray(input[key]) ? input[key]! : [];
  });
  return base;
}

export function newLogItemId() {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function getDayLog(type: JourneyType, date: string): JourneyDayLog {
  const logs = readStorage<Record<string, JourneyDayLog>>(`${LOGS_PREFIX}${type}`, {});
  return normalizeDayLog(logs[date]);
}

export function saveDayLog(type: JourneyType, date: string, log: JourneyDayLog) {
  const logs = readStorage<Record<string, JourneyDayLog>>(`${LOGS_PREFIX}${type}`, {});
  logs[date] = normalizeDayLog(log);
  writeStorage(`${LOGS_PREFIX}${type}`, logs);
}

export function getAllLogs(type: JourneyType): Record<string, JourneyDayLog> {
  return readStorage<Record<string, JourneyDayLog>>(`${LOGS_PREFIX}${type}`, {});
}

export function copyYesterdayLog(type: JourneyType, date: string): boolean {
  const yesterday = getDayLog(type, addDaysKey(date, -1));
  const hasAny = (Object.keys(yesterday) as LogSectionKey[]).some((key) => yesterday[key].length > 0);
  if (!hasAny) return false;
  const today = getDayLog(type, date);
  (Object.keys(today) as LogSectionKey[]).forEach((key) => {
    yesterday[key].forEach((item) => {
      today[key].push({ ...item, id: newLogItemId() });
    });
  });
  saveDayLog(type, date, today);
  return true;
}

export function logTotals(log: JourneyDayLog) {
  let calories = 0;
  let proteinG = 0;
  let sectionsLogged = 0;
  (Object.keys(log) as LogSectionKey[]).forEach((key) => {
    if (log[key].length) sectionsLogged += 1;
    log[key].forEach((item) => {
      calories += item.calories;
      proteinG += item.proteinG;
    });
  });
  return { calories: Math.round(calories), proteinG: Math.round(proteinG), sectionsLogged };
}

function countLogItems(log: JourneyDayLog): number {
  return (Object.keys(log) as LogSectionKey[]).reduce((sum, key) => sum + log[key].length, 0);
}

// ---------------------------------------------------------------------------
// Check-ins
// ---------------------------------------------------------------------------

export function getCheckin(type: JourneyType, date: string): JourneyCheckin | null {
  const checkins = readStorage<Record<string, JourneyCheckin>>(`${CHECKINS_PREFIX}${type}`, {});
  return checkins[date] ?? null;
}

export function getAllCheckins(type: JourneyType): Record<string, JourneyCheckin> {
  return readStorage<Record<string, JourneyCheckin>>(`${CHECKINS_PREFIX}${type}`, {});
}

export function saveCheckin(type: JourneyType, checkin: JourneyCheckin) {
  const checkins = readStorage<Record<string, JourneyCheckin>>(`${CHECKINS_PREFIX}${type}`, {});
  checkins[checkin.date] = checkin;
  writeStorage(`${CHECKINS_PREFIX}${type}`, checkins);
}

export interface CheckinFormInput {
  dayRating: number;
  weightKg?: number;
  hunger: number;
  energy: number;
  sleepHours: number;
  healthIssue: boolean;
  healthNote?: string;
  streetFood: boolean;
}

function nutritionSuggestions(
  type: 'weight-loss' | 'weight-gain',
  date: string,
  proteinLow: boolean
): CheckinSuggestion[] {
  if (type === 'weight-loss') {
    return [
      {
        id: `${date}-add`,
        kind: 'add',
        title: proteinLow
          ? 'Breakfast mein protein (eggs/paneer/dahi)'
          : 'Add one extra vegetable serving',
        why: proteinLow
          ? 'Protein satiety badhata hai aur muscle protect karta hai.'
          : 'Fibre satiety aur digestion ke liye helpful hai.'
      },
      {
        id: `${date}-swap`,
        kind: 'swap',
        title: 'Sugary tea → without sugar',
        why: 'Liquid sugar ke calories quickly add hote hain.'
      },
      {
        id: `${date}-habit`,
        kind: 'habit',
        title: '10-min walk after dinner',
        why: 'Post-meal walk blood sugar aur digestion support karta hai.'
      }
    ];
  }
  return [
    {
      id: `${date}-add`,
      kind: 'add',
      title: 'Peanut butter + banana snack',
      why: 'Calorie-dense aur nutrient-dense hai — affordable surplus.'
    },
    {
      id: `${date}-swap`,
      kind: 'swap',
      title: 'Chips → milk + nuts',
      why: 'Healthy fats aur protein milte hain.'
    },
    {
      id: `${date}-habit`,
      kind: 'habit',
      title: '2 sets squats before bath',
      why: 'Strength training muscle gain ko support karti hai.'
    }
  ];
}

export function generateCheckinResult(
  type: 'weight-loss' | 'weight-gain',
  date: string,
  input: CheckinFormInput,
  record: JourneyRecord | undefined,
  log: JourneyDayLog
): { summary: CheckinSummary; suggestions: CheckinSuggestion[] } {
  const totals = logTotals(log);
  const targets = record?.plan.targets;
  const streetCount = log.street_food.length;
  const snackTags = [...log.evening_snack, ...log.street_food].flatMap((item) => item.tags);
  const sugaryDrinks = log.drinks.filter((item) => item.tags.includes('sugary')).length;

  let caloriesNote: string;
  if (targets) {
    if (type === 'weight-loss') {
      caloriesNote =
        totals.calories <= targets.caloriesMax
          ? `Aaj ~${totals.calories} kcal — target (${targets.caloriesMin}–${targets.caloriesMax}) ke andar. Achha.`
          : `Aaj ~${totals.calories} kcal — target (${targets.caloriesMin}–${targets.caloriesMax}) se thoda upar. Kal balance karein.`;
    } else {
      caloriesNote =
        totals.calories >= targets.caloriesMin
          ? `Aaj ~${totals.calories} kcal — surplus range (${targets.caloriesMin}–${targets.caloriesMax}) ke andar.`
          : `Aaj ~${totals.calories} kcal — surplus kam tha. Kal +300 kcal add karo (nuts + milk).`;
    }
  } else {
    caloriesNote = `Aaj ~${totals.calories} kcal estimated.`;
  }

  const proteinLow = Boolean(targets && totals.proteinG < targets.proteinMinG);
  const proteinNote = targets
    ? `Protein ~${totals.proteinG} g / target ${targets.proteinMinG}–${targets.proteinMaxG} g.${
        proteinLow ? ' Thoda kam — har meal me protein add karein.' : ''
      }`
    : `Protein ~${totals.proteinG} g estimated.`;

  let streetFoodNote: string;
  if (streetCount > 0) {
    streetFoodNote =
      type === 'weight-loss'
        ? `${streetCount}× street food — "Limit" tag ke saath log hua. Log ho gaya, useful data hai; kal balance karein.`
        : `${streetCount}× street food — "Not primary surplus". Nutrient-dense foods better hain; kal balance karein.`;
  } else {
    streetFoodNote = 'Street food nahi tha — achha.';
  }

  let win: string;
  if (input.dayRating >= 4) {
    win = 'Aapne din ko positive rate kiya — energy aur mood track karna achhi habit hai.';
  } else if (totals.sectionsLogged >= 4) {
    win = `${totals.sectionsLogged} of 6 sections logged — consistency achhi rahi.`;
  } else if (!proteinLow && totals.proteinG > 0) {
    win = 'Protein target ke kareeb rahe — achha kaam.';
  } else {
    win = 'Aapne check-in kiya — yahi pehla kadam hai.';
  }

  let pattern: string;
  if (streetCount >= 2) {
    pattern = 'Street food / extras high-calorie the — evening me pattern dikha.';
  } else if (snackTags.some((tag) => ['sugary', 'fried', 'processed', 'craving'].includes(tag))) {
    pattern = 'Evening snacks high-calorie the.';
  } else if (sugaryDrinks >= 1) {
    pattern = 'Sugary drinks ke calories add ho rahe hain.';
  } else if (totals.sectionsLogged < 3) {
    pattern = 'Aaj logging kam rahi — kuch meals log nahi hue.';
  } else if (targets && type === 'weight-loss' && totals.calories > targets.caloriesMax) {
    pattern = 'Calories target se upar — portions check karein.';
  } else if (targets && type === 'weight-gain' && totals.calories < targets.caloriesMin) {
    pattern = 'Calories surplus se kam — snacks add karein.';
  } else if (proteinLow) {
    pattern = 'Protein target se kam — har meal me protein add karein.';
  } else {
    pattern = 'Din balanced tha — koi bada pattern nahi.';
  }

  return {
    summary: { win, pattern, caloriesNote, proteinNote, streetFoodNote },
    suggestions: nutritionSuggestions(type, date, proteinLow)
  };
}

export function submitCheckin(
  type: 'weight-loss' | 'weight-gain',
  date: string,
  input: CheckinFormInput
): JourneyCheckin {
  const state = getJourneyState();
  const record = state.records[type];
  const log = getDayLog(type, date);
  const existing = getCheckin(type, date);
  const { summary, suggestions } = generateCheckinResult(type, date, input, record, log);
  const checkin: JourneyCheckin = {
    date,
    dayRating: input.dayRating,
    weightKg: input.weightKg,
    hunger: input.hunger,
    energy: input.energy,
    sleepHours: input.sleepHours,
    healthIssue: input.healthIssue,
    healthNote: input.healthNote,
    redFlag: false,
    streetFood: input.streetFood,
    summary,
    suggestions,
    acceptedIds: existing?.acceptedIds.filter((id) => suggestions.some((item) => item.id === id)) ?? [],
    skippedIds: existing?.skippedIds.filter((id) => suggestions.some((item) => item.id === id)) ?? []
  };
  saveCheckin(type, checkin);
  return checkin;
}

export function updateSuggestionState(
  type: JourneyType,
  date: string,
  id: string,
  action: 'accept' | 'skip'
): JourneyCheckin | null {
  const existing = getCheckin(type, date);
  if (!existing) return null;
  const accepted = new Set(existing.acceptedIds);
  const skipped = new Set(existing.skippedIds);
  if (action === 'accept') {
    if (accepted.has(id)) accepted.delete(id);
    else {
      accepted.add(id);
      skipped.delete(id);
    }
  } else if (skipped.has(id)) {
    skipped.delete(id);
  } else {
    skipped.add(id);
    accepted.delete(id);
  }
  const next = {
    ...existing,
    acceptedIds: Array.from(accepted),
    skippedIds: Array.from(skipped)
  };
  saveCheckin(type, next);
  return next;
}

// ---------------------------------------------------------------------------
// Metrics
// ---------------------------------------------------------------------------

export function getLogStreak(type: JourneyType, date: string): number {
  const logs = getAllLogs(type);
  let cursor = date;
  if (!logs[cursor] || countLogItems(normalizeDayLog(logs[cursor])) === 0) {
    cursor = addDaysKey(date, -1);
  }
  let streak = 0;
  for (let index = 0; index < 60; index += 1) {
    const log = logs[cursor];
    if (log && countLogItems(normalizeDayLog(log)) > 0) {
      streak += 1;
      cursor = addDaysKey(cursor, -1);
    } else {
      break;
    }
  }
  return streak;
}

function weekDates(startedAt: string, week: number): string[] {
  const start = addDaysKey(startedAt, (Math.max(1, week) - 1) * 7);
  return Array.from({ length: 7 }, (_, index) => addDaysKey(start, index));
}

export function getJourneyMetrics(type: JourneyType): JourneyMetrics {
  const state = getJourneyState();
  const record = state.records[type];
  const today = todayKey();
  const todayLog = getDayLog(type, today);
  const todayTotals = logTotals(todayLog);
  const weekDatesForRecord = record ? weekDates(record.startedAt, record.week) : weekDates(today, 1);
  const weekStreetFoodCount = weekDatesForRecord.reduce(
    (sum, date) => sum + getDayLog(type, date).street_food.length,
    0
  );
  return {
    todayLogSections: todayTotals.sectionsLogged,
    todayLogged: todayTotals.sectionsLogged > 0,
    weekStreetFoodCount,
    streak: getLogStreak(type, today),
    todayCheckinDone: Boolean(getCheckin(type, today)),
    latestCheckin: getLatestCheckin(type),
    weekLogs: weekDatesForRecord.map((date) => ({
      date,
      items: countLogItems(getDayLog(type, date))
    }))
  };
}

// ---------------------------------------------------------------------------
// Weekly review + progress computations
// ---------------------------------------------------------------------------

function mean(values: number[]): number | null {
  if (!values.length) return null;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function round1(value: number) {
  return Math.round(value * 10) / 10;
}

function rangeDates(from: string, to: string): string[] {
  const dates: string[] = [];
  let cursor = from;
  for (let index = 0; index < 120 && cursor <= to; index += 1) {
    dates.push(cursor);
    cursor = addDaysKey(cursor, 1);
  }
  return dates;
}

function itemsInRange(
  logs: Record<string, JourneyDayLog>,
  dates: string[],
  section: LogSectionKey
): JourneyLogItem[] {
  return dates.flatMap((date) => normalizeDayLog(logs[date])[section]);
}

export function computeWeeklyReview(
  type: 'weight-loss' | 'weight-gain',
  record: JourneyRecord | undefined,
  profile: JourneyProfile,
  week: number
): WeeklyReview {
  const startedAt = record?.startedAt ?? todayKey();
  const from = addDaysKey(startedAt, (Math.max(1, week) - 1) * 7);
  const to = addDaysKey(from, 6);
  const dates = rangeDates(from, to);
  const logs = getAllLogs(type);
  const checkins = getAllCheckins(type);
  const weekCheckins = dates
    .map((date) => checkins[date])
    .filter((checkin): checkin is JourneyCheckin => Boolean(checkin));

  const weights = weekCheckins
    .filter((checkin) => typeof checkin.weightKg === 'number' && checkin.weightKg! > 0)
    .map((checkin) => ({ date: checkin.date, kg: checkin.weightKg! }));
  const weightAvg = mean(weights.map((point) => point.kg));

  let previousWeights: number[] = [];
  if (week > 1) {
    const prevFrom = addDaysKey(from, -7);
    const prevTo = addDaysKey(from, -1);
    previousWeights = rangeDates(prevFrom, prevTo)
      .map((date) => checkins[date]?.weightKg)
      .filter((value): value is number => typeof value === 'number' && value > 0);
  } else if (record?.answers.currentWeightKg) {
    previousWeights = [record.answers.currentWeightKg];
  }
  const previousAvg = mean(previousWeights);
  const weightChange =
    weightAvg !== null && previousAvg !== null ? round1(weightAvg - previousAvg) : null;

  const waistBefore = profile.waistHistory.filter((entry) => entry.date <= to);
  const waistCurrent = waistBefore.length ? waistBefore[waistBefore.length - 1] : null;
  const waistPrev = waistBefore.length > 1 ? waistBefore[waistBefore.length - 2] : null;
  const waistChange =
    waistCurrent && waistPrev ? round1(waistCurrent.cm - waistPrev.cm) : null;

  const daysLogged = dates.filter((date) => countLogItems(normalizeDayLog(logs[date])) > 0).length;
  const adherencePct = Math.round((daysLogged / 7) * 100);

  const hungerAvg = mean(weekCheckins.map((checkin) => checkin.hunger));
  const energyAvg = mean(weekCheckins.map((checkin) => checkin.energy));

  const patterns: string[] = [];
  const streetCount = itemsInRange(logs, dates, 'street_food').length;
  if (streetCount > 0) {
    patterns.push(
      type === 'weight-loss'
        ? `${streetCount}× street food (limit)`
        : `${streetCount}× street food (not primary surplus)`
    );
  }
  const sugaryDrinks = itemsInRange(logs, dates, 'drinks').filter((item) =>
    item.tags.includes('sugary')
  ).length;
  if (sugaryDrinks > 0) patterns.push(`${sugaryDrinks} sugary drinks`);
  const breakfastDays = dates.filter((date) => normalizeDayLog(logs[date]).breakfast.length > 0);
  const breakfastProtein = mean(
    breakfastDays.map((date) =>
      normalizeDayLog(logs[date]).breakfast.reduce((sum, item) => sum + item.proteinG, 0)
    )
  );
  if (
    (breakfastProtein !== null && breakfastProtein < 12) ||
    (breakfastDays.length === 0 && daysLogged > 0)
  ) {
    patterns.push('Low-protein / skipped breakfast');
  }
  if (!patterns.length) {
    patterns.push(daysLogged ? 'No major food patterns flagged' : 'No meal logs yet');
  }

  const latestSummary = [...weekCheckins].reverse().find((checkin) => checkin.summary)?.summary;

  const win =
    latestSummary?.win ??
    (daysLogged >= 4
      ? `You logged ${daysLogged} of 7 days — great consistency.`
      : daysLogged > 0
        ? 'You started logging — keep the loop going.'
        : 'Start with one meal log today.');

  let barrier: string;
  const healthNotes = weekCheckins
    .map((checkin) => checkin.healthNote)
    .filter((note): note is string => Boolean(note && note.trim()));
  if (healthNotes.length) barrier = healthNotes[healthNotes.length - 1];
  else if (energyAvg !== null && energyAvg < 3) barrier = 'Low energy through the week';
  else if (hungerAvg !== null && hungerAvg >= 4) barrier = 'Strong hunger / cravings';
  else if (daysLogged < 4) barrier = 'Logging was inconsistent';
  else barrier = 'Busy days made the routine harder';

  let nextFocus: string;
  let nextActions: string[];
  let adjustmentNote: string;

  if (type === 'weight-loss') {
    const goodAdherence = daysLogged >= 4;
    if (!daysLogged) {
      nextFocus = 'Log every meal and add weight to check-ins';
      nextActions = ['Log breakfast + lunch tomorrow', '10-min walk after dinner'];
      adjustmentNote =
        'Abhi data kam hai — pehle 4–7 din consistent logging karein, phir calories adjust karenge.';
    } else if (goodAdherence && weightChange !== null && Math.abs(weightChange) < 0.2) {
      nextFocus = 'Gentle deficit — protect protein';
      nextActions = ['Add protein to breakfast', '10-min walk after dinner'];
      adjustmentNote =
        'Weight stable + adherence good → calories 100–200 kam ya steps +1,000. Drastic cut nahi.';
    } else if (weightChange !== null && weightChange < -1.2) {
      nextFocus = 'Slow down a little — protect muscle';
      nextActions = ['Add protein to breakfast', 'Check sleep + hydration'];
      adjustmentNote =
        'Weight tezi se kam hua (1 kg/week se zyada) — calories thoda badhayein ya clinician/dietitian se milein.';
    } else {
      nextFocus = 'Keep the plan simple and consistent';
      nextActions = ['Add protein to breakfast', '10-min walk after dinner'];
      adjustmentNote =
        'Consistency build karo — agle hafte ek habit pakki karein; weight 7-day average se dekhein.';
    }
  } else if (type === 'weight-gain') {
    const goodAdherence = daysLogged >= 4;
    if (!daysLogged) {
      nextFocus = 'Log meals and add one calorie-dense snack';
      nextActions = ['Peanut butter + banana snack', '2 sets squats before bath'];
      adjustmentNote =
        'Abhi data kam hai — pehle 4–7 din logging karein, phir surplus adjust karenge.';
    } else if (goodAdherence && weightChange !== null && weightChange < 0.2) {
      nextFocus = 'Add a small gentle surplus';
      nextActions = ['Add peanut butter + banana snack', 'Milk + nuts before bed'];
      adjustmentNote =
        'Weight stable → +100–200 kcal; waist stable, strength up. Ensure protein har meal me.';
    } else if (waistChange !== null && waistChange > 1.5) {
      nextFocus = 'Strength pe focus — surplus thoda kam';
      nextActions = ['2 sets squats before bath', 'Protein at breakfast'];
      adjustmentNote =
        'Waist tezi se badh rahi hai → surplus 100–200 kcal kam karein / strength add karein.';
    } else {
      nextFocus = 'Protein har meal + strength 2×';
      nextActions = ['Protein at breakfast', '2 sets squats before bath'];
      adjustmentNote =
        'Weight 7-day average se track karein; aim 0.25–0.5 kg/week. Surplus slowly adjust karein.';
    }
  } else {
    nextFocus = 'Keep moving consistently';
    nextActions = ['20-min session', '10-min walk'];
    adjustmentNote = 'Continue with your current plan.';
  }

  return {
    week,
    rangeLabel: `${formatDateShort(from)} – ${formatDateShort(to)}`,
    weightAvgKg: weightAvg !== null ? round1(weightAvg) : null,
    weightChangeKg: weightChange,
    weightSparkline: weights,
    waistCm: waistCurrent?.cm ?? null,
    waistChangeCm: waistChange,
    adherence: { daysLogged, days: 7, pct: adherencePct },
    hungerAvg: hungerAvg !== null ? round1(hungerAvg) : null,
    energyAvg: energyAvg !== null ? round1(energyAvg) : null,
    patterns: patterns.slice(0, 4),
    win,
    barrier,
    nextFocus,
    nextActions,
    adjustmentNote,
    hasData: weekCheckins.length > 0 || daysLogged > 0
  };
}

export function computeJourneyProgress(
  type: 'weight-loss' | 'weight-gain',
  record: JourneyRecord | undefined,
  profile: JourneyProfile,
  range: ProgressRange
): JourneyProgressData {
  const today = todayKey();
  const startedAt = record?.startedAt ?? today;
  const from = range === 'week' ? addDaysKey(today, -6) : startedAt;
  const dates = rangeDates(from, today);
  const logs = getAllLogs(type);
  const checkins = getAllCheckins(type);

  const weightTrend = dates
    .map((date) => ({ date, kg: checkins[date]?.weightKg }))
    .filter((point): point is { date: string; kg: number } => typeof point.kg === 'number' && point.kg > 0);

  const waistTrend = profile.waistHistory.filter(
    (entry) => entry.date >= from && entry.date <= today
  );

  const loggedDays = dates.filter((date) => countLogItems(normalizeDayLog(logs[date])) > 0).length;
  const adherencePct = dates.length ? Math.round((loggedDays / dates.length) * 100) : 0;

  const startWeight = record?.answers.currentWeightKg ?? weightTrend[0]?.kg ?? null;
  const latestWeight = weightTrend.length ? weightTrend[weightTrend.length - 1].kg : startWeight;
  const goalWeight = record?.answers.goalWeightKg ?? null;

  const milestones: JourneyProgressData['milestones'] = [];
  if (type === 'weight-loss') {
    if (startWeight && latestWeight) {
      const achieved = Math.max(0, startWeight - latestWeight);
      const five = startWeight * 0.05;
      const ten = startWeight * 0.1;
      const goalLoss = goalWeight ? Math.max(1, startWeight - goalWeight) : Math.max(1, ten);
      milestones.push(
        { label: `5% (${five.toFixed(1)} kg)`, pct: Math.min(100, Math.round((achieved / five) * 100)), done: achieved >= five },
        { label: `10% (${ten.toFixed(1)} kg)`, pct: Math.min(100, Math.round((achieved / ten) * 100)), done: achieved >= ten },
        {
          label: goalWeight ? `Goal ${goalWeight} kg` : 'Goal weight',
          pct: Math.min(100, Math.round((achieved / goalLoss) * 100)),
          done: achieved >= goalLoss
        }
      );
    }
  } else if (startWeight && latestWeight) {
    const achieved = Math.max(0, latestWeight - startWeight);
    const goalGain = goalWeight ? Math.max(1, goalWeight - startWeight) : Math.max(1, 1.5);
    milestones.push(
      { label: 'First +0.75 kg', pct: Math.min(100, Math.round((achieved / 0.75) * 100)), done: achieved >= 0.75 },
      { label: 'Halfway', pct: Math.min(100, Math.round((achieved / (goalGain / 2)) * 100)), done: achieved >= goalGain / 2 },
      {
        label: goalWeight ? `Goal ${goalWeight} kg` : 'Goal weight',
        pct: Math.min(100, Math.round((achieved / goalGain) * 100)),
        done: achieved >= goalGain
      }
    );
  }

  const currentWeek = record?.week ?? 1;
  const weeklySummaries: JourneyProgressData['weeklySummaries'] = [];
  const streetFoodByWeek: JourneyProgressData['streetFoodByWeek'] = [];
  for (let week = 1; week <= Math.max(1, currentWeek); week += 1) {
    const weekStart = addDaysKey(startedAt, (week - 1) * 7);
    const weekEnd = addDaysKey(weekStart, 6);
    const weekRange = rangeDates(weekStart, weekEnd);
    const weekWeights = weekRange
      .map((date) => checkins[date]?.weightKg)
      .filter((value): value is number => typeof value === 'number' && value > 0);
    const avg = mean(weekWeights);
    const weekLogs = weekRange.filter((date) => countLogItems(normalizeDayLog(logs[date])) > 0).length;
    const streetCount = itemsInRange(logs, weekRange, 'street_food').length;
    const summary = weekRange
      .map((date) => checkins[date]?.summary?.win)
      .find((value): value is string => Boolean(value));
    weeklySummaries.push({
      week,
      label: formatDateShort(weekStart),
      weightAvgKg: avg !== null ? round1(avg) : null,
      note: summary ?? `${weekLogs} of 7 days logged`
    });
    streetFoodByWeek.push({
      week,
      count: streetCount,
      note: type === 'weight-loss' ? 'Limit' : 'Not primary surplus'
    });
  }

  const isEmpty =
    weightTrend.length === 0 && loggedDays === 0 && !getLatestCheckin(type);

  return {
    rangeLabel: range === 'week' ? 'This week' : range === '3w' ? '3 weeks' : 'All',
    weightTrend,
    waistTrend,
    adherencePct,
    loggedDays,
    totalDays: dates.length,
    streak: getLogStreak(type, today),
    milestones,
    weeklySummaries,
    streetFoodByWeek,
    isEmpty
  };
}

// ---------------------------------------------------------------------------
// Misc helpers used by pages
// ---------------------------------------------------------------------------

export function dayNameFromDate(date: string): string {
  return formatDateLong(date);
}

export function defaultOnboardingAnswers(): JourneyAnswers {
  return {
    sexAtBirth: 'prefer_not_to_say',
    activityLevel: 'light',
    sleepHours: 7,
    stress: 3,
    mealsPerDay: 3,
    dietType: 'veg',
    budget: 'medium',
    cookingTime: '15_30',
    conditions: ['none'],
    allergies: [],
    redFlags: [],
    eatingDisorder: 'no',
    unintentionalLoss: 'no',
    pregnancy: 'no',
    giSymptoms: [],
    equipment: [],
    injuries: ['none'],
    homeEquipment: [],
    homeDaysPerWeek: 4,
    homeMinutes: 20,
    homeLevel: 'beginner',
    daysPerWeek: 3,
    sessionMinutes: 45,
    experience: 'beginner',
    split: 'full_body',
    gymGoal: 'general',
    homeGoal: 'maintain',
    foodAccess: 'enough',
    appetite: 'normal',
    fluidsBeforeMeals: 'no',
    dental: 'no',
    reasonForGain: 'health'
  };
}

export function journeyDashboardPath(type: JourneyType): string {
  return JOURNEY_META[type].dashboardPath;
}

export function journeyEyebrow(type: JourneyType): string {
  return JOURNEY_META[type].eyebrow;
}

export function reTriageActive(type: JourneyType, answers: JourneyAnswers): TriageResult {
  return triageFor(type, mergeProfileIntoTriage(answers, getJourneyProfile()));
}

export { calculateBmi };
