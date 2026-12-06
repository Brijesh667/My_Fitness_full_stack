import { z } from 'zod';
import { ACTIVITY_LEVELS, EQUIPMENT } from '../models/enums.js';

const optionalNumber = (min, max, message, integer = false) => {
  let schema = z.number({ invalid_type_error: message }).min(min, message).max(max, message);
  if (integer) schema = schema.int(message);
  return schema.nullable().optional();
};

const profileShape = {
  age: optionalNumber(13, 100, 'Age must be between 13 and 100', true),
  gender: z.enum(['male', 'female', 'other', 'prefer_not_to_say']).nullable().optional(),
  heightCm: optionalNumber(50, 260, 'Height must be between 50 and 260 cm'),
  weightKg: optionalNumber(20, 400, 'Weight must be between 20 and 400 kg'),
  goal: z
    .enum(['fat_loss', 'muscle_gain', 'weight_gain', 'maintain', 'strength'])
    .nullable()
    .optional(),
  experience: z.enum(['beginner', 'intermediate', 'advanced']).nullable().optional(),
  dietPreference: z.enum(['veg', 'non_veg', 'eggetarian', 'vegan']).nullable().optional(),
  allergies: z
    .array(z.string().trim().min(1, 'Allergy must be 1–30 characters').max(30, 'Allergy must be 1–30 characters'))
    .max(10, 'List at most 10 allergies')
    .nullable()
    .optional(),
  activityLevel: z.enum(ACTIVITY_LEVELS).nullable().optional(),
  injuries: z
    .array(z.string().trim().min(1, 'Injury must be 1–30 characters').max(30, 'Injury must be 1–30 characters'))
    .max(10, 'List at most 10 injuries')
    .nullable()
    .optional(),
  medicalConditions: z
    .array(z.string().trim().min(1, 'Condition must be 1–30 characters').max(30, 'Condition must be 1–30 characters'))
    .max(10, 'List at most 10 conditions')
    .nullable()
    .optional(),
  equipment: z.array(z.enum(EQUIPMENT)).max(6, 'Choose at most 6 equipment types').nullable().optional(),
  workoutDaysPerWeek: optionalNumber(1, 7, 'Workout days must be between 1 and 7', true)
};

export const updateProfileSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, 'Name must be 2–30 characters')
      .max(30, 'Name must be 2–30 characters')
      .optional(),
    profile: z.object(profileShape).strict().optional()
  })
  .strict();
