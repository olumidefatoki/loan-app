export type DecimalValue = string | number | null

export type ServicingPortal = 'STAFF' | 'CUSTOMER'

export type LoanListFilter = 'ACTIVE' | 'CLOSED' | 'OVERDUE' | 'PENDING_ACTIVATION' | 'ALL'

export type RepaymentChannel = 'BANK_TRANSFER' | 'INTERNAL_DEBIT' | 'PAYMENT_GATEWAY' | 'BRANCH'

export type LoanAccount = {
  id: string
  reference: string | null
  applicationId: string | null
  customerId: string | null
  branchId: string | null
  currencyCode: string | null
  status: string | null
  originalPrincipal: DecimalValue
  outstandingPrincipal: DecimalValue
  accruedInterest: DecimalValue
  outstandingInterest: DecimalValue
  outstandingFees: DecimalValue
  outstandingPenalties: DecimalValue
  overpayment: DecimalValue
  totalOutstanding: DecimalValue
  disbursementDate: string | null
  maturityDate: string | null
  accrualStart: string | null
  lastAccruedThrough: string | null
  interestMethod: string | null
  interestRate: DecimalValue
  repaymentFrequency: string | null
  dayCountConvention: string | null
  scheduleVersion: number | null
  coreDisbursementReference: string | null
  activatedAt: string | null
  closedAt: string | null
}

export type Balance = {
  loanAccountId: string | null
  currencyCode: string | null
  status: string | null
  outstandingPrincipal: DecimalValue
  accruedInterest: DecimalValue
  outstandingInterest: DecimalValue
  outstandingFees: DecimalValue
  outstandingPenalties: DecimalValue
  overpayment: DecimalValue
  totalOutstanding: DecimalValue
  asOf: string | null
}

export type ScheduleLine = {
  number: number
  contractualDueDate: string | null
  dueDate: string | null
  openingBalance: DecimalValue
  principalDue: DecimalValue
  interestDue: DecimalValue
  instalmentAmount: DecimalValue
  closingBalance: DecimalValue
  principalPaid: DecimalValue
  interestPaid: DecimalValue
  penaltyAccrued: DecimalValue
  status: string | null
}

export type Schedule = {
  loanAccountId: string | null
  version: number | null
  status: string | null
  engineVersion: string | null
  servicingVersion: string | null
  fingerprint: string | null
  parameters: string | null
  reason: string | null
  lines: ScheduleLine[]
}

export type Allocation = {
  component: string | null
  amount: DecimalValue
  scheduleItemId: string | null
}

export type Repayment = {
  id: string | null
  reference: string | null
  loanAccountId: string | null
  channel: string | null
  status: string | null
  amount: DecimalValue
  valueDate: string | null
  settlement: boolean | null
  feeCharged: DecimalValue
  coreReference: string | null
  externalReference: string | null
  allocationPolicyVersion: number | null
  failureReason: string | null
  allocations: Allocation[]
}

export type AccountEvent = {
  eventType: string | null
  payload: string | null
  occurredAt: string | null
}

export type Statement = {
  loanAccountId: string | null
  from: string | null
  to: string | null
  currencyCode: string | null
  opening: Balance | null
  movements: Balance[]
  events: AccountEvent[]
  repayments: Repayment[]
  contractualInterest: DecimalValue
  interestPaid: DecimalValue
  unearnedInterest: DecimalValue
}

export type SettlementQuote = {
  loanAccountId: string | null
  valueDate: string | null
  currencyCode: string | null
  principal: DecimalValue
  accruedInterest: DecimalValue
  unearnedInterest: DecimalValue
  fees: DecimalValue
  penalties: DecimalValue
  earlyFee: DecimalValue
  interestCredit: DecimalValue
  totalDue: DecimalValue
}

export type RestructuringApproval = {
  decision: string | null
  approverId: string | null
  reason: string | null
  decidedAt: string | null
}

export type ScheduleLink = {
  previousScheduleId: string | null
  newScheduleId: string | null
  previousVersion: number | null
  newVersion: number | null
  preserved: boolean | null
}

export type Restructuring = {
  id: string | null
  loanAccountId: string | null
  type: string | null
  status: string | null
  justification: string | null
  tenure: number | null
  interestRate: DecimalValue
  repaymentFrequency: string | null
  moratoriumDays: number | null
  partialSettlementAmount: DecimalValue
  revisedInstalment: DecimalValue
  revisedMaturity: string | null
  daysPastDueAtRequest: number | null
  bucketAtRequest: string | null
  overdueAtRequest: DecimalValue
  daysPastDueAtDecision: number | null
  bucketAtDecision: string | null
  overdueAtDecision: DecimalValue
  outstandingPrincipalBefore: DecimalValue
  outstandingInterestBefore: DecimalValue
  outstandingPrincipalAfter: DecimalValue
  outstandingInterestAfter: DecimalValue
  reconciliationMatched: boolean | null
  reconciliationDifference: DecimalValue
  approval: RestructuringApproval | null
  schedule: ScheduleLink | null
}

export type ServicingCustomer = {
  id: string
  customerReference: string | null
  displayName: string | null
  email: string | null
  phoneNumber: string | null
  status: string | null
}

export type AuditRecord = {
  id: string
  action: string | null
  actor: string | null
  actorRole: string | null
  outcome: string | null
  occurredAt: string | null
  entityType: string | null
  entityId: string | null
  module: string | null
}

export type AuditPage = {
  items: AuditRecord[]
  page: number
  size: number
  total: number
  chainIntact: boolean | null
}

export type RepaymentDraft = {
  amount: string
  channel: RepaymentChannel
  valueDate: string
  externalReference: string
}

export type SettlementDraft = {
  channel: RepaymentChannel
  valueDate: string
  externalReference: string
}

export type RepaymentPayload = {
  loanAccountId: string
  amount: string
  channel: RepaymentChannel
  idempotencyKey: string
  valueDate?: string
  externalReference?: string
}

export type SettlementPayload = {
  amount: string
  channel: RepaymentChannel
  idempotencyKey: string
  valueDate?: string
  externalReference?: string
}
