import type {
  ActivityPayload,
  AssignPayload,
  ClosePayload,
  ClosureOutcome,
  ContactChannel,
  DecisionPayload,
  EscalatePayload,
  HolidayRule,
  PromisePayload,
  RecoveryPayload,
  RejectPayload,
  RepaymentFrequency,
  RestructuringPayload,
  RestructuringType,
} from './types'

export type ActivityDraft = {
  activityType: ActivityPayload['activityType']
  channel: ContactChannel
  summary: string
}

export type PromiseDraft = {
  amount: string
  promiseDate: string
  note: string
}

export type AssignDraft = {
  officerId: string
  branchId: string
}

export type ReasonDraft = {
  reason: string
}

export type RecoveryDraft = {
  amount: string
  repaymentId: string
  note: string
}

export type CloseDraft = {
  outcome: ClosureOutcome
  note: string
  recoveryAmount: string
  repaymentId: string
}

export type RestructuringDraft = {
  type: RestructuringType
  justification: string
  tenure: string
  interestRate: string
  repaymentFrequency: string
  repaymentDayOfMonth: string
  holidayRule: string
  revisedInstalment: string
  moratoriumDays: string
  partialSettlementAmount: string
  revisedMaturity: string
  valueDate: string
}

function optionalText(value: string): string | undefined {
  const trimmed = value.trim()
  return trimmed.length === 0 ? undefined : trimmed
}

function optionalInt(value: string): number | undefined {
  const trimmed = value.trim()
  return trimmed.length === 0 ? undefined : Number(trimmed)
}

export function activityPayload(draft: ActivityDraft): ActivityPayload {
  return {
    activityType: draft.activityType,
    channel: draft.channel,
    summary: draft.summary.trim(),
  }
}

export function promisePayload(draft: PromiseDraft): PromisePayload {
  return {
    amount: draft.amount.trim(),
    promiseDate: draft.promiseDate.trim(),
    note: optionalText(draft.note),
  }
}

export function assignPayload(draft: AssignDraft): AssignPayload {
  return {
    officerId: draft.officerId.trim(),
    branchId: draft.branchId.trim(),
  }
}

export function escalatePayload(draft: ReasonDraft): EscalatePayload {
  return { reason: draft.reason.trim() }
}

export function recoveryPayload(draft: RecoveryDraft): RecoveryPayload {
  return {
    amount: draft.amount.trim(),
    repaymentId: draft.repaymentId.trim(),
    note: optionalText(draft.note),
  }
}

export function closePayload(draft: CloseDraft): ClosePayload {
  const needsRecovery = draft.outcome === 'RECOVERED' || draft.outcome === 'PARTIAL_RECOVERY'
  return {
    outcome: draft.outcome,
    note: draft.note.trim(),
    recoveryAmount: needsRecovery ? draft.recoveryAmount.trim() : undefined,
    repaymentId: needsRecovery ? draft.repaymentId.trim() : undefined,
  }
}

export function restructuringPayload(draft: RestructuringDraft): RestructuringPayload {
  const body: RestructuringPayload = {
    type: draft.type,
    justification: draft.justification.trim(),
  }
  const tenure = optionalInt(draft.tenure)
  const day = optionalInt(draft.repaymentDayOfMonth)
  const moratorium = optionalInt(draft.moratoriumDays)
  if (tenure != null && draft.type !== 'MATURITY_REVISION') {
    body.tenure = tenure
  }
  if (draft.type === 'INTEREST_RESTRUCTURE') {
    body.interestRate = draft.interestRate.trim()
  }
  if (draft.type === 'FREQUENCY_CHANGE' && draft.repaymentFrequency) {
    body.repaymentFrequency = draft.repaymentFrequency as RepaymentFrequency
  }
  if (draft.type === 'REVISED_AMOUNT') {
    body.revisedInstalment = draft.revisedInstalment.trim()
  }
  if (draft.type === 'MORATORIUM' && moratorium != null) {
    body.moratoriumDays = moratorium
  }
  if (draft.type === 'PARTIAL_SETTLEMENT') {
    body.partialSettlementAmount = draft.partialSettlementAmount.trim()
  }
  if (draft.type === 'MATURITY_REVISION') {
    body.revisedMaturity = draft.revisedMaturity.trim()
  }
  if (day != null) {
    body.repaymentDayOfMonth = day
  }
  if (draft.holidayRule) {
    body.holidayRule = draft.holidayRule as HolidayRule
  }
  const valueDate = optionalText(draft.valueDate)
  if (valueDate) {
    body.valueDate = valueDate
  }
  return body
}

export function approvePayload(draft: ReasonDraft): DecisionPayload {
  return { reason: optionalText(draft.reason) }
}

export function rejectPayload(draft: ReasonDraft): RejectPayload {
  return { reason: draft.reason.trim() }
}
