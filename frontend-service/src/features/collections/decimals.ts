const DECIMAL_KEYS = [
  'amount',
  'collectionExposure',
  'collectionRate',
  'contractualDue',
  'defaultRate',
  'denominatorOutstandingPrincipal',
  'fees',
  'interest',
  'interestRate',
  'nonPerformingPrincipal',
  'outstandingInterest',
  'outstandingInterestAfter',
  'outstandingInterestBefore',
  'outstandingPrincipal',
  'outstandingPrincipalAfter',
  'outstandingPrincipalBefore',
  'overdueAmount',
  'overdueAtDecision',
  'overdueAtRequest',
  'overduePrincipal',
  'par30',
  'par30Principal',
  'par60',
  'par60Principal',
  'par90',
  'par90Principal',
  'partialSettlementAmount',
  'penalties',
  'postedRepaymentCash',
  'principal',
  'ratio',
  'reconciliationDifference',
  'recoveredAmount',
  'recoveryAmount',
  'revisedInstalment',
] as const

const DECIMAL_PATTERN = new RegExp(
  `"(${DECIMAL_KEYS.join('|')})"\\s*:\\s*(-?\\d+(?:\\.\\d+)?(?:[eE][+-]?\\d+)?)`,
  'g',
)

/** Parses collections and reporting JSON while keeping money and ratio fields as strings. */
export function preserveDecimalJson(payload: string): unknown {
  return JSON.parse(payload.replace(DECIMAL_PATTERN, '"$1":"$2"')) as unknown
}
