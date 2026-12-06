import { DietLog } from '../models/DietLog.js';
import { DietPlan } from '../models/DietPlan.js';
import { Journey } from '../models/Journey.js';
import { DailyStat } from '../models/DailyStat.js';
import { WorkoutSession } from '../models/WorkoutSession.js';
import { WeeklyPlan } from '../models/WeeklyPlan.js';
import { addDays, eachDate, startOfWeek, todayKey } from '../utils/dates.js';
import { dietHealthFor } from './dietHealthService.js';
import { getLlmProvider } from '../llm/index.js';
import { getVectorStore } from '../rag/store.js';
import { env } from '../config/env.js';

function dayName(date) {
  return new Date(`${date}T12:00:00`).toLocaleDateString('en-US', { weekday: 'long' });
}

function messageFor(journeyType, delta) {
  if (journeyType === 'weight_loss') {
    return delta < 0
      ? `On track — is week ${Math.abs(delta).toFixed(1)} kg down.`
      : 'Weight goal ke opposite gaya hai — diet aur steps review karo.';
  }
  if (journeyType === 'weight_gain') {
    return delta > 0
      ? `On track — is week ${delta.toFixed(1)} kg up.`
      : 'Weight goal ke opposite gaya hai — calories/protein check karo.';
  }
  return 'Maintain journey — weight stable rakhna target hai.';
}

export async function getWeeklyProgress(user, anchor = todayKey()) {
  const from = startOfWeek(anchor);
  const to = addDays(from, 6);
  const [journey, dietPlan, logs, stats, sessions, weeklyPlan] = await Promise.all([
    Journey.findOne({ user: user._id, status: 'active' }).sort({ createdAt: -1 }).lean(),
    DietPlan.findOne({ user: user._id }).lean(),
    DietLog.find({ user: user._id, date: { $gte: from, $lte: to } }).lean(),
    DailyStat.find({ user: user._id, date: { $gte: from, $lte: to } }).sort({ date: 1 }).lean(),
    WorkoutSession.find({ user: user._id, date: { $gte: from, $lte: to } }).lean(),
    WeeklyPlan.findOne({ user: user._id }).lean()
  ]);

  const target = journey?.targets?.calories ?? dietPlan?.dailyTargets?.calories ?? 0;
  const weightKg = journey?.inputs?.currentWeightKg ?? user.profile?.weightKg;
  const logByDate = new Map(logs.map((log) => [log.date, log]));
  const statByDate = new Map(stats.map((stat) => [stat.date, stat]));

  const days = eachDate(from, to).map((date) => {
    const log = logByDate.get(date);
    const slots = log?.slots ?? [];
    const filledSlots = slots.filter((slot) => (slot.entries ?? []).length > 0).length;
    const uniqueSlots = new Set(
      slots.filter((slot) => (slot.entries ?? []).length > 0).map((slot) => slot.type)
    ).size;
    const eaten = log?.totals?.calories ?? 0;
    return {
      date,
      day: dayName(date),
      logged: Boolean(log),
      eaten,
      target,
      diff: eaten - target,
      proteinG: log?.totals?.proteinG ?? 0,
      filledSlots,
      uniqueSlots,
      steps: statByDate.get(date)?.steps ?? 0,
      weightKg: statByDate.get(date)?.weightKg
    };
  });

  const loggedDays = days.filter((day) => day.logged);
  const totalEaten = loggedDays.reduce((sum, day) => sum + day.eaten, 0);
  const totalTarget = loggedDays.length * target;
  const totalDiff = totalEaten - totalTarget;
  const stepsAvg = days.length
    ? Math.round(days.reduce((sum, day) => sum + day.steps, 0) / days.length)
    : 0;
  const plannedDays = (weeklyPlan?.days ?? []).filter((day) => (day.muscles ?? []).length > 0).length;
  const doneDays = sessions.filter((session) => session.status === 'completed' && session.completedSets > 0).length;
  const weightEntries = days.filter((day) => day.weightKg !== undefined).map((day) => ({
    date: day.date,
    weightKg: day.weightKg
  }));
  const weightStart = weightEntries[0]?.weightKg ?? null;
  const weightEnd = weightEntries.at(-1)?.weightKg ?? null;
  const weightDelta =
    weightStart !== null && weightEnd !== null ? Math.round((weightEnd - weightStart) * 10) / 10 : null;
  const directionOk =
    journey?.type === 'weight_loss'
      ? weightDelta === null
        ? null
        : weightDelta < 0
      : journey?.type === 'weight_gain'
        ? weightDelta === null
          ? null
          : weightDelta > 0
        : null;

  const health = dietHealthFor({ days, weightKg });

  return {
    range: { from, to },
    journey: journey
      ? {
          type: journey.type,
          status: journey.status,
          targetWeightKg: journey.inputs?.targetWeightKg ?? null
        }
      : null,
    calories: {
      days: days.map((day) => ({ date: day.date, eaten: day.eaten, target: day.target, diff: day.diff })),
      totalEaten,
      totalTarget,
      totalDiff,
      avgPct: totalTarget > 0 ? Math.round((totalEaten / totalTarget) * 100) : 0
    },
    steps: {
      days: days.map((day) => ({ date: day.date, steps: day.steps })),
      avg: stepsAvg,
      target: journey?.targets?.stepsTarget ?? 8000,
      daysHit: days.filter((day) => day.steps >= (journey?.targets?.stepsTarget ?? 8000)).length
    },
    workouts: {
      plannedDays,
      doneDays,
      consistencyPct: plannedDays > 0 ? Math.round((doneDays / plannedDays) * 100) : 0,
      setsCompleted: sessions.reduce((sum, session) => sum + (session.completedSets ?? 0), 0),
      setsPlanned: sessions.reduce((sum, session) => sum + (session.plannedSets ?? 0), 0)
    },
    weight: {
      entries: weightEntries,
      start: weightStart,
      end: weightEnd,
      delta: weightDelta,
      directionOk,
      message:
        weightDelta === null
          ? 'Weigh-in add karo taaki trend dikh sake.'
          : messageFor(journey?.type, weightDelta)
    },
    dietHealth: health,
    suggestions: []
  };
}

