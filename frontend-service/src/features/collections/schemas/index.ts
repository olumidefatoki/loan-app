import { z } from 'zod'
import { isUuid } from '../../../utils/ids'
import { containsIdentityNumber, needsTenure } from '../workflow'
import {
  ACTIVITY_TYPES,
  CLOSURE_OUTCOMES,
  CONTACT_CHANNELS,
  HOLIDAY_RULES,
  REPAYMENT_FREQUENCIES,
  RESTRUCTURING_TYPES,
} from '../types'

const DATE = /^\d{4}-\d{2}-\d{2}$/
const INTEGER = /^(?:0|[1-9]\d*)$/
const MONEY = /^(?!0+(?:\.0+)?$)\d+(?:\.\d{1,6})?$/
const RATE = /^\d+(?:\.\d{1,6})?$/

function cleanText(max: number, label: string) {
  return z
    .string()
    .trim()
    .min(1, `${label} is required`)
    .max(max, 'Use 500 characters or fewer')
    .refine((value) => !containsIdentityNumber(value), 'Do not enter a BVN, NIN, or other identity number')
}

export const activitySchema = z.object({
  activityType: z.enum(ACTIVITY_TYPES),
  channel: z.enum(CONTACT_CHANNELS),
  summary: cleanText(500, 'Summary'),
})

export type ActivityValues = z.infer<typeof activitySchema>

export const promiseSchema = z.object({
  amount: z.string().trim().refine((value) => MONEY.test(value), 'Enter an amount greater than zero, with up to 6 decimal places'),
  promiseDate: z.string().trim().regex(DATE, 'Choose the date the customer promised to pay'),
  note: z
    .string()
    .max(500, 'Use 500 characters or fewer')
    .refine((value) => value.trim().length === 0 || !containsIdentityNumber(value), 'Do not enter a BVN, NIN, or other identity number'),
})

export type PromiseValues = z.infer<typeof promiseSchema>

export const assignSchema = z.object({
  officerId: z.string().trim().refine(isUuid, 'Enter the officer id'),
  branchId: z.string().trim().refine(isUuid, 'Enter the branch id'),
})

export type AssignValues = z.infer<typeof assignSchema>

export const reasonSchema = z.object({
  reason: cleanText(500, 'Reason'),
})

export type ReasonValues = z.infer<typeof reasonSchema>

export const optionalReasonSchema = z.object({
  reason: z
    .string()
    .max(500, 'Use 500 characters or fewer')
    .refine((value) => value.trim().length === 0 || !containsIdentityNumber(value), 'Do not enter a BVN, NIN, or other identity number'),
})

export type OptionalReasonValues = z.infer<typeof optionalReasonSchema>

export const recoverySchema = z.object({
  amount: z.string().trim().refine((value) => MONEY.test(value), 'Enter an amount greater than zero, with up to 6 decimal places'),
  repaymentId: z.string().trim().refine(isUuid, 'Enter the posted repayment id'),
  note: z
    .string()
    .max(500, 'Use 500 characters or fewer')
    .refine((value) => value.trim().length === 0 || !containsIdentityNumber(value), 'Do not enter a BVN, NIN, or other identity number'),
})

export type RecoveryValues = z.infer<typeof recoverySchema>

export const closeSchema = z
  .object({
    outcome: z.enum(CLOSURE_OUTCOMES),
    note: cleanText(500, 'Note'),
    recoveryAmount: z.string(),
    repaymentId: z.string(),
  })
  .superRefine((value, context) => {
    if (value.outcome !== 'RECOVERED' && value.outcome !== 'PARTIAL_RECOVERY') {
      return
    }
    if (!MONEY.test(value.recoveryAmount.trim())) {
      context.addIssue({ code: 'custom', path: ['recoveryAmount'], message: 'Enter the recovery amount from the posted repayment' })
    }
    if (!isUuid(value.repaymentId.trim())) {
      context.addIssue({ code: 'custom', path: ['repaymentId'], message: 'Enter the posted repayment id' })
    }
  })

export type CloseValues = z.infer<typeof closeSchema>

