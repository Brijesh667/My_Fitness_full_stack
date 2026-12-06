import { z } from 'zod';
import { JOURNEY_TYPES, MEAL_SLOTS } from '../models/enums.js';
import { DAY_KEYS, isValidDateKey } from '../utils/dates.js';
import { MEAL_TYPES, UNITS } from '../models/dietSubSchemas.js';

const objectId = z.string().regex(/^[a-f0-9]{24}$/i, 'Invalid id');
const dateKey = z.string().refine(isValidDateKey, 'Use a valid date in YYYY-MM-DD format');

const itemSchema = z
  .object({
    name: z.string().trim().min(2, 'Item name must be 2–50 characters').max(50, 'Item name must be 2–50 characters'),
    quantity: z.coerce.number().min(0.1, 'Quantity must be at least 0.1').max(10000, 'Quantity must be at most 10000'),
    unit: z.enum(UNITS),
    calories: z.coerce.number().min(0, 'Calories cannot be negative').max(5000, 'Calories must be at most 5000'),
    proteinG: z.coerce.number().min(0).max(1000),
    carbsG: z.coerce.number().min(0).max(1000),
    fatG: z.coerce.number().min(0).max(1000)
  })
  .strict();

const timeSchema = z
  .string()
  .trim()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use HH:mm')
  .or(z.literal(''))
  .optional();

const dailyTargetsSchema = z
  .object({
    calories: z.coerce.number().min(800, 'Calories must be between 800 and 6000').max(6000, 'Calories must be between 800 and 6000'),
    proteinG: z.coerce.number().min(10, 'Protein must be between 10 and 500 g').max(500, 'Protein must be between 10 and 500 g'),
    carbsG: z.coerce.number().min(10, 'Carbs must be between 10 and 1000 g').max(1000, 'Carbs must be between 10 and 1000 g'),
    fatG: z.coerce.number().min(10, 'Fat must be between 10 and 400 g').max(400, 'Fat must be between 10 and 400 g')
  })
  .strict();

const citationSchema = z
  .object({
    source: z.string().trim().max(100),
    chunkId: z.string().trim().max(100)
  })
  .strict();

// ---------- v1 (legacy meal types) ----------
const planMealSchema = z
  .object({
    _id: objectId.optional(),
    type: z.enum(MEAL_TYPES),
    time: timeSchema,
    notes: z.string().trim().max(200, 'Notes must be at most 200 characters').optional(),
    items: z.array(itemSchema).max(15, 'A meal can have at most 15 items').default([])
  })
  .strict();

const planDaySchema = z
  .object({
    day: z.enum(DAY_KEYS),
    meals: z.array(planMealSchema).max(8, 'A day can have at most 8 meals').default([])
  })
  .strict();

const dietPlanV1Schema = z
  .object({
    name: z.string().trim().min(2, 'Name must be 2–40 characters').max(40, 'Name must be 2–40 characters'),
    goal: z.enum(['fat_loss', 'muscle_gain', 'weight_gain', 'maintain', 'strength']),
    dailyTargets: dailyTargetsSchema,
    days: z
      .array(planDaySchema)
      .min(1, 'Add at least one day')
      .max(7, 'A plan has at most 7 days')
      .refine((days) => new Set(days.map((day) => day.day)).size === days.length, 'Each day can appear once'),
    source: z.enum(['manual', 'ai']).default('manual'),
    citations: z.array(citationSchema).max(10).optional()
  })
  .strict();

const logMealSchema = z
  .object({
    _id: objectId.optional(),
    planMealId: objectId.nullable().optional(),
    type: z.enum(MEAL_TYPES),
    status: z.enum(['eaten', 'skipped', 'modified']).default('eaten'),
    items: z.array(itemSchema).max(15, 'A meal can have at most 15 items').default([])
  })
  .strict();

const dietLogV1Schema = z
  .object({
    meals: z.array(logMealSchema).max(8, 'A day can have at most 8 meals').default([])
  })
  .strict();

// ---------- v2 (4 slots + timestamped entries) ----------
const mealSplitSchema = z
  .object({
    morning: z.coerce.number().min(0).max(100),
    afternoon: z.coerce.number().min(0).max(100),
    evening: z.coerce.number().min(0).max(100),
    night: z.coerce.number().min(0).max(100)
  })
  .strict()
  .refine(
    (split) => Math.round(split.morning + split.afternoon + split.evening + split.night) === 100,
    'Meal split must total 100'
  );

const planSlotSchema = z
  .object({
    _id: objectId.optional(),
    type: z.enum(MEAL_SLOTS),
    timeWindow: z
      .object({
        start: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
        end: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/)
      })
      .strict()
      .optional(),
    notes: z.string().trim().max(200).optional(),
    items: z.array(itemSchema).max(15, 'A slot can have at most 15 items').default([])
  })
  .strict();

const planDayV2Schema = z
  .object({
    day: z.enum(DAY_KEYS),
    slots: z
      .array(planSlotSchema)
      .max(4, 'A day can have at most 4 slots')
      .refine((slots) => new Set(slots.map((slot) => slot.type)).size === slots.length, 'Each slot can appear once')
  })
  .strict();

const dietPlanV2Schema = z
  .object({
    name: z.string().trim().min(2).max(40),
    journeyType: z.enum(JOURNEY_TYPES),
    dailyTargets: dailyTargetsSchema,
    mealSplit: mealSplitSchema.optional(),
    days: z
      .array(planDayV2Schema)
      .min(1)
      .max(7)
      .refine((days) => new Set(days.map((day) => day.day)).size === days.length, 'Each day can appear once'),
    source: z.enum(['manual', 'ai']).default('manual'),
    citations: z.array(citationSchema).max(10).optional()
  })
  .strict();

const entrySchema = z
  .object({
    name: z.string().trim().min(2).max(50),
    quantity: z.coerce.number().min(0.1).max(10000),
    unit: z.enum(UNITS),
    calories: z.coerce.number().min(0).max(5000),
    proteinG: z.coerce.number().min(0).max(1000),
    carbsG: z.coerce.number().min(0).max(1000),
    fatG: z.coerce.number().min(0).max(1000),
    eatenAt: z
      .string()
      .datetime({ offset: true, message: 'Use an ISO timestamp' })
      .refine((value) => {
        const time = new Date(value).getTime();
        return Math.abs(time - Date.now()) <= 8 * 24 * 60 * 60 * 1000;
      }, 'Timestamp is outside the allowed window')
  })
  .strict();

const logSlotSchema = z
  .object({
    planSlotId: objectId.nullable().optional(),
    type: z.enum(MEAL_SLOTS),
    entries: z.array(entrySchema).max(50, 'A slot can have at most 50 entries').default([])
  })
  .strict();

const dietLogV2Schema = z
  .object({
    slots: z
      .array(logSlotSchema)
      .max(4, 'A day can have at most 4 slots')
      .refine((slots) => new Set(slots.map((slot) => slot.type)).size === slots.length, 'Each slot can appear once')
  })
  .strict();

export const dietPlanSchema = z.union([dietPlanV1Schema, dietPlanV2Schema]);
export const dietLogSchema = z.union([dietLogV1Schema, dietLogV2Schema]);

export const dietDateQuerySchema = z.object({ date: dateKey.optional() }).strict();

export const dietAnalyticsQuerySchema = z
  .object({ range: z.enum(['week', 'month']).default('week') })
  .strict();
