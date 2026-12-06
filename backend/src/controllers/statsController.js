import { asyncHandler } from '../utils/asyncHandler.js';
import { getStats, upsertSteps, upsertWeight } from '../services/statsService.js';

export const stepsHandler = asyncHandler(async (req, res) => {
  const stat = await upsertSteps(req.user, req.body.date, req.body.steps);
  res.json({ success: true, data: { stat } });
});

export const weightHandler = asyncHandler(async (req, res) => {
  const stat = await upsertWeight(req.user, req.body.date, req.body.weightKg);
  res.json({ success: true, data: { stat } });
});

export const rangeHandler = asyncHandler(async (req, res) => {
  const data = await getStats(req.user, req.query);
  res.json({ success: true, data });
});
