export const VALUE_TYPES = ['STRING', 'NUMBER', 'BOOLEAN', 'JSON'] as const
export const BRANCH_STATUSES = ['ACTIVE', 'INACTIVE'] as const
export const CHANGE_STATUSES = ['PENDING', 'APPROVED', 'REJECTED'] as const
export const TEMPLATE_CHANNELS = ['SMS', 'EMAIL', 'PUSH', 'IN_APP'] as const
export const TEMPLATE_EVENTS = [
  'CUSTOMER_REGISTRATION',
  'OTP',
  'KYC_STATUS',
  'APPLICATION_SUBMISSION',
  'APPLICATION_APPROVAL',
  'APPLICATION_REJECTION',
  'ADDITIONAL_INFORMATION_REQUEST',
  'LOAN_OFFER',
  'LOAN_DISBURSEMENT',
  'UPCOMING_REPAYMENT',
  'OVERDUE_REPAYMENT',
  'PAYMENT_CONFIRMATION',
  'LOAN_SETTLEMENT',
  'COMPLAINT_UPDATE',
] as const

export type Branch = {
  id: string
  code: string | null
  name: string | null
  addressLine: string | null
  city: string | null
  state: string | null
  countryCode: string | null
  phoneNumber: string | null
  email: string | null
  status: string | null
}

export type BranchPayload = {
  code: string
  name: string
  addressLine?: string
  city?: string
  state?: string
  countryCode?: string
  phoneNumber?: string
  email?: string
  status?: string
}

export type SystemConfiguration = {
  id: string
  key: string
  value: string | null
  description: string | null
  valueType: string | null
  sensitive: boolean
  masked: boolean
}

export type ChangeRequest = {
  id: string
  targetType: string | null
  targetKey: string
  currentValue: string | null
  proposedValue: string | null
  valueType: string | null
  description: string | null
  sensitive: boolean
  operation: string | null
  status: string | null
  requestedBy: string | null
  requestedByName: string | null
  decidedBy: string | null
  decidedByName: string | null
  decisionReason: string | null
  requestedAt: string | null
  decidedAt: string | null
}

export type ConfigWrite = {
  pending: boolean
  configuration: SystemConfiguration | null
  change: ChangeRequest | null
  featureFlag: FeatureFlag | null
}

export type ConfigPayload = {
  configKey: string
  configValue?: string
  valueType?: string
  description?: string
  sensitive: boolean
}

export type FeatureFlag = {
  id: string
  key: string
  enabled: boolean
  description: string | null
  sensitive: boolean
}

export type FlagPayload = {
  flagKey: string
  enabled: boolean
  description?: string
  sensitive: boolean
}

export type BusinessCalendar = {
  id: string
  code: string | null
  name: string | null
  timezone: string | null
  weekendDays: string | null
  active: boolean
}

export type CalendarDetail = {
  calendar: BusinessCalendar
  holidays: PublicHoliday[]
}

export type PublicHoliday = {
  id: string
  calendarId: string | null
  holidayDate: string | null
  name: string | null
}

export type OperationalHealth = {
  database: boolean
  pendingNotifications: number
  deadNotifications: number
  openComplianceCases: number
  breachedComplaints: number
  pendingApprovals: number
}

export type IntegrationHealth = {
  provider: string | null
  status: string | null
  circuit: string | null
  remoteCallsEnabled: boolean | null
  pending: number | null
  unknown: number | null
  reconciliationRequired: number | null
  deadLetters: number | null
}

export type NotificationTemplate = {
  id: string
  code: string | null
  channel: string | null
  eventType: string | null
  locale: string | null
  subject: string | null
  body: string | null
  active: boolean
  version: number | null
}

export type TemplatePayload = {
  eventType: string
  channel: string
  locale?: string
  subject?: string
  body: string
}
