import type { LoanListFilter, RepaymentChannel } from './types'

const KNOWN: Record<string, string> = {
  PENDING_ACTIVATION: 'Pending activation',
  ACTIVE: 'Active',
  OVERDUE: 'Overdue',
  CLOSED: 'Closed',
  REDUCING_BALANCE: 'Reducing balance',
  FLAT: 'Flat',
  ANNUAL: 'Annual',
  MONTHLY: 'Monthly',
  WEEKLY: 'Weekly',
  DAILY: 'Daily',
  ACTUAL_365: 'Actual/365',
  ACTUAL_360: 'Actual/360',
  THIRTY_360: '30/360',
  RECEIVED: 'Received',
  AWAITING_CONFIRMATION: 'Awaiting confirmation',
  FAILED: 'Failed',
  POSTED: 'Posted',
  REVERSAL_PENDING: 'Reversal pending',
  REVERSED: 'Reversed',
  BANK_TRANSFER: 'Bank transfer',
  INTERNAL_DEBIT: 'Internal debit',
  PAYMENT_GATEWAY: 'Payment gateway',
  BRANCH: 'Branch',
  PAID: 'Paid',
  PARTIAL: 'Partial',
  SCHEDULED: 'Scheduled',
  WAIVED: 'Waived',
  CURRENT: 'Current',
  SUPERSEDED: 'Superseded',
  PRINCIPAL: 'Principal',
  INTEREST: 'Interest',
  FEE: 'Fee',
  FEES: 'Fees',
  PENALTY: 'Penalty',
  PENALTIES: 'Penalties',
  LOAN_ACCOUNT_ACTIVATED: 'Loan account activated',
  LOAN_SCHEDULE_RESTRUCTURED: 'Schedule restructured',
  LOAN_REPAYMENT_POSTED: 'Repayment posted',
  LOAN_REPAYMENT_REVERSED: 'Repayment reversed',
  CREATED: 'Created',
  ACTIVATED: 'Activated',
  INTEREST_ADJUSTMENT_REQUESTED: 'Interest adjustment requested',
  INTEREST_ADJUSTED: 'Interest adjusted',
  SCHEDULE_RESTRUCTURED: 'Schedule restructured',
  REPAYMENT_POSTED: 'Repayment posted',
  REPAYMENT_REVERSED: 'Repayment reversed',
  STATUS_CHANGED: 'Status changed',
}

export const REPAYMENT_CHANNELS: readonly RepaymentChannel[] = [
  'BANK_TRANSFER',
  'INTERNAL_DEBIT',
  'PAYMENT_GATEWAY',
  'BRANCH',
]

export const LOAN_LIST_FILTERS: readonly { value: LoanListFilter; label: string }[] = [
  { value: 'ACTIVE', label: 'Active' },
  { value: 'CLOSED', label: 'Closed' },
  { value: 'OVERDUE', label: 'Overdue' },
  { value: 'PENDING_ACTIVATION', label: 'Pending activation' },
  { value: 'ALL', label: 'All statuses' },
]

export function labelOf(value: string | null | undefined): string {
  if (!value) {
    return 'Not supplied'
  }
  const known = KNOWN[value]
  if (known) {
    return known
  }
  return value
    .toLowerCase()
    .split('_')
    .map((part) => (part.length > 0 ? part.charAt(0).toUpperCase() + part.slice(1) : part))
    .join(' ')
}
