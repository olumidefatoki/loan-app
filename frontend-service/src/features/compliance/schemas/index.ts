import { z } from 'zod'
import { isUuid } from '../../../utils/ids'
import { containsIdentityNumber } from '../rules'
import { DECISIONS, RISK_CLASSIFICATIONS } from '../types'

function narrative(label: string, max: number) {
  return z
    .string()
    .trim()
    .min(5, `${label} needs at least 5 characters`)
    .max(max, `Use ${max} characters or fewer`)
    .refine((value) => !containsIdentityNumber(value), 'Do not enter a BVN, NIN, or other identity number')
}

export const noteSchema = z.object({
  note: narrative('The note', 2000),
})

export type NoteValues = z.infer<typeof noteSchema>

export const reasonSchema = z.object({
  reason: narrative('The reason', 2000),
})

export type ReasonValues = z.infer<typeof reasonSchema>

export const assignSchema = z.object({
  assigneeId: z
    .string()
    .trim()
    .refine((value) => isUuid(value), 'Enter the officer id'),
})

export type AssignValues = z.infer<typeof assignSchema>

export const resolveSchema = z.object({
  decision: z.enum(DECISIONS, { error: 'Choose cleared or rejected' }),
  reason: narrative('The reason', 2000),
  riskClassification: z.union([z.literal(''), z.enum(RISK_CLASSIFICATIONS)]),
})

export type ResolveValues = z.infer<typeof resolveSchema>
