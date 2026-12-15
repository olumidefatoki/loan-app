import { z } from 'zod'
import { looksSecretKey } from '../../../utils/sensitive'
import { TEMPLATE_CHANNELS, TEMPLATE_EVENTS, VALUE_TYPES } from '../types'

const CODE = /^[A-Za-z0-9][A-Za-z0-9_-]{1,31}$/
const FLAG = /^[a-z0-9][a-z0-9._-]{0,98}$/
const PLACEHOLDER = /\{\{\s*([A-Za-z0-9_]+)\s*}}/g

export const branchSchema = z.object({
  code: z.string().trim().regex(CODE, 'Use 2 to 32 letters, numbers, hyphens, or underscores'),
  name: z.string().trim().min(1, 'Name is required').max(255),
  addressLine: z.string().trim().max(500),
  city: z.string().trim().max(120),
  state: z.string().trim().max(120),
  countryCode: z.string().trim().regex(/^[A-Za-z]{2}$/, 'Use a two-letter country code'),
  phoneNumber: z.string().trim().max(32),
  email: z
    .string()
    .trim()
    .max(255)
    .refine((value) => value.length === 0 || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value), 'Enter a valid email'),
  status: z.enum(['ACTIVE', 'INACTIVE']),
})

export type BranchValues = z.infer<typeof branchSchema>

export const configSchema = z.object({
  configKey: z
    .string()
    .trim()
    .min(1, 'Key is required')
    .max(150)
    .refine((value) => !value.startsWith('.') && !value.endsWith('.') && !looksSecretKey(value), 'Passwords, tokens, and identity numbers cannot be stored'),
  configValue: z.string().max(4000),
  valueType: z.enum(VALUE_TYPES),
  description: z.string().trim().max(500),
  sensitive: z.boolean(),
})

export type ConfigValues = z.infer<typeof configSchema>

export const reasonSchema = z.object({
  reason: z.string().trim().min(1, 'A reason is required').max(500),
})

export type ReasonValues = z.infer<typeof reasonSchema>

export const flagSchema = z.object({
  flagKey: z
    .string()
    .trim()
    .regex(FLAG, 'Use a lowercase flag key')
    .refine((value) => !looksSecretKey(value), 'This flag key cannot be stored'),
  enabled: z.boolean(),
  description: z.string().trim().max(500),
  sensitive: z.boolean(),
})

export type FlagValues = z.infer<typeof flagSchema>

export const calendarSchema = z.object({
  code: z.string().trim().regex(CODE, 'Use 2 to 32 letters, numbers, hyphens, or underscores'),
  name: z.string().trim().min(1, 'Name is required').max(128),
  timezone: z.string().trim().min(1, 'Timezone is required').max(64),
  weekendDays: z.string().trim().min(1, 'Weekend days are required').max(64),
  active: z.boolean(),
})

export type CalendarValues = z.infer<typeof calendarSchema>

export const holidaySchema = z.object({
  holidayDate: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, 'Choose the holiday date'),
  name: z.string().trim().min(1, 'Name is required').max(128),
})

export type HolidayValues = z.infer<typeof holidaySchema>

export const templateSchema = z.object({
  eventType: z.enum(TEMPLATE_EVENTS),
  channel: z.enum(TEMPLATE_CHANNELS),
  locale: z.string().trim().max(16),
  subject: z.string().trim().max(255),
  body: z
    .string()
    .trim()
    .min(1, 'Body is required')
    .max(4000)
    .refine((value) => {
      PLACEHOLDER.lastIndex = 0
      for (const match of value.matchAll(PLACEHOLDER)) {
        if (looksSecretKey(match[1] ?? '')) {
          return false
        }
      }
      return true
    }, 'Templates cannot include secrets or identity numbers'),
})

export type TemplateValues = z.infer<typeof templateSchema>
