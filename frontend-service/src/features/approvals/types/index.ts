export type DecimalValue = string | number | null

export type ApprovalStage =
  | 'LOAN_OFFICER'
  | 'CREDIT_ANALYST'
  | 'BRANCH_MANAGER'
  | 'CREDIT_MANAGER'
  | 'SENIOR_CREDIT_MANAGER'
  | 'CREDIT_COMMITTEE'

export type Approval = {
  id: string
  reference: string | null
  applicationId: string | null
  applicationRevision: number | null
  creditAssessmentId: string | null
  creditResultId: string | null
  matrixId: string | null
  matrixVersionId: string | null
  exceptionId: string | null
  amount: DecimalValue
  currencyCode: string | null
  stage: string | null
  stageSequence: number | null
  status: string | null
  decision: string | null
  decisionReason: string | null
  automated: boolean | null
  requestedBy: string | null
  decidedBy: string | null
  decidedAt: string | null
  expiresAt: string | null
  version: number | null
  createdAt: string | null
}

export type ApprovalHistoryEntry = {
  id: string
  actorId: string | null
  role: string | null
  stage: string | null
  decision: string | null
  amount: DecimalValue
  reason: string | null
  correlationId: string | null
  occurredAt: string | null
}

export type CreateApprovalBody = {
  applicationId: string
  exceptionType?: string | null
  reason?: string | null
}

export type ApprovalDecisionBody = {
  version: number
  reason: string
}

export type DelegateApprovalBody = {
  version: number
  delegateUserId: string
  reason: string
}

export type ApprovalLevel = {
  id: string | null
  stage: string | null
  sequence: number | null
  roleCode: string | null
  minAmount: DecimalValue
  maxAmount: DecimalValue
  quorum: number | null
  expiryHours: number | null
  manualRequired: boolean | null
  automated: boolean | null
  escalateOnExpiry: boolean | null
}

export type MatrixVersion = {
  id: string | null
  versionNumber: number | null
  status: string | null
  productId: string | null
  customerSegment: string | null
  branchId: string | null
  riskRating: string | null
  collateralStatus: string | null
  securityClassification: string | null
  exceptionType: string | null
  automatedAllowed: boolean | null
  amountMin: DecimalValue
  amountMax: DecimalValue
  activatedBy: string | null
  activatedAt: string | null
  createdBy: string | null
  levels: ApprovalLevel[] | null
}

export type ApprovalMatrix = {
  id: string
  code: string | null
  name: string | null
  description: string | null
  status: string | null
  createdAt: string | null
  updatedAt: string | null
  createdBy: string | null
  updatedBy: string | null
  versions: MatrixVersion[] | null
}

export type LevelBody = {
  stage: string
  sequence: number
  roleCode: string
  minAmount: string | null
  maxAmount: string | null
  quorum: number
  expiryHours: number
  manualRequired: boolean
  automated: boolean
  escalateOnExpiry: boolean
}

export type SaveApprovalMatrixBody = {
  code: string
  name: string
  description: string | null
  productId: string | null
  customerSegment: string | null
  branchId: string | null
  riskRating: string | null
  collateralStatus: string | null
  securityClassification: string | null
  exceptionType: string | null
  automatedAllowed: boolean
  amountMin: string
  amountMax: string | null
  levels: LevelBody[]
}

export type Delegation = {
  id: string
  userId: string | null
  approvalId: string | null
  roleCode: string | null
  stage: string | null
  branchId: string | null
  maxAmount: DecimalValue
  currencyCode: string | null
  validFrom: string | null
  validUntil: string | null
  active: boolean | null
  reason: string | null
  grantedBy: string | null
  createdAt: string | null
}

export type GrantDelegationBody = {
  userId: string
  roleCode: string
  stage: string
  branchId: string | null
  maxAmount: string
  validFrom: string
  validUntil: string | null
  reason: string
}

export type ScheduleLine = {
  instalmentNumber: number | null
  dueDate: string | null
  openingBalance: DecimalValue
  principalDue: DecimalValue
  interestDue: DecimalValue
  instalmentAmount: DecimalValue
  closingBalance: DecimalValue
}
