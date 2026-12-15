export const CASE_TYPES = ['AML', 'SANCTIONS', 'PEP', 'RISK'] as const
export type CaseType = (typeof CASE_TYPES)[number]

export const CASE_STATUSES = ['OPEN', 'ASSIGNED', 'IN_REVIEW', 'ESCALATED', 'CLEARED', 'REJECTED'] as const
export type CaseStatus = (typeof CASE_STATUSES)[number]

export const DECISIONS = ['CLEARED', 'REJECTED'] as const
export type Decision = (typeof DECISIONS)[number]

export const RISK_CLASSIFICATIONS = ['UNASSESSED', 'LOW', 'MEDIUM', 'HIGH', 'UNACCEPTABLE'] as const
export type RiskClassification = (typeof RISK_CLASSIFICATIONS)[number]

export type ComplianceAlert = {
  id: string
  customerId: string | null
  alertType: string | null
  severity: string | null
  status: string | null
  summary: string | null
  openedAt: string | null
}

export type ComplianceCase = {
  id: string
  reference: string | null
  customerId: string | null
  alertId: string | null
  caseType: string | null
  status: string | null
  riskClassification: string | null
  assigneeId: string | null
  summary: string | null
  decision: string | null
  evidenceRetainedUntil: string | null
  openedAt: string | null
  openedBy?: string | null
  decisionReason?: string | null
}

export type CaseActivity = {
  id: string
  activityType: string | null
  note: string | null
  actorName: string | null
  createdAt: string | null
}

export type CaseDetail = {
  complianceCase: ComplianceCase
  activities: CaseActivity[]
}

export type AssignPayload = {
  assigneeId: string
}

export type NotePayload = {
  note: string
}

export type ReasonPayload = {
  reason: string
}

export type ResolvePayload = {
  decision: Decision
  reason: string
  riskClassification?: RiskClassification
}
