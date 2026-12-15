import type {
  AuditRecord,
  Balance,
  DecimalValue,
  LoanAccount,
  Restructuring,
  Schedule,
  ServicingCustomer,
} from '../../loan-servicing/types'

export type { AuditRecord, Balance, DecimalValue, LoanAccount, Restructuring, Schedule, ServicingCustomer }

export const CASE_STATUSES = ['OPEN', 'ASSIGNED', 'IN_PROGRESS', 'ESCALATED', 'CLOSED'] as const
export type CaseStatus = (typeof CASE_STATUSES)[number]

export const ACTIVITY_TYPES = ['CONTACT', 'CALL', 'VISIT', 'NOTE', 'PAYMENT_FOLLOW_UP'] as const
export type ActivityType = (typeof ACTIVITY_TYPES)[number]

export const CONTACT_ACTIVITY_TYPES = ['CONTACT', 'CALL', 'VISIT'] as const

export const CONTACT_CHANNELS = ['PHONE', 'SMS', 'EMAIL', 'VISIT', 'BRANCH', 'LETTER'] as const
export type ContactChannel = (typeof CONTACT_CHANNELS)[number]

export const CLOSURE_OUTCOMES = ['RECOVERED', 'PARTIAL_RECOVERY', 'RESTRUCTURED', 'UNCOLLECTIBLE'] as const
export type ClosureOutcome = (typeof CLOSURE_OUTCOMES)[number]

export const RESTRUCTURING_TYPES = [
  'TENOR_EXTENSION',
  'FREQUENCY_CHANGE',
  'REVISED_AMOUNT',
  'MORATORIUM',
  'INTEREST_RESTRUCTURE',
  'PARTIAL_SETTLEMENT',
  'MATURITY_REVISION',
] as const
export type RestructuringType = (typeof RESTRUCTURING_TYPES)[number]

export const REPAYMENT_FREQUENCIES = ['DAILY', 'WEEKLY', 'MONTHLY'] as const
export type RepaymentFrequency = (typeof REPAYMENT_FREQUENCIES)[number]

export const HOLIDAY_RULES = ['NONE', 'NEXT_BUSINESS_DAY', 'PREVIOUS_BUSINESS_DAY', 'MODIFIED_FOLLOWING'] as const
export type HolidayRule = (typeof HOLIDAY_RULES)[number]

export const REMINDER_EVENTS = [
  'DUE_DATE_REMINDER',
  'UPCOMING_INSTALMENT',
  'UPCOMING_REPAYMENT',
  'MISSED_REPAYMENT',
  'OVERDUE_BALANCE',
  'OVERDUE_REPAYMENT',
  'PAYMENT_FOLLOW_UP',
] as const

export type CollectionCase = {
  id: string
  reference: string | null
  loanAccountId: string | null
  customerId: string | null
  branchId: string | null
  status: string | null
  bucket: string | null
  daysPastDue: number | null
  overdueAmount: DecimalValue
  collectionExposure: DecimalValue
  missedInstalments: number | null
  openedOn: string | null
  closedAt: string | null
  closureOutcome: string | null
  closureNote: string | null
}

export type Assignment = {
  id: string | null
  officerId: string | null
  branchId: string | null
  assignedBy: string | null
  assignedAt: string | null
  active: boolean | null
}

export type CollectionActivity = {
  id: string | null
  activityType: string | null
  channel: string | null
  summary: string | null
  contactedAt: string | null
  actorId: string | null
}

export type PromiseRecord = {
  id: string | null
  amount: DecimalValue
  promiseDate: string | null
  status: string | null
  note: string | null
  createdAt: string | null
  resolvedAt: string | null
}

export type Escalation = {
  id: string | null
  reason: string | null
  fromBucket: string | null
  level: number | null
  status: string | null
  requestedBy: string | null
  createdAt: string | null
}

export type Recovery = {
  id: string | null
  repaymentId: string | null
  amount: DecimalValue
  outcome: string | null
  status: string | null
  recordedAt: string | null
}