export async function getProgressSuggestions(user, anchor = todayKey()) {
  const progress = await getWeeklyProgress(user, anchor);
  const suggestions = [];

  if (progress.dietHealth.issues.length) {
    progress.dietHealth.issues.slice(0, 3).forEach((issue, index) => {
      suggestions.push({ id: `diet-${index}`, text: issue, citation: null });
    });
  }

  if (progress.steps.avg < progress.steps.target) {
    suggestions.push({
      id: 'steps',
      text: `Average steps ${progress.steps.avg} hain, target ${progress.steps.target} — roz 15–20 min walk add karo.`,
      citation: null
    });
  }

  if (progress.workouts.plannedDays > progress.workouts.doneDays) {
    suggestions.push({
      id: 'workout',
      text: `Is week ${progress.workouts.plannedDays - progress.workouts.doneDays} planned workout baaki hain.`,
      citation: null
    });
  }

  if (progress.weight.directionOk === false) {
    suggestions.push({
      id: 'weight',
      text: 'Weight goal ke opposite ja raha hai — portion size aur daily steps check karo.',
      citation: null
    });
  }

  if (suggestions.length === 0) {
    suggestions.push({ id: 'ontrack', text: 'Is week aap on track ho — consistency maintain rakho.', citation: null });
  }

  // Attach a retrieved guideline source when available. The text stays rule-based,
  // but the citation makes the suggestion traceable to the knowledge base.
  try {
    const provider = getLlmProvider();
    const store = getVectorStore();
    const embedding = await provider.embed([`nutrition ${progress.dietHealth.issues.join(' ')}`]);
    const matches = await store.search(embedding[0] ?? [], 1);
    if (matches[0] && matches[0].score >= env.RAG_MIN_SCORE) {
      suggestions[0].citation = {
        source: matches[0].sourceName ?? 'knowledge base',
        chunkId: matches[0].id
      };
    }
  } catch {
    // suggestions are advisory; never fail the request
  }

  return { range: progress.range, suggestions: suggestions.slice(0, 5) };
}
