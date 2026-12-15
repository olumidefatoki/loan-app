import { labelOf as servicingLabel } from '../loan-servicing/labels'

const EXTRA: Record<string, string> = {
  TENOR_EXTENSION: 'Tenor extension',
  FREQUENCY_CHANGE: 'Frequency change',
  REVISED_AMOUNT: 'Revised instalment',
  MORATORIUM: 'Moratorium',
  INTEREST_RESTRUCTURE: 'Interest restructure',
  PARTIAL_SETTLEMENT: 'Partial settlement',
  MATURITY_REVISION: 'Maturity revision',
  PAYMENT_FOLLOW_UP: 'Payment follow-up',
  PARTIAL_RECOVERY: 'Partial recovery',
  UNCOLLECTIBLE: 'Uncollectible',
  NEXT_BUSINESS_DAY: 'Next business day',
  PREVIOUS_BUSINESS_DAY: 'Previous business day',
  MODIFIED_FOLLOWING: 'Modified following',
  DUE_DATE_REMINDER: 'Due date reminder',
  UPCOMING_INSTALMENT: 'Upcoming instalment',
  UPCOMING_REPAYMENT: 'Upcoming repayment',
  MISSED_REPAYMENT: 'Missed repayment',
  OVERDUE_BALANCE: 'Overdue balance',
  OVERDUE_REPAYMENT: 'Overdue repayment',
  COLLECTION_PROMISE_RECORDED: 'Promise to pay recorded',
}

export function labelOf(value: string | null | undefined): string {
  if (!value) {
    return 'Not supplied'
  }
  return EXTRA[value] ?? servicingLabel(value)
}
