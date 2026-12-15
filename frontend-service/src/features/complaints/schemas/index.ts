import { z } from 'zod'
import { isUuid } from '../../../utils/ids'
import { COMPLAINT_CATEGORIES } from '../access'

export const submitComplaintSchema = z.object({
  category: z.enum(COMPLAINT_CATEGORIES),
  subject: z.string().trim().min(1, 'Subject is required').max(200),
  description: z.string().trim().min(1, 'Description is required').max(2000),
})

export type SubmitComplaintValues = z.infer<typeof submitComplaintSchema>

export const complaintActivitySchema = z
  .object({
    activityType: z.enum(['COMMENT', 'ASSIGNMENT', 'ESCALATION', 'RESOLUTION']),
    note: z.string().trim().min(1, 'A note is required').max(2000),
    assigneeId: z.string().trim(),
  })
  .superRefine((values, ctx) => {
    if (values.activityType === 'ASSIGNMENT' && !isUuid(values.assigneeId)) {
      ctx.addIssue({ code: 'custom', message: 'Enter the user id of an active complaints officer', path: ['assigneeId'] })
    }
  })

export type ComplaintActivityValues = z.infer<typeof complaintActivitySchema>
