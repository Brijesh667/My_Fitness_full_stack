import { z } from 'zod';
import { ACTIVITY_LEVELS, EQUIPMENT, GYM_GOALS, MAINTAIN_FOCUS, WEEKLY_PACES } from '../models/enums.js';

const optionalInjuries = z
  .array(z.string().trim().min(1).max(30))
  .max(10)
  .optional();

const weightJourney = z
  .object({
    type: z.literal('weight_loss'),
    currentWeightKg: z.coerce.number().min(20).max(400),
    targetWeightKg: z.coerce.number().min(20).max(400),
    weeklyPace: z.enum(Object.keys(WEEKLY_PACES)),
    activityLevel: z.enum(ACTIVITY_LEVELS).optional(),
    injuries: optionalInjuries
  })
  .strict();

const gainJourney = z
  .object({
    type: z.literal('weight_gain'),
    currentWeightKg: z.coerce.number().min(20).max(400),
    targetWeightKg: z.coerce.number().min(20).max(400),
    activityLevel: z.enum(ACTIVITY_LEVELS).optional(),
    injuries: optionalInjuries
  })
  .strict();

const gymJourney = z
  .object({
    type: z.literal('gym'),
    goal: z.enum(GYM_GOALS),
    workoutDaysPerWeek: z.coerce.number().int().min(2).max(6),
    equipment: z.array(z.enum(EQUIPMENT)).min(1).max(6),
    injuries: optionalInjuries
  })
  .strict();

const maintainJourney = z
  .object({
    type: z.literal('maintain_fitness'),
    focus: z.enum(MAINTAIN_FOCUS),
    activityLevel: z.enum(ACTIVITY_LEVELS).optional(),
    injuries: optionalInjuries
  })
  .strict();

export const journeyInputSchema = z.discriminatedUnion('type', [
  weightJourney,
  gainJourney,
  gymJourney,
  maintainJourney
]);
