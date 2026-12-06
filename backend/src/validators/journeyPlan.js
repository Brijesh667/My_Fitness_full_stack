import { z } from 'zod';
import { MUSCLES } from '../models/User.js';
import { DAY_KEYS } from '../utils/dates.js';
import { MEAL_SLOTS } from '../models/enums.js';
import { UNITS } from '../models/dietSubSchemas.js';

const itemSchema = z
  .object({
    name: z.string().trim().min(2).max(50),
    quantity: z.coerce.number().min(0.1).max(10000),
    unit: z.enum(UNITS),
    calories: z.coerce.number().min(0).max(5000),
    proteinG: z.coerce.number().min(0).max(1000),
    carbsG: z.coerce.number().min(0).max(1000),
    fatG: z.coerce.number().min(0).max(1000)
  })
  .strict();

const slotSchema = z
  .object({
    type: z.enum(MEAL_SLOTS),
    time: z
      .string()
      .trim()
      .regex(/^([01]\d|2[0-3]):[0-5]\d$/)
      .optional(),
    notes: z.string().trim().max(200).optional(),
    items: z.array(itemSchema).min(1).max(15)
  })
  .strict();

const dietDaySchema = z
  .object({
    day: z.enum(DAY_KEYS),
    slots: z
      .array(slotSchema)
      .min(1)
      .max(4)
      .refine((slots) => new Set(slots.map((slot) => slot.type)).size === slots.length, 'Each slot once')
  })
  .strict();

const workoutExerciseSchema = z
  .object({
    name: z.string().trim().min(2).max(50),
    targetMuscle: z.enum(MUSCLES),
    sets: z.coerce.number().int().min(1).max(10),
    reps: z.coerce.number().int().min(1).max(1000),
    tag: z.enum(['normal', 'failure']).default('normal')
  })
  .strict();

const workoutDaySchema = z
  .object({
    day: z.enum(DAY_KEYS),
    focus: z.string().trim().min(1).max(60),
    isRest: z.boolean(),
    exercises: z.array(workoutExerciseSchema).max(12),
    note: z.string().trim().max(200).optional()
  })
  .strict();

const citationSchema = z
  .object({
    source: z.string().trim().max(100),
    chunkId: z.string().trim().max(100)
  })
  .strict();

export const journeyPlanResponseSchema = z
  .object({
    summary: z.string().trim().min(1).max(300),
    assumptions: z.array(z.string().trim().max(200)).max(10).default([]),
    dailyTargets: z
      .object({
        calories: z.coerce.number().min(1200).max(6000),
        proteinG: z.coerce.number().min(30).max(400),
        carbsG: z.coerce.number().min(50).max(900),
        fatG: z.coerce.number().min(30).max(300)
      })
      .strict(),
    mealSplit: z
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
      ),
    stepsTarget: z.coerce.number().int().min(3000).max(20000),
    weeklyWorkoutDays: z.coerce.number().int().min(1).max(7),
    dietPlan: z
      .object({
        days: z
          .array(dietDaySchema)
          .length(7)
          .refine((days) => new Set(days.map((day) => day.day)).size === 7, 'Each weekday once')
      })
      .strict(),
    workoutPlan: z
      .object({
        days: z
          .array(workoutDaySchema)
          .length(7)
          .refine((days) => new Set(days.map((day) => day.day)).size === 7, 'Each weekday once')
      })
      .strict(),
    citations: z.array(citationSchema).max(10).default([]),
    warnings: z.array(z.string().trim().max(200)).max(10).default([]),
    disclaimer: z.string().trim().max(500).default('')
  })
  .strict();

export { itemSchema, workoutExerciseSchema };
