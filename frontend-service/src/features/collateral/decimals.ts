const DECIMAL_KEYS = [
  'marketValue',
  'forcedSaleValue',
  'eligibleLendingValue',
  'lendingRatio',
  'allocatedAmount',
  'availableAmount',
  'coverAmount',
  'amount',
  'monthlyIncome',
  'monthlyObligations',
  'calculatedEligibleValue',
  'acceptedEligibleValue',
  'coverageRatio',
  'facilityAmount',
  'totalAllocated',
] as const

const DECIMAL_PATTERN = new RegExp(
  `"(${DECIMAL_KEYS.join('|')})"\\s*:\\s*(-?\\d+(?:\\.\\d+)?(?:[eE][+-]?\\d+)?)`,
  'g',
)

/** Parses collateral JSON while keeping money and ratio fields as strings. */
export function preserveDecimalJson(payload: string): unknown {
  return JSON.parse(payload.replace(DECIMAL_PATTERN, '"$1":"$2"')) as unknown
}
