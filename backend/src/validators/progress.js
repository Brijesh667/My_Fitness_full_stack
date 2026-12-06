import { z } from 'zod';
import { isValidDateKey } from '../utils/dates.js';

const dateKey = z.string().refine(isValidDateKey, 'Use a valid date in YYYY-MM-DD format');

export const progressQuerySchema = z.object({ date: dateKey.optional() }).strict();
export const progressSuggestionsSchema = z.object({ date: dateKey.optional() }).strict();
