import { formatMoney } from '../../utils/money'
import { formatTimestamp } from '../../utils/time'
import { asDecimal } from './decimals'
import {
  CATEGORIES,
  DAY_COUNTS,
  EARLY_REPAYMENT_RULES,
  FEE_CALCULATIONS,
  FEE_TYPES,
  INTEREST_METHODS,
  INTEREST_PERIODS,
  PENALTY_BASES,
  REPAYMENT_FREQUENCIES,
  ROUNDING_METHODS,
  SEGMENTS,
  TENURE_UNITS,
  optionLabel,
} from './labels'
import type { LoanProductVersion } from './types'

export const PLATFORM_CURRENCY = 'NGN'

export type Fact = {
  label: string
  value: string
}

export function textOr(value: string | number | null | undefined, fallback = 'Not supplied'): string {
  if (value == null) {
    return fallback
  }
  const text = String(value).trim()
  return text.length === 0 ? fallback : text
}

export function moneyLabel(value: string | number | null | undefined, currency = PLATFORM_CURRENCY): string {
  const text = asDecimal(value)
  if (!text) {
    return 'Not supplied'
  }
  return formatMoney(text, currency)
}

export function rateLabel(value: string | number | null | undefined): string {
  const text = asDecimal(value)
  if (!text) {
    return 'Not supplied'
  }
  return `${text}%`
}

export function yesNo(value: boolean | null | undefined): string {
  if (value == null) {
    return 'Not supplied'
  }
  return value ? 'Yes' : 'No'
}

export function whenLabel(value: string | null | undefined): string {
  return formatTimestamp(value)
}

function tenureLabel(minimum: string | number | null | undefined, maximum: string | number | null | undefined, unit: string | null | undefined): string {
  if (minimum == null || maximum == null) {
    return 'Not supplied'
  }
  return `${minimum} to ${maximum} ${optionLabel(TENURE_UNITS, unit).toLowerCase()}`
}

export function versionFacts(version: LoanProductVersion): Fact[] {
  const currency = version.currencyCode || PLATFORM_CURRENCY
  return [
    { label: 'Product name', value: textOr(version.productName) },
    { label: 'Description', value: textOr(version.description) },
    { label: 'Version', value: textOr(version.versionNumber) },
    { label: 'Version status', value: textOr(version.status) },
    { label: 'Customer segment', value: optionLabel(SEGMENTS, version.customerSegment) },
    { label: 'Currency', value: currency },
    { label: 'Minimum amount', value: moneyLabel(version.minimumAmount, currency) },
    { label: 'Maximum amount', value: moneyLabel(version.maximumAmount, currency) },
    { label: 'Tenor', value: tenureLabel(version.minimumTenure, version.maximumTenure, version.tenureUnit) },
    { label: 'Interest method', value: optionLabel(INTEREST_METHODS, version.interestMethod) },
    { label: 'Interest rate', value: rateLabel(version.interestRate) },
    { label: 'Interest period', value: optionLabel(INTEREST_PERIODS, version.interestPeriod) },
    { label: 'Day count', value: optionLabel(DAY_COUNTS, version.dayCountConvention) },
    { label: 'Rounding', value: `${textOr(version.roundingPrecision)} decimal places, ${optionLabel(ROUNDING_METHODS, version.roundingMethod).toLowerCase()}` },
    { label: 'Repayment frequency', value: optionLabel(REPAYMENT_FREQUENCIES, version.repaymentFrequency) },
    { label: 'Grace period', value: version.gracePeriodDays == null ? 'Not supplied' : `${version.gracePeriodDays} days` },
    { label: 'Early repayment', value: optionLabel(EARLY_REPAYMENT_RULES, version.earlyRepaymentRule) },
    { label: 'Early repayment fee', value: rateLabel(version.earlyRepaymentFeeRate) },
    { label: 'Guarantor required', value: yesNo(version.guarantorRequired) },
    { label: 'Minimum guarantors', value: textOr(version.minimumGuarantors) },
    { label: 'Guarantor notes', value: textOr(version.guarantorNotes) },
    { label: 'Credit bureau required', value: yesNo(version.creditBureauRequired) },
    { label: 'Minimum bureau score', value: textOr(version.minimumBureauScore) },
    { label: 'Late payment penalty', value: optionLabel(PENALTY_BASES, version.penaltyBasis) },
    { label: 'Penalty rate', value: rateLabel(version.penaltyRate) },
    { label: 'Penalty amount', value: moneyLabel(version.penaltyAmount, currency) },
    { label: 'Penalty grace', value: version.penaltyGraceDays == null ? 'Not supplied' : `${version.penaltyGraceDays} days` },
    { label: 'Change reason', value: textOr(version.changeReason) },
    { label: 'Effective from', value: whenLabel(version.effectiveFrom) },
    { label: 'Effective to', value: whenLabel(version.effectiveTo) },
  ]
}

