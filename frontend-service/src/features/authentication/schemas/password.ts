import { z } from 'zod'

export const passwordSchema = z
  .string()
  .min(12, 'Password must be between 12 and 128 characters')
  .max(128, 'Password must be between 12 and 128 characters')
  .refine((value) => /[A-Z]/.test(value), 'Password must contain an uppercase letter')
  .refine((value) => /[a-z]/.test(value), 'Password must contain a lowercase letter')
  .refine((value) => /\d/.test(value), 'Password must contain a digit')
  .refine((value) => /[^A-Za-z0-9]/.test(value), 'Password must contain a symbol')

export const emailSchema = z
  .string()
  .trim()
  .min(1, 'Enter your email address')
  .max(255, 'Enter a valid email address')
  .refine((value) => z.email().safeParse(value).success, 'Enter a valid email address')

export const phoneSchema = z
  .string()
  .regex(/^\+[1-9]\d{7,14}$/, 'Use the international format, for example +2348012345678')
