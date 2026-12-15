import { z } from 'zod'
import { isUuid } from '../../../utils/ids'

const DECIMAL = /^(?:0|[1-9]\d*)(?:\.\d+)?$/

export const disbursementSchema = z
  .object({
    applicationId: z.string().trim().refine(isUuid, 'Enter the loan application id'),
    amount: z.string().trim(),
    accountId: z.string().trim(),
  })
  .superRefine((values, ctx) => {
    if (values.amount.length > 0 && !DECIMAL.test(values.amount)) {
      ctx.addIssue({ code: 'custom', message: 'Enter the amount as a decimal', path: ['amount'] })
    }
    if (values.accountId.length > 0 && !isUuid(values.accountId)) {
      ctx.addIssue({ code: 'custom', message: 'Enter the disbursement account id', path: ['accountId'] })
    }
  })

export type DisbursementValues = z.infer<typeof disbursementSchema>
