import { z } from 'zod';

const email = z.string().trim().toLowerCase().email('Enter a valid email').max(100, 'Email is too long').optional();
const phone = z
  .string()
  .trim()
  .regex(/^\+?[0-9][0-9\s-]{7,14}$/, 'Enter a valid mobile number')
  .optional();

export const signupSchema = z
  .object({
    name: z.string().trim().min(2, 'Name must be 2–30 characters').max(30, 'Name must be 2–30 characters'),
    gender: z.enum(['male', 'female', 'other', 'prefer_not_to_say']),
    email,
    phone,
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .max(64, 'Password must be at most 64 characters')
      .regex(/[A-Za-z]/, 'Include at least one letter')
      .regex(/[0-9]/, 'Include at least one number')
  })
  .refine((value) => Boolean(value.email || value.phone), {
    path: ['email'],
    message: 'Email ya mobile number me se ek do'
  });

export type SignupValues = z.infer<typeof signupSchema>;

export const loginSchema = z.object({
  identifier: z.string().trim().min(1, 'Email ya mobile number do'),
  password: z.string().min(1, 'Password is required')
});

export type LoginValues = z.infer<typeof loginSchema>;