export type CaseDetail = {
  collectionCase: CollectionCase
  assignments: Assignment[]
  activities: CollectionActivity[]
  promises: PromiseRecord[]
  escalations: Escalation[]
  recoveries: Recovery[]
}

export type CollectionsDashboard = {
  stockDate: string | null
  stockBasis: string | null
  outstandingPrincipal: DecimalValue
  overduePrincipal: DecimalValue
  overdueCount: number | null
  par30: DecimalValue
  par60: DecimalValue
  par90: DecimalValue
  par30Principal: DecimalValue
  par60Principal: DecimalValue
  par90Principal: DecimalValue
  par30Count: number | null
  par60Count: number | null
  par90Count: number | null
  collectionRate: DecimalValue
  collectionRateDefined: boolean | null
  openCases: number | null
  recoveryAmount: DecimalValue
  parRule: string | null
  bucketRule: string | null
}

export type OfficerPerformance = {
  officerId: string | null
  activeCases: number | null
  recoveredAmount: DecimalValue
}

export type CollectionsReport = {
  asOfDate: string | null
  openCases: number | null
  closedCases: number | null
  escalatedCases: number | null
  promisesOpen: number | null
  promisesKept: number | null
  promisesBroken: number | null
  recoveredAmount: DecimalValue
  collectionExposure: DecimalValue
  collectionExposureRule: string | null
  officers: OfficerPerformance[]
}

export type ParBand = {
  thresholdDays: number | null
  accounts: number | null
  outstandingPrincipal: DecimalValue
  ratio: DecimalValue
}

export type ParReport = {
  asOfDate: string | null
  denominatorRule: string | null
  numeratorRule: string | null
  daysPastDueRule: string | null
  denominatorOutstandingPrincipal: DecimalValue
  accountsInDenominator: number | null
  par30: ParBand | null
  par60: ParBand | null
  par90: ParBand | null
}

export type LoanLine = {
  loanReference: string | null
  eventDate: string | null
  amount: DecimalValue
  principal: DecimalValue
  interest: DecimalValue
  fees: DecimalValue
  penalties: DecimalValue
  status: string | null
  event: string | null
  branch: string | null
  product: string | null
  customerName: string | null
  daysPastDue: number | null
  bucket: string | null
}

export type DelinquencyReport = {
  bucketCurrent: number | null
  bucket1To30: number | null
  bucket31To60: number | null
  bucket61To90: number | null
  bucketAbove90: number | null
  overduePrincipal: DecimalValue
  rule: string | null
  lines: {
    lines: LoanLine[]
    page: number
    size: number
    total: number
  }
}

export type StaffNotification = {
  id: string
  customerId: string | null
  eventType: string | null
  channel: string | null
  subject: string | null
  body: string | null
  status: string | null
  createdAt: string | null
  sentAt: string | null
}

export type ActivityPayload = {
  activityType: ActivityType
  channel: ContactChannel
  summary: string
}

export type PromisePayload = {
  amount: string
  promiseDate: string
  note?: string
}

export type AssignPayload = {
  officerId: string
  branchId: string
}

export type EscalatePayload = {
  reason: string
}

export type RecoveryPayload = {
  amount: string
  repaymentId: string
  note?: string
}

export type ClosePayload = {
  outcome: ClosureOutcome
  note: string
  recoveryAmount?: string
  repaymentId?: string
}

export type RestructuringPayload = {
  type: RestructuringType
  justification: string
  tenure?: number
  interestRate?: string
  repaymentFrequency?: RepaymentFrequency
  repaymentDayOfMonth?: number
  holidayRule?: HolidayRule
  revisedInstalment?: string
  moratoriumDays?: number
  partialSettlementAmount?: string
  revisedMaturity?: string
  valueDate?: string
}

export type DecisionPayload = {
  reason?: string
}

export type RejectPayload = {
  reason: string
}
