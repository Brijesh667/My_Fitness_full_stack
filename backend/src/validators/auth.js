import { z } from 'zod';
import { GENDERS } from '../models/enums.js';

const password = z
  .string({ required_error: 'Password is required' })
  .min(8, 'Password must be at least 8 characters')
  .max(64, 'Password must be at most 64 characters')
  .regex(/[A-Za-z]/, 'Password must include a letter')
  .regex(/[0-9]/, 'Password must include a number');

const email = z
  .string()
  .trim()
  .toLowerCase()
  .email('Enter a valid email')
  .max(100, 'Email must be at most 100 characters');

const phone = z
  .string()
  .trim()
  .regex(/^\+?[0-9][0-9\s-]{7,14}$/, 'Enter a valid mobile number')
  .max(20, 'Mobile number is too long');

export const signupSchema = z
  .object({
    name: z
      .string({ required_error: 'Name is required' })
      .trim()
      .min(2, 'Name must be 2–30 characters')
      .max(30, 'Name must be 2–30 characters'),
    gender: z.enum(GENDERS).default('prefer_not_to_say'),
    email: email.optional(),
    phone: phone.optional(),
    password
  })
  .strict()
  .superRefine((value, ctx) => {
    if (!value.email && !value.phone) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['identifier'],
        message: 'Enter an email or mobile number'
      });
    }
  });

export const loginSchema = z
  .object({
    identifier: z.string().trim().min(1).max(100).optional(),
    email: email.optional(),
    password: z.string({ required_error: 'Password is required' }).min(1, 'Password is required')
  })
  .strict()
  .superRefine((value, ctx) => {
    if (!value.identifier && !value.email) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['identifier'],
        message: 'Enter your email or mobile number'
      });
    }
  });
