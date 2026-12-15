import { z } from 'zod'
import { isUuid } from '../../../utils/ids'

const MONEY = /^\d+(\.\d{1,4})?$/
const DATE = /^\d{4}-\d{2}-\d{2}$/

export const acceptSchema = z.object({
  identityVerificationReference: z
    .string()
    .trim()
    .min(1, 'Enter the identity verification reference')
    .max(128, 'Use 128 characters or fewer'),
  agreementRead: z.boolean().refine((value) => value, 'Read the agreement before accepting it'),
})

export type AcceptValues = z.infer<typeof acceptSchema>

export const reasonSchema = z.object({
  reason: z.string().trim().min(1, 'Enter a reason').max(500, 'Use 500 characters or fewer'),
})

export type ReasonValues = z.infer<typeof reasonSchema>

export const generateSchema = z
  .object({
    applicationId: z.string().trim(),
    principal: z.string(),
    disbursementDate: z.string(),
    expiresOn: z.string(),
    issue: z.boolean(),
  })
  .superRefine((values, ctx) => {
    if (!isUuid(values.applicationId)) {
      ctx.addIssue({ code: 'custom', message: 'Enter the application id', path: ['applicationId'] })
    }
    const principal = values.principal.trim()
    if (principal.length > 0 && !MONEY.test(principal)) {
      ctx.addIssue({ code: 'custom', message: 'Enter the principal as a decimal amount', path: ['principal'] })
    }
    const disbursementDate = values.disbursementDate.trim()
    if (disbursementDate.length > 0 && !DATE.test(disbursementDate)) {
      ctx.addIssue({ code: 'custom', message: 'Enter a disbursement date', path: ['disbursementDate'] })
    }
    const expiresOn = values.expiresOn.trim()
    if (expiresOn.length > 0 && !DATE.test(expiresOn)) {
      ctx.addIssue({ code: 'custom', message: 'Enter an expiry date', path: ['expiresOn'] })
    }
  })

export type GenerateValues = z.infer<typeof generateSchema>
