import { DailyStat } from '../models/DailyStat.js';
import { addDays, todayKey } from '../utils/dates.js';

export function serialiseStat(stat) {
  if (!stat) return null;
  return {
    date: stat.date,
    steps: stat.steps ?? 0,
    ...(stat.weightKg !== undefined ? { weightKg: stat.weightKg } : {})
  };
}

export async function upsertSteps(user, date, steps) {
  const stat = await DailyStat.findOneAndUpdate(
    { user: user._id, date },
    { $set: { steps }, $setOnInsert: { user: user._id, date } },
    { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
  );
  return serialiseStat(stat);
}

export async function upsertWeight(user, date, weightKg) {
  const stat = await DailyStat.findOneAndUpdate(
    { user: user._id, date },
    { $set: { weightKg }, $setOnInsert: { user: user._id, date } },
    { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
  );
  return serialiseStat(stat);
}

export async function getStats(user, { from, to } = {}) {
  const end = to ?? todayKey();
  const start = from ?? addDays(end, -30);
  const stats = await DailyStat.find({ user: user._id, date: { $gte: start, $lte: end } })
    .sort({ date: 1 })
    .lean();

  return {
    from: start,
    to: end,
    steps: stats.map((stat) => ({ date: stat.date, steps: stat.steps ?? 0 })),
    weights: stats
      .filter((stat) => stat.weightKg !== undefined)
      .map((stat) => ({ date: stat.date, weightKg: stat.weightKg }))
  };
}
