const DECIMAL_KEYS = [
  'amount',
  'minAmount',
  'maxAmount',
  'amountMin',
  'amountMax',
  'interestRate',
  'estimatedValue',
  'monthlyIncome',
  'otherIncome',
  'monthlyExpenses',
  'outstandingBalance',
  'monthlyRepayment',
  'eligibleLendingValue',
  'allocatedAmount',
  'availableAmount',
  'facilityAmount',
  'totalAllocated',
  'coverageRatio',
  'marketValue',
  'forcedSaleValue',
  'openingBalance',
  'principalDue',
  'interestDue',
  'instalmentAmount',
  'closingBalance',
  'score',
  'output',
  'proposedMonthlyInstalment',
  'netIncome',
  'existingLoanObligations',
] as const

const DECIMAL_PATTERN = new RegExp(
  `"(${DECIMAL_KEYS.join('|')})"\\s*:\\s*(-?\\d+(?:\\.\\d+)?(?:[eE][+-]?\\d+)?)`,
  'g',
)

/** Parses approval JSON while keeping money and rate fields as strings. */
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

type DecimalParts = {
  negative: boolean
  whole: string
  fraction: string
}

function partsOf(value: string): DecimalParts | null {
  const trimmed = value.trim()
  if (!/^-?\d+(\.\d+)?$/.test(trimmed)) {
    return null
  }
  const negative = trimmed.startsWith('-')
  const digits = negative ? trimmed.slice(1) : trimmed
  const [whole, fraction = ''] = digits.split('.')
  return {
    negative: negative && !isZeroParts(whole ?? '0', fraction),
    whole: (whole ?? '0').replace(/^0+/, '') || '0',
    fraction: fraction.replace(/0+$/, ''),
  }
}

function isZeroParts(whole: string, fraction: string): boolean {
  return ((whole.replace(/^0+/, '') || '0') === '0') && fraction.replace(/0+$/, '').length === 0
}

function compareWhole(left: string, right: string): number {
  if (left.length !== right.length) {
    return left.length < right.length ? -1 : 1
  }
  if (left === right) {
    return 0
  }
  return left < right ? -1 : 1
}

export function compareDecimal(left: string, right: string): number {
  const a = partsOf(left)
  const b = partsOf(right)
  if (!a || !b) {
    return Number.NaN
  }
  if (a.negative !== b.negative) {
    return a.negative ? -1 : 1
  }
  const sign = a.negative ? -1 : 1
  const whole = compareWhole(a.whole, b.whole)
  if (whole !== 0) {
    return whole * sign
  }
  const length = Math.max(a.fraction.length, b.fraction.length)
  return compareWhole(a.fraction.padEnd(length, '0'), b.fraction.padEnd(length, '0')) * sign
}
