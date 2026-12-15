export type Complaint = {
  id: string
  reference: string | null
  customerId: string | null
  branchId: string | null
  category: string | null
  status: string | null
  subject: string | null
  assigneeId: string | null
  slaDueAt: string | null
  escalatedAt: string | null
  resolvedAt: string | null
  resolution: string | null
  createdAt: string | null
}

export type ComplaintActivity = {
  id: string
  activityType: string | null
  note: string | null
  actorName: string | null
  createdAt: string | null
}

export type ComplaintDetail = {
  complaint: Complaint
  activities: ComplaintActivity[]
}

export type SubmitComplaintBody = {
  category: string
  subject: string
  description: string
}

export type ComplaintActivityBody = {
  activityType?: string
  note: string
  assigneeId?: string
}
