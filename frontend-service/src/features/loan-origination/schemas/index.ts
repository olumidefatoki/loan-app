import { z } from 'zod'

export const withdrawSchema = z.object({
  reason: z.string().trim().min(1, 'Enter the reason for withdrawal').max(500, 'Use 500 characters or fewer'),
})

export const informationRequestSchema = z.object({
  reason: z.string().trim().min(1, 'Enter what you need from the applicant').max(500, 'Use 500 characters or fewer'),
})

export type WithdrawFormValues = z.infer<typeof withdrawSchema>
export type InformationRequestFormValues = z.infer<typeof informationRequestSchema>
