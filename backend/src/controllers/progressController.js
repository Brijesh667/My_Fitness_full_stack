import { asyncHandler } from '../utils/asyncHandler.js';
import { getProgressSuggestions, getWeeklyProgress } from '../services/progressService.js';
import { todayKey } from '../utils/dates.js';

export const weekHandler = asyncHandler(async (req, res) => {
  const data = await getWeeklyProgress(req.user, req.query.date ?? todayKey());
  res.json({ success: true, data });
});

export const suggestionsHandler = asyncHandler(async (req, res) => {
  const data = await getProgressSuggestions(req.user, req.body.date ?? todayKey());
  res.json({ success: true, data });
});
