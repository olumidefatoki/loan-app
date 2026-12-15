import { asDecimal } from '../loan-servicing/decimals'
import { formatDate, formatWhen, moneyText, rateText, textOr, type Figure } from '../loan-servicing/display'
import { REPORTING_CURRENCY } from './access'
import { labelOf } from './labels'
import type { CollectionCase, DecimalValue, Escalation, PromiseRecord, Recovery, Restructuring } from './types'
import { countFigure } from './workflow'

export { formatDate, formatWhen, textOr }
export type { Figure }

export function reportMoney(value: DecimalValue | undefined): string {
  return moneyText(value, REPORTING_CURRENCY)
}

export function caseMoney(value: DecimalValue | undefined, currency: string | null | undefined): string {
  return moneyText(value, currency)
}

export function plainAmount(value: DecimalValue | undefined): string {
  return asDecimal(value) ?? 'Not supplied'
}

export function caseFigures(collectionCase: CollectionCase, currency: string | null | undefined): Figure[] {
  return [
    { label: 'Case reference', value: textOr(collectionCase.reference) },
    { label: 'Status', value: labelOf(collectionCase.status) },
    { label: 'Bucket', value: textOr(collectionCase.bucket) },
    { label: 'Days past due', value: countFigure(collectionCase.daysPastDue) },
    { label: 'Overdue amount', value: caseMoney(collectionCase.overdueAmount, currency) },
    { label: 'Collection exposure', value: caseMoney(collectionCase.collectionExposure, currency) },
    { label: 'Missed instalments', value: countFigure(collectionCase.missedInstalments) },
    { label: 'Opened', value: formatDate(collectionCase.openedOn) },
    { label: 'Loan account id', value: textOr(collectionCase.loanAccountId) },
    { label: 'Customer id', value: textOr(collectionCase.customerId) },
    { label: 'Branch id', value: textOr(collectionCase.branchId) },
    { label: 'Closed', value: formatWhen(collectionCase.closedAt) },
    { label: 'Closure outcome', value: labelOf(collectionCase.closureOutcome) },
    { label: 'Closure note', value: textOr(collectionCase.closureNote) },
  ]
}

export function promiseFigures(promise: PromiseRecord, currency: string | null | undefined): Figure[] {
  return [
    { label: 'Promise id', value: textOr(promise.id) },
    { label: 'Amount', value: caseMoney(promise.amount, currency) },
    { label: 'Promise date', value: formatDate(promise.promiseDate) },
    { label: 'Status', value: labelOf(promise.status) },
    { label: 'Note', value: textOr(promise.note) },
    { label: 'Recorded', value: formatWhen(promise.createdAt) },
    { label: 'Resolved', value: formatWhen(promise.resolvedAt) },
  ]
}

export function escalationFigures(escalation: Escalation): Figure[] {
  return [
    { label: 'Level', value: countFigure(escalation.level) },
    { label: 'Status', value: labelOf(escalation.status) },
    { label: 'From bucket', value: textOr(escalation.fromBucket) },
    { label: 'Reason', value: textOr(escalation.reason) },
    { label: 'Requested by', value: textOr(escalation.requestedBy) },
    { label: 'Recorded', value: formatWhen(escalation.createdAt) },
  ]
}

export function recoveryFigures(recovery: Recovery, currency: string | null | undefined): Figure[] {
  return [
    { label: 'Recovery id', value: textOr(recovery.id) },
    { label: 'Repayment id', value: textOr(recovery.repaymentId) },
    { label: 'Amount', value: caseMoney(recovery.amount, currency) },
    { label: 'Outcome', value: labelOf(recovery.outcome) },
    { label: 'Status', value: labelOf(recovery.status) },
    { label: 'Recorded', value: formatWhen(recovery.recordedAt) },
  ]
}

export function restructuringFigures(item: Restructuring, currency: string | null | undefined): Figure[] {
  return [
    { label: 'Request id', value: textOr(item.id) },
    { label: 'Type', value: labelOf(item.type) },
    { label: 'Status', value: labelOf(item.status) },
    { label: 'Justification', value: textOr(item.justification) },
    { label: 'Tenure', value: countFigure(item.tenure) },
    { label: 'Interest rate', value: rateText(item.interestRate) },
    { label: 'Repayment frequency', value: labelOf(item.repaymentFrequency) },
    { label: 'Revised instalment', value: caseMoney(item.revisedInstalment, currency) },
    { label: 'Revised maturity', value: formatDate(item.revisedMaturity) },
    { label: 'Moratorium days', value: countFigure(item.moratoriumDays) },
    { label: 'Partial settlement', value: caseMoney(item.partialSettlementAmount, currency) },
    { label: 'Days past due at request', value: countFigure(item.daysPastDueAtRequest) },
    { label: 'Bucket at request', value: textOr(item.bucketAtRequest) },
    { label: 'Overdue at request', value: caseMoney(item.overdueAtRequest, currency) },
    { label: 'Days past due at decision', value: countFigure(item.daysPastDueAtDecision) },
    { label: 'Bucket at decision', value: textOr(item.bucketAtDecision) },
    { label: 'Overdue at decision', value: caseMoney(item.overdueAtDecision, currency) },
    { label: 'Outstanding principal before', value: caseMoney(item.outstandingPrincipalBefore, currency) },
    { label: 'Outstanding interest before', value: caseMoney(item.outstandingInterestBefore, currency) },
    { label: 'Outstanding principal after', value: caseMoney(item.outstandingPrincipalAfter, currency) },
    { label: 'Outstanding interest after', value: caseMoney(item.outstandingInterestAfter, currency) },
    { label: 'Decision', value: labelOf(item.approval?.decision) },
    { label: 'Approver', value: textOr(item.approval?.approverId) },
    { label: 'Decision reason', value: textOr(item.approval?.reason) },
    { label: 'Decided', value: formatWhen(item.approval?.decidedAt) },
    { label: 'Previous schedule version', value: countFigure(item.schedule?.previousVersion) },
    { label: 'Revised schedule version', value: countFigure(item.schedule?.newVersion) },
    {
      label: 'Previous schedule kept',
      value: item.schedule?.preserved == null ? 'Not supplied' : item.schedule.preserved ? 'Yes' : 'No',
    },
    {
      label: 'Reconciliation matched',
      value: item.reconciliationMatched == null ? 'Not supplied' : item.reconciliationMatched ? 'Yes' : 'No',
    },
    { label: 'Reconciliation difference', value: caseMoney(item.reconciliationDifference, currency) },
  ]
}