export function formPreviewFacts(values: {
  productCode?: string | null
  category?: string | null
  productName?: string | null
  description?: string | null
  customerSegment?: string | null
  minimumAmount?: string | null
  maximumAmount?: string | null
  minimumTenure?: string | null
  maximumTenure?: string | null
  tenureUnit?: string | null
  interestMethod?: string | null
  interestRate?: string | null
  interestPeriod?: string | null
  repaymentFrequency?: string | null
  gracePeriodDays?: string | null
  penaltyBasis?: string | null
  penaltyAmount?: string | null
  penaltyRate?: string | null
  fees?: readonly unknown[] | null
  eligibilityRules?: readonly unknown[] | null
  documents?: readonly unknown[] | null
  collateralRules?: readonly unknown[] | null
  guarantorRequired?: boolean | null
}): Fact[] {
  return [
    { label: 'Product code', value: textOr(values.productCode) },
    { label: 'Classification', value: optionLabel(CATEGORIES, values.category) },
    { label: 'Product name', value: textOr(values.productName) },
    { label: 'Description', value: textOr(values.description) },
    { label: 'Customer segment', value: optionLabel(SEGMENTS, values.customerSegment) },
    { label: 'Currency', value: PLATFORM_CURRENCY },
    { label: 'Minimum amount', value: moneyLabel(values.minimumAmount) },
    { label: 'Maximum amount', value: moneyLabel(values.maximumAmount) },
    { label: 'Tenor', value: tenureLabel(values.minimumTenure, values.maximumTenure, values.tenureUnit) },
    { label: 'Interest method', value: optionLabel(INTEREST_METHODS, values.interestMethod) },
    { label: 'Interest rate', value: rateLabel(values.interestRate) },
    { label: 'Interest period', value: optionLabel(INTEREST_PERIODS, values.interestPeriod) },
    { label: 'Repayment frequency', value: optionLabel(REPAYMENT_FREQUENCIES, values.repaymentFrequency) },
    { label: 'Grace period', value: values.gracePeriodDays ? `${values.gracePeriodDays} days` : 'Not supplied' },
    { label: 'Late payment penalty', value: optionLabel(PENALTY_BASES, values.penaltyBasis) },
    { label: 'Penalty amount', value: moneyLabel(values.penaltyAmount) },
    { label: 'Penalty rate', value: rateLabel(values.penaltyRate) },
    { label: 'Fees', value: String(values.fees?.length ?? 0) },
    { label: 'Eligibility rules', value: String(values.eligibilityRules?.length ?? 0) },
    { label: 'Required documents', value: String(values.documents?.length ?? 0) },
    { label: 'Collateral rules', value: String(values.collateralRules?.length ?? 0) },
    { label: 'Guarantor required', value: yesNo(values.guarantorRequired) },
  ]
}

export function feeValueLabel(fee: { calculation?: string | null; amount?: string | number | null; rate?: string | number | null }, currency = PLATFORM_CURRENCY): string {
  if (fee.calculation === 'PERCENTAGE') {
    return rateLabel(fee.rate)
  }
  return moneyLabel(fee.amount, currency)
}

export function feeTypeLabel(value: string | null | undefined): string {
  return optionLabel(FEE_TYPES, value)
}

export function feeCalculationLabel(value: string | null | undefined): string {
  return optionLabel(FEE_CALCULATIONS, value)
}

export function collectErrorMessages(errors: unknown): string[] {
  const messages: string[] = []
  walkErrors(errors, messages)
  return [...new Set(messages)]
}

function walkErrors(value: unknown, messages: string[]) {
  if (!value || typeof value !== 'object') {
    return
  }
  if (Array.isArray(value)) {
    for (const item of value) {
      walkErrors(item, messages)
    }
    return
  }
  const record = value as Record<string, unknown>
  if (typeof record.message === 'string' && record.message.trim().length > 0) {
    messages.push(record.message)
  }
  for (const [key, child] of Object.entries(record)) {
    if (key === 'message' || key === 'type' || key === 'ref') {
      continue
    }
    walkErrors(child, messages)
  }
}
