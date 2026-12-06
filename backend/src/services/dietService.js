import { DietLog } from '../models/DietLog.js';
import { DietPlan } from '../models/DietPlan.js';
import { Journey } from '../models/Journey.js';
import { JOURNEY_TO_DIET_GOAL, SLOT_WINDOWS } from '../models/enums.js';
import {
  normaliseItem,
  roundTotals,
  sumEntries,
  sumItems,
  zeroTotals
} from '../models/dietSubSchemas.js';
import { DAY_KEYS, addDays, dayKeyFromDateKey, todayKey } from '../utils/dates.js';
import { conflict } from '../utils/appError.js';

export function serialiseDiet(document) {
  if (!document) return null;
  const data = document.toObject ? document.toObject() : { ...document };
  delete data.__v;
  delete data.user;
  return data;
}

function normalisePlanV1(input) {
  const byDay = new Map(input.days.map((day) => [day.day, day]));

  const days = DAY_KEYS.map((day) => {
    const source = byDay.get(day);
    return {
      day,
      meals: (source?.meals ?? []).map((meal) => ({
        ...(meal._id ? { _id: meal._id } : {}),
        type: meal.type,
        ...(meal.time ? { time: meal.time } : {}),
        ...(meal.notes ? { notes: meal.notes } : {}),
        items: (meal.items ?? []).map(normaliseItem)
      }))
    };
  });

  return {
    name: input.name,
    goal: input.goal,
    dailyTargets: input.dailyTargets,
    days,
    source: input.source ?? 'manual',
    citations: input.citations ?? []
  };
}

function normalisePlanV2(input) {
  const byDay = new Map(input.days.map((day) => [day.day, day]));
  const journeyType = input.journeyType;

  const days = DAY_KEYS.map((day) => {
    const source = byDay.get(day);
    return {
      day,
      meals: [],
      slots: (source?.slots ?? []).map((slot) => ({
        ...(slot._id ? { _id: slot._id } : {}),
        type: slot.type,
        timeWindow: slot.timeWindow ?? SLOT_WINDOWS[slot.type],
        ...(slot.notes ? { notes: slot.notes } : {}),
        items: (slot.items ?? []).map(normaliseItem)
      }))
    };
  });

  return {
    name: input.name,
    goal: JOURNEY_TO_DIET_GOAL[journeyType] ?? 'maintain',
    journeyType,
    dailyTargets: input.dailyTargets,
    mealSplit: input.mealSplit ?? { morning: 25, afternoon: 35, evening: 30, night: 10 },
    days,
    source: input.source ?? 'manual',
    citations: input.citations ?? []
  };
}

export async function getDietPlan(user) {
  return DietPlan.findOne({ user: user._id });
}

function isPlanV2(input) {
  return Boolean(input.journeyType) || Array.isArray(input.days?.[0]?.slots);
}

export async function createDietPlan(user, input) {
  const existing = await DietPlan.findOne({ user: user._id });
  if (existing) throw conflict('PLAN_EXISTS', 'You already have a diet plan. Replace it instead.');
  const normalised = isPlanV2(input) ? normalisePlanV2(input) : normalisePlanV1(input);
  return DietPlan.create({ user: user._id, ...normalised });
}

