const KNOWN: Record<string, string> = {
  FLAT: 'Flat',
  REDUCING_BALANCE: 'Reducing balance',
  ANNUAL: 'Annual',
  MONTHLY: 'Monthly',
  DAILY: 'Daily',
  WEEKLY: 'Weekly',
  DAYS: 'Days',
  WEEKS: 'Weeks',
  MONTHS: 'Months',
  DRAFT: 'Draft',
  ISSUED: 'Issued',
  ACCEPTED: 'Accepted',
  DECLINED: 'Declined',
  EXPIRED: 'Expired',
  CANCELLED: 'Cancelled',
  LOAN: 'Loan',
  GUARANTOR: 'Guarantor',
  COLLATERAL: 'Collateral',
  PLATFORM_RECORD: 'Platform record',
  RECORDED_ACCEPTANCE: 'Recorded acceptance',
  VERIFIED: 'Verified',
  LOAN_OFFER_GENERATED: 'Offer generated',
  LOAN_OFFER_ACCEPTED: 'Offer accepted',
  LOAN_OFFER_DECLINED: 'Offer declined',
  LOAN_OFFER_CANCELLED: 'Offer cancelled',
}

export const OFFER_STATUSES = ['ISSUED', 'ACCEPTED', 'EXPIRED', 'DECLINED', 'CANCELLED', 'DRAFT'] as const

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
