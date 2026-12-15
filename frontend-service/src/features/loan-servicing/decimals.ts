const DECIMAL_KEYS = [
  'accruedInterest',
  'amount',
  'closingBalance',
  'contractualInterest',
  'earlyFee',
  'feeCharged',
  'fees',
  'instalmentAmount',
  'interestCredit',
  'interestDue',
  'interestPaid',
  'interestRate',
  'openingBalance',
  'originalPrincipal',
  'outstandingFees',
  'outstandingInterest',
  'outstandingInterestAfter',
  'outstandingInterestBefore',
  'outstandingPenalties',
  'outstandingPrincipal',
  'outstandingPrincipalAfter',
  'outstandingPrincipalBefore',
  'overdueAtDecision',
  'overdueAtRequest',
  'overpayment',
  'partialSettlementAmount',
  'penalties',
  'penaltyAccrued',
  'principal',
  'principalDue',
  'principalPaid',
  'reconciliationDifference',
  'revisedInstalment',
  'totalDue',
  'totalOutstanding',
  'unearnedInterest',
] as const

const DECIMAL_PATTERN = new RegExp(
  `"(${DECIMAL_KEYS.join('|')})"\\s*:\\s*(-?\\d+(?:\\.\\d+)?(?:[eE][+-]?\\d+)?)`,
  'g',
)

/** Parses servicing JSON while keeping money and rate fields as strings. */
export function preserveDecimalJson(payload: string): unknown {
  return JSON.parse(payload.replace(DECIMAL_PATTERN, '"$1":"$2"')) as unknown
}

export function asDecimal(value: string | number | null | undefined): string | null {
  if (value == null) {
    return null
  }
  if (typeof value === 'string') {
    const trimmed = value.trim()
    return trimmed.length === 0 ? null : trimmed
  }
  if (!Number.isFinite(value)) {
    return null
  }
  const raw = Object.is(value, -0) ? '0' : value.toString()
  if (!/e/i.test(raw)) {
    return raw
  }
  return value.toLocaleString('en-US', { useGrouping: false, maximumFractionDigits: 20 })
}