export async function upsertDietPlan(user, input) {
  const normalised = isPlanV2(input) ? normalisePlanV2(input) : normalisePlanV1(input);
  return DietPlan.findOneAndUpdate(
    { user: user._id },
    { $set: normalised },
    { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
  );
}

async function balanceFor(user, date, totals) {
  const journey = await Journey.findOne({
    user: user._id,
    status: 'active'
  })
    .sort({ createdAt: -1 })
    .lean();
  const plan = await DietPlan.findOne({ user: user._id }).lean();
  const target = journey?.targets?.calories ?? plan?.dailyTargets?.calories ?? 0;
  return {
    eaten: totals.calories,
    target,
    diff: totals.calories - target,
    pct: target > 0 ? Math.round((totals.calories / target) * 100) : 0
  };
}

export async function getDietLog(user, date) {
  const log = await DietLog.findOne({ user: user._id, date });
  if (log) {
    const serialised = serialiseDiet(log);
    serialised.balance = await balanceFor(user, date, log.totals ?? zeroTotals());
    return { log: serialised, exists: true };
  }
  const totals = zeroTotals();
  return {
    log: {
      date,
      meals: [],
      slots: [],
      totals,
      balance: await balanceFor(user, date, totals),
      adherencePct: 0
    },
    exists: false
  };
}

function normaliseLogMeals(meals) {
  return meals.map((meal) => {
    const items = (meal.items ?? []).map(normaliseItem);
    return {
      ...(meal._id ? { _id: meal._id } : {}),
      planMealId: meal.planMealId ?? null,
      type: meal.type,
      status: meal.status ?? 'eaten',
      items,
      totals: roundTotals(meal.status === 'skipped' ? zeroTotals() : sumItems(items))
    };
  });
}

function normaliseLogSlots(slots) {
  return slots.map((slot) => {
    const entries = (slot.entries ?? [])
      .map((entry) => ({
        ...normaliseItem(entry),
        eatenAt: new Date(entry.eatenAt)
      }))
      .sort((a, b) => a.eatenAt.getTime() - b.eatenAt.getTime());
    return {
      planSlotId: slot.planSlotId ?? null,
      type: slot.type,
      entries,
      totals: roundTotals(sumEntries(entries))
    };
  });
}

function totalOfMeals(meals) {
  const totals = meals.reduce(
    (sum, meal) => ({
      calories: sum.calories + meal.totals.calories,
      proteinG: sum.proteinG + meal.totals.proteinG,
      carbsG: sum.carbsG + meal.totals.carbsG,
      fatG: sum.fatG + meal.totals.fatG
    }),
    zeroTotals()
  );
  return roundTotals(totals);
}

async function adherenceForV1(user, date, meals, plan) {
  const dayKey = dayKeyFromDateKey(date);
  const planDay = plan?.days.find((day) => day.day === dayKey);
  const plannedIds = new Set((planDay?.meals ?? []).map((meal) => meal._id.toString()));
  if (plannedIds.size === 0) return 0;
  const eaten = meals.filter(
    (meal) => meal.planMealId && plannedIds.has(meal.planMealId.toString()) && meal.status !== 'skipped'
  ).length;
  return Math.min(100, Math.round((eaten / plannedIds.size) * 100));
}

async function adherenceForV2(user, date, slots, plan) {
  const dayKey = dayKeyFromDateKey(date);
  const planDay = plan?.days.find((day) => day.day === dayKey);
  const plannedSlots = planDay?.slots ?? [];
  if (plannedSlots.length) {
    const plannedIds = new Set(plannedSlots.map((slot) => slot._id.toString()));
    const filled = slots.filter(
      (slot) => slot.planSlotId && plannedIds.has(slot.planSlotId.toString()) && slot.entries.length > 0
    ).length;
    return Math.min(100, Math.round((filled / plannedSlots.length) * 100));
  }
  return Math.min(100, Math.round((slots.filter((slot) => slot.entries.length > 0).length / 4) * 100));
}

export async function saveDietLog(user, date, input) {
  const isV2 = Array.isArray(input.slots);
  const plan = await DietPlan.findOne({ user: user._id });

  if (isV2) {
    const slots = normaliseLogSlots(input.slots);
    const totals = roundTotals(
      slots.reduce(
        (sum, slot) => ({
          calories: sum.calories + slot.totals.calories,
          proteinG: sum.proteinG + slot.totals.proteinG,
          carbsG: sum.carbsG + slot.totals.carbsG,
          fatG: sum.fatG + slot.totals.fatG
        }),
        zeroTotals()
      )
    );
    const adherencePct = await adherenceForV2(user, date, slots, plan);
    const log = await DietLog.findOneAndUpdate(
      { user: user._id, date },
      { $set: { slots, totals, adherencePct } },
      { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
    );
    const serialised = serialiseDiet(log);
    serialised.balance = await balanceFor(user, date, totals);
    return serialised;
  }

  const meals = normaliseLogMeals(input.meals ?? []);
  const totals = totalOfMeals(meals);
  const adherencePct = await adherenceForV1(user, date, meals, plan);
  const log = await DietLog.findOneAndUpdate(
    { user: user._id, date },
    { $set: { meals, totals, adherencePct } },
    { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
  );
  const serialised = serialiseDiet(log);
  serialised.balance = await balanceFor(user, date, totals);
  return serialised;
}

export async function getDietAnalytics(user, range) {
  const to = todayKey();
  const from = range === 'month' ? addDays(to, -29) : addDays(to, -6);

  const [plan, logs] = await Promise.all([
    DietPlan.findOne({ user: user._id }),
    DietLog.find({ user: user._id, date: { $gte: from, $lte: to } })
  ]);

  const count = logs.length;
  const average = (pick) =>
    count === 0 ? 0 : Math.round(logs.reduce((sum, log) => sum + pick(log), 0) / count);

  return {
    range: { from, to, label: range },
    daysLogged: count,
    avgCalories: average((log) => log.totals.calories),
    avgProteinG: average((log) => log.totals.proteinG),
    avgCarbsG: average((log) => log.totals.carbsG),
    avgFatG: average((log) => log.totals.fatG),
    adherencePct:
      count === 0 ? 0 : Math.round(logs.reduce((sum, log) => sum + log.adherencePct, 0) / count),
    dailyTargets: plan ? plan.dailyTargets : null
  };
}