export const restructuringSchema = z
  .object({
    type: z.enum(RESTRUCTURING_TYPES),
    justification: z
      .string()
      .trim()
      .min(15, 'Enter a justification of at least 15 characters')
      .max(500, 'Use 500 characters or fewer')
      .refine((value) => !containsIdentityNumber(value), 'Do not enter a BVN, NIN, or other identity number'),
    tenure: z.string(),
    interestRate: z.string(),
    repaymentFrequency: z.string(),
    repaymentDayOfMonth: z.string(),
    holidayRule: z.string(),
    revisedInstalment: z.string(),
    moratoriumDays: z.string(),
    partialSettlementAmount: z.string(),
    revisedMaturity: z.string(),
    valueDate: z.string(),
  })
  .superRefine((value, context) => {
    const tenure = value.tenure.trim()
    if (needsTenure(value.type) && !INTEGER.test(tenure)) {
      context.addIssue({ code: 'custom', path: ['tenure'], message: 'Enter the number of instalments' })
    } else if (tenure.length > 0 && value.type !== 'MATURITY_REVISION' && !INTEGER.test(tenure)) {
      context.addIssue({ code: 'custom', path: ['tenure'], message: 'Enter a whole number of instalments' })
    }
    if (value.type === 'INTEREST_RESTRUCTURE' && !RATE.test(value.interestRate.trim())) {
      context.addIssue({ code: 'custom', path: ['interestRate'], message: 'Enter an interest rate of zero or more' })
    }
    if (value.type === 'FREQUENCY_CHANGE' && !REPAYMENT_FREQUENCIES.includes(value.repaymentFrequency as (typeof REPAYMENT_FREQUENCIES)[number])) {
      context.addIssue({ code: 'custom', path: ['repaymentFrequency'], message: 'Choose a repayment frequency' })
    }
    if (value.type === 'REVISED_AMOUNT' && !MONEY.test(value.revisedInstalment.trim())) {
      context.addIssue({ code: 'custom', path: ['revisedInstalment'], message: 'Enter the revised instalment' })
    }
    if (value.type === 'MORATORIUM') {
      const days = Number(value.moratoriumDays.trim())
      if (!INTEGER.test(value.moratoriumDays.trim()) || days < 1 || days > 366) {
        context.addIssue({ code: 'custom', path: ['moratoriumDays'], message: 'Enter a moratorium from 1 to 366 days' })
      }
    }
    if (value.type === 'PARTIAL_SETTLEMENT' && !MONEY.test(value.partialSettlementAmount.trim())) {
      context.addIssue({ code: 'custom', path: ['partialSettlementAmount'], message: 'Enter a partial settlement amount' })
    }
    if (value.type === 'MATURITY_REVISION' && !DATE.test(value.revisedMaturity.trim())) {
      context.addIssue({ code: 'custom', path: ['revisedMaturity'], message: 'Choose the revised maturity date' })
    }
    const day = value.repaymentDayOfMonth.trim()
    if (day.length > 0) {
      const parsed = Number(day)
      if (!INTEGER.test(day) || parsed < 1 || parsed > 28) {
        context.addIssue({ code: 'custom', path: ['repaymentDayOfMonth'], message: 'Enter a repayment day from 1 to 28' })
      }
    }
    if (value.holidayRule && !HOLIDAY_RULES.includes(value.holidayRule as (typeof HOLIDAY_RULES)[number])) {
      context.addIssue({ code: 'custom', path: ['holidayRule'], message: 'Choose a holiday rule' })
    }
    const valueDate = value.valueDate.trim()
    if (valueDate.length > 0 && !DATE.test(valueDate)) {
      context.addIssue({ code: 'custom', path: ['valueDate'], message: 'Choose a value date' })
    }
  })

export type RestructuringValues = z.infer<typeof restructuringSchema>

export const loanLookupSchema = z.object({
  loanId: z.string().trim().refine(isUuid, 'Enter the loan account id'),
})

export type LoanLookupValues = z.infer<typeof loanLookupSchema>
