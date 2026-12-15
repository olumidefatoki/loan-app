import type { LoanAccount, LoanListFilter, Repayment, ScheduleLine } from './types'

export type PaymentClass = 'pending' | 'posted' | 'failed' | 'reversed' | 'unknown'

export type PaymentAttempt = {
  key: string
  fingerprint: string
}

const POSITIVE_MONEY = /^(?:0|[1-9]\d*)(?:\.\d{1,4})?$/

export function classifyPayment(status: string | null | undefined): PaymentClass {
  switch (status) {
    case 'RECEIVED':
    case 'AWAITING_CONFIRMATION':
    case 'REVERSAL_PENDING':
      return 'pending'
    case 'POSTED':
      return 'posted'
    case 'FAILED':
      return 'failed'
    case 'REVERSED':
      return 'reversed'
    default:
      return 'unknown'
  }
}

export function paymentClassLabel(status: string | null | undefined): string {
  switch (classifyPayment(status)) {
    case 'pending':
      return 'Pending'
    case 'posted':
      return 'Posted'
    case 'failed':
      return 'Failed'
    case 'reversed':
      return 'Reversed'
    case 'unknown':
      return 'Unknown'
  }
}

export function paymentNotice(status: string | null | undefined): string | null {
  if (status === 'REVERSAL_PENDING') {
    return 'A reversal is pending. The original repayment stays visible until the bank confirms the reversal.'
  }
  switch (classifyPayment(status)) {
    case 'pending':
      return 'This repayment is pending. The loan balance changes only after the bank confirms the cash.'
    case 'failed':
      return 'This repayment failed. It did not post to the loan account.'
    case 'reversed':
      return 'This repayment was reversed. The reversal is a separate record, and the original figures stay visible.'
    case 'unknown':
      return 'The bank returned a payment status this screen does not recognise. It is not treated as posted.'
    case 'posted':
      return null
  }
}

export function isRepaymentException(repayment: Pick<Repayment, 'status' | 'failureReason'>): boolean {
  const reason = repayment.failureReason?.trim() ?? ''
  if (reason.length > 0) {
    return true
  }
  const kind = classifyPayment(repayment.status)
  return kind === 'pending' || kind === 'failed' || kind === 'unknown'
}

export function nextUnpaidInstalment(lines: readonly ScheduleLine[]): ScheduleLine | null {
  let selected: ScheduleLine | null = null
  for (const line of lines) {
    if (line.status === 'PAID' || line.status === 'WAIVED') {
      continue
    }
    if (!selected || line.number < selected.number) {
      selected = line
    }
  }
  return selected
}

export function isPositiveMoney(value: string): boolean {
  const trimmed = value.trim()
  if (!POSITIVE_MONEY.test(trimmed)) {
    return false
  }
  return !/^0(?:\.0+)?$/.test(trimmed)
}

export function paymentFingerprint(parts: readonly string[]): string {
  return parts.map((part) => part.trim()).join('\u001f')
}

/** Reuses the key when the request is unchanged so a retry is not a second repayment. */
export function attemptFor(current: PaymentAttempt | null, fingerprint: string, createKey: () => string): PaymentAttempt {
  if (current && current.fingerprint === fingerprint && current.key.length > 0) {
    return current
  }
  return { key: createKey(), fingerprint }
}

export function parseLoanFilter(value: string | null): LoanListFilter {
  if (value === 'CLOSED' || value === 'OVERDUE' || value === 'PENDING_ACTIVATION' || value === 'ALL' || value === 'ACTIVE') {
    return value
  }
  return 'ACTIVE'
}

export function statusQuery(filter: LoanListFilter): string | undefined {
  return filter === 'ALL' ? undefined : filter
}

export function matchesAccountQuery(
  account: { id: string; reference: string | null; customerId: string | null },
  query: string,
): boolean {
  const needle = query.trim().toLowerCase()
  if (needle.length === 0) {
    return true
  }
  return [account.id, account.reference, account.customerId].some((value) => value?.toLowerCase().includes(needle))
}

export function isClosedAccount(account: Pick<LoanAccount, 'status'>): boolean {
  return account.status === 'CLOSED'
}

export function statementRangeError(from: string, to: string): string | null {
  const start = from.trim()
  const end = to.trim()
  if ((start.length > 0 && !/^\d{4}-\d{2}-\d{2}$/.test(start)) || (end.length > 0 && !/^\d{4}-\d{2}-\d{2}$/.test(end))) {
    return 'Use dates in YYYY-MM-DD form.'
  }
  if (start.length > 0 && end.length > 0 && end < start) {
    return 'The end date cannot be before the start date.'
  }
  return null
}
