import { z } from 'zod'
import { isPositiveMoney } from '../workflow'

const DATE = /^\d{4}-\d{2}-\d{2}$/

export const repaymentSchema = z.object({
  amount: z.string().trim().refine(isPositiveMoney, 'Enter an amount greater than zero, with up to 4 decimal places'),
  channel: z.enum(['BANK_TRANSFER', 'INTERNAL_DEBIT', 'PAYMENT_GATEWAY', 'BRANCH']),
  valueDate: z.string().refine((value) => value.trim().length === 0 || DATE.test(value.trim()), 'Use a value date'),
  externalReference: z.string().max(80, 'Use 80 characters or fewer'),
})

export type RepaymentValues = z.infer<typeof repaymentSchema>

export const settlementSchema = z.object({
  channel: z.enum(['BANK_TRANSFER', 'INTERNAL_DEBIT', 'PAYMENT_GATEWAY', 'BRANCH']),
  valueDate: z.string().refine((value) => value.trim().length === 0 || DATE.test(value.trim()), 'Use a value date'),
  externalReference: z.string().max(80, 'Use 80 characters or fewer'),
})

export type SettlementValues = z.infer<typeof settlementSchema>
