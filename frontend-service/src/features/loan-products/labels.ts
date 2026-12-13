export type Option = {
  value: string
  label: string
}

export const PRODUCT_STATUSES = [
  'DRAFT',
  'PENDING_APPROVAL',
  'APPROVED',
  'ACTIVE',
  'SUSPENDED',
  'DEACTIVATED',
  'SUPERSEDED',
] as const

export const CATEGORIES: readonly Option[] = [
  { value: 'PERSONAL', label: 'Personal' },
  { value: 'SALARY_ADVANCE', label: 'Salary advance' },
  { value: 'EMERGENCY', label: 'Emergency' },
  { value: 'MICROENTERPRISE', label: 'Microenterprise' },
  { value: 'SME_WORKING_CAPITAL', label: 'SME working capital' },
  { value: 'BUSINESS_EXPANSION', label: 'Business expansion' },
  { value: 'INVENTORY_FINANCING', label: 'Inventory financing' },
  { value: 'ASSET_FINANCING', label: 'Asset financing' },
  { value: 'AGRICULTURAL', label: 'Agricultural' },
  { value: 'SECURED', label: 'Secured' },
  { value: 'UNSECURED', label: 'Unsecured' },
]

export const SEGMENTS: readonly Option[] = [
  { value: 'INDIVIDUAL', label: 'Individual' },
  { value: 'SME', label: 'SME' },
  { value: 'BOTH', label: 'Individual and SME' },
]

export const TENURE_UNITS: readonly Option[] = [
  { value: 'DAYS', label: 'Days' },
  { value: 'WEEKS', label: 'Weeks' },
  { value: 'MONTHS', label: 'Months' },
]

export const INTEREST_METHODS: readonly Option[] = [
  { value: 'FLAT', label: 'Flat' },
  { value: 'REDUCING_BALANCE', label: 'Reducing balance' },
]

export const INTEREST_PERIODS: readonly Option[] = [
  { value: 'ANNUAL', label: 'Annual' },
  { value: 'MONTHLY', label: 'Monthly' },
]

export const REPAYMENT_FREQUENCIES: readonly Option[] = [
  { value: 'DAILY', label: 'Daily' },
  { value: 'WEEKLY', label: 'Weekly' },
  { value: 'MONTHLY', label: 'Monthly' },
]

export const DAY_COUNTS: readonly Option[] = [
  { value: 'ACTUAL_365', label: 'Actual/365' },
  { value: 'ACTUAL_360', label: 'Actual/360' },
  { value: 'THIRTY_360', label: '30/360' },
]

export const ROUNDING_METHODS: readonly Option[] = [
  { value: 'HALF_UP', label: 'Half up' },
  { value: 'HALF_EVEN', label: 'Half even' },
]

export const EARLY_REPAYMENT_RULES: readonly Option[] = [
  { value: 'ALLOWED', label: 'Allowed' },
  { value: 'ALLOWED_WITH_FEE', label: 'Allowed with a fee' },
  { value: 'NOT_ALLOWED', label: 'Not allowed' },
]

export const PENALTY_BASES: readonly Option[] = [
  { value: 'NONE', label: 'No late payment penalty' },
  { value: 'FLAT_AMOUNT', label: 'Flat amount' },
  { value: 'PERCENTAGE_OF_OVERDUE', label: 'Percentage of overdue amount' },
  { value: 'PERCENTAGE_OF_INSTALMENT', label: 'Percentage of instalment' },
]

export const FEE_TYPES: readonly Option[] = [
  { value: 'PROCESSING', label: 'Processing' },
  { value: 'MANAGEMENT', label: 'Management' },
]

export const FEE_CALCULATIONS: readonly Option[] = [
  { value: 'FLAT_AMOUNT', label: 'Flat amount' },
  { value: 'PERCENTAGE', label: 'Percentage' },
]

export function optionLabel(options: readonly Option[], value: string | null | undefined): string {
  if (!value) {
    return 'Not supplied'
  }
  return options.find((option) => option.value === value)?.label ?? value
}
