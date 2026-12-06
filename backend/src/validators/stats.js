import { z } from 'zod';
import { addDays, isValidDateKey, todayKey } from '../utils/dates.js';

const dateKey = z.string().refine(isValidDateKey, 'Use a valid date in YYYY-MM-DD format');

const recentDate = dateKey.refine((value) => value >= addDays(todayKey(), -30) && value <= addDays(todayKey(), 1), 'Date is outside the allowed window');
const pastDate = dateKey.refine((value) => value <= todayKey(), 'Weight date cannot be in the future');

export const stepsSchema = z
  .object({
    date: recentDate,
    steps: z.coerce.number().int().min(0).max(100000)
  })
  .strict();

export const weightSchema = z
  .object({
    date: pastDate,
    weightKg: z.coerce.number().min(20).max(400)
  })
  .strict();

export const statsRangeSchema = z
  .object({
    from: dateKey.optional(),
    to: dateKey.optional()
  })
  .strict();
