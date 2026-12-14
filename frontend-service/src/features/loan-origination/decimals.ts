const DECIMAL_KEYS = [
  'amount',
  'requestedAmount',
  'monthlyIncome',
  'otherIncome',
  'monthlyExpenses',
  'annualTurnover',
  'monthlyTurnover',
  'operatingExpenses',
  'monthlyCashFlow',
  'businessLiabilities',
  'authorisedBorrowingLimit',
  'outstandingBalance',
  'monthlyRepayment',
  'estimatedValue',
] as const

const DECIMAL_PATTERN = new RegExp(
  `"(${DECIMAL_KEYS.join('|')})"\\s*:\\s*(-?\\d+(?:\\.\\d+)?(?:[eE][+-]?\\d+)?)`,
  'g',
)

/** Keeps money fields as strings so values above the JavaScript safe integer range stay exact. */
export function preserveApplicationJson(payload: string): unknown {
  return JSON.parse(payload.replace(DECIMAL_PATTERN, '"$1":"$2"')) as unknown
}
