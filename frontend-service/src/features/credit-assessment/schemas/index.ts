import { z } from 'zod'
import { isUuid } from '../ids'

export const openAssessmentSchema = z.object({
  applicationId: z
    .string()
    .trim()
    .refine(isUuid, 'Enter the application id'),
})

export const commentSchema = z.object({
  comment: z.string().trim().min(1, 'Enter a comment').max(2000, 'Use 2000 characters or fewer'),
})

export const recommendationSchema = z.object({
  recommendation: z
    .string()
    .trim()
    .refine(
      (value) => value === 'APPROVE' || value === 'REJECT' || value === 'REFER' || value === 'REQUEST_INFORMATION',
      'Choose a recommendation',
    ),
  justification: z.string().trim().min(10, 'Enter at least 10 characters').max(2000, 'Use 2000 characters or fewer'),
})

export const exceptionDecisionSchema = z.object({
  justification: z.string().trim().min(10, 'Enter at least 10 characters').max(2000, 'Use 2000 characters or fewer'),
})

export type OpenAssessmentValues = z.infer<typeof openAssessmentSchema>
export type CommentValues = z.infer<typeof commentSchema>
export type RecommendationValues = z.infer<typeof recommendationSchema>
export type ExceptionDecisionValues = z.infer<typeof exceptionDecisionSchema>
