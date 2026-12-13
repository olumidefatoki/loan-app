import { asDecimal } from './decimals'
import { emptyProductForm, type ProductFormValues } from './schemas'
import type {
  ApprovalRequest,
  CollateralRequest,
  CommercialTermsRequest,
  CreateLoanProductRequest,
  CreateLoanProductVersionRequest,
  DocumentRequest,
  EligibilityRequest,
  FeeRequest,
  LoanProduct,
  LoanProductVersion,
} from './types'

function blankToNull(value: string): string | null {
  const trimmed = value.trim()
  return trimmed.length === 0 ? null : trimmed
}

function upper(value: string): string {
  return value.trim().toUpperCase()
}

function integer(value: string): number {
  return Number(value.trim())
}

function optionalInteger(value: string): number | null {
  const trimmed = value.trim()
  return trimmed.length === 0 ? null : Number(trimmed)
}

export function toTerms(values: ProductFormValues): CommercialTermsRequest {
  const fees: FeeRequest[] = values.fees.map((fee) => {
    const calculation = upper(fee.calculation)
    return {
      feeType: upper(fee.feeType),
      name: fee.name.trim(),
      calculation,
      amount: calculation === 'FLAT_AMOUNT' ? blankToNull(fee.amount) : null,
      rate: calculation === 'PERCENTAGE' ? blankToNull(fee.rate) : null,
    }
  })
  const documents: DocumentRequest[] = values.documents.map((document) => ({
    documentCode: upper(document.documentCode),
    documentName: document.documentName.trim(),
    required: document.required,
  }))
  const eligibilityRules: EligibilityRequest[] = values.eligibilityRules.map((rule) => ({
    ruleCode: upper(rule.ruleCode),
    description: rule.description.trim(),
  }))
  const collateralRules: CollateralRequest[] = values.collateralRules.map((rule) => ({
    collateralType: upper(rule.collateralType),
    description: blankToNull(rule.description),
    mandatory: rule.mandatory,
    minimumCoveragePercent: blankToNull(rule.minimumCoveragePercent),
  }))
  const approvalRules: ApprovalRequest[] = values.approvalRules.map((rule) => ({
    stepOrder: integer(rule.stepOrder),
    roleCode: upper(rule.roleCode),
    description: blankToNull(rule.description),
  }))
  const earlyRule = upper(values.earlyRepaymentRule)
  const penaltyBasis = upper(values.penaltyBasis)
  return {
    productName: values.productName.trim(),
    description: blankToNull(values.description),
    customerSegment: upper(values.customerSegment),
    minimumAmount: values.minimumAmount.trim(),
    maximumAmount: values.maximumAmount.trim(),
    minimumTenure: integer(values.minimumTenure),
    maximumTenure: integer(values.maximumTenure),
    tenureUnit: upper(values.tenureUnit),
    interestRate: values.interestRate.trim(),
    interestMethod: upper(values.interestMethod),
    interestPeriod: upper(values.interestPeriod),
    repaymentFrequency: upper(values.repaymentFrequency),
    dayCountConvention: upper(values.dayCountConvention),
    roundingPrecision: integer(values.roundingPrecision),
    roundingMethod: upper(values.roundingMethod),
    gracePeriodDays: integer(values.gracePeriodDays),
    earlyRepaymentRule: earlyRule,
    earlyRepaymentFeeRate: earlyRule === 'ALLOWED_WITH_FEE' ? blankToNull(values.earlyRepaymentFeeRate) : null,
    guarantorRequired: values.guarantorRequired,
    minimumGuarantors: integer(values.minimumGuarantors),
    guarantorNotes: blankToNull(values.guarantorNotes),
    creditBureauRequired: values.creditBureauRequired,
    minimumBureauScore: values.creditBureauRequired ? optionalInteger(values.minimumBureauScore) : null,
    penaltyBasis,
    penaltyRate: penaltyBasis === 'FLAT_AMOUNT' || penaltyBasis === 'NONE' ? null : blankToNull(values.penaltyRate),
    penaltyAmount: penaltyBasis === 'FLAT_AMOUNT' ? blankToNull(values.penaltyAmount) : null,
    penaltyGraceDays: integer(values.penaltyGraceDays),
    fees,
    documents,
    eligibilityRules,
    collateralRules,
    approvalRules,
  }
}

export function toCreateRequest(values: ProductFormValues): CreateLoanProductRequest {
  return {
    productCode: upper(values.productCode),
    category: upper(values.category),
    terms: toTerms(values),
  }
}

export function toVersionRequest(values: ProductFormValues): CreateLoanProductVersionRequest {
  return {
    changeReason: blankToNull(values.changeReason),
    terms: toTerms(values),
  }
}

function decimalField(value: string | number | null | undefined): string {
  return asDecimal(value) ?? ''
}

export function formFromVersion(product: LoanProduct, version: LoanProductVersion, changeReason = ''): ProductFormValues {
  const base = emptyProductForm()
  return {
    ...base,
    productCode: product.productCode ?? '',
    category: product.category ?? base.category,
    changeReason,
    productName: version.productName ?? '',
    description: version.description ?? '',
    customerSegment: version.customerSegment ?? base.customerSegment,
    minimumAmount: decimalField(version.minimumAmount),
    maximumAmount: decimalField(version.maximumAmount),
    minimumTenure: version.minimumTenure == null ? '' : String(version.minimumTenure),
    maximumTenure: version.maximumTenure == null ? '' : String(version.maximumTenure),
    tenureUnit: version.tenureUnit ?? base.tenureUnit,
    interestRate: decimalField(version.interestRate),
    interestMethod: version.interestMethod ?? base.interestMethod,
    interestPeriod: version.interestPeriod ?? base.interestPeriod,
    repaymentFrequency: version.repaymentFrequency ?? base.repaymentFrequency,
    dayCountConvention: version.dayCountConvention ?? base.dayCountConvention,
    roundingPrecision: version.roundingPrecision == null ? base.roundingPrecision : String(version.roundingPrecision),
    roundingMethod: version.roundingMethod ?? base.roundingMethod,
    gracePeriodDays: version.gracePeriodDays == null ? '0' : String(version.gracePeriodDays),
    earlyRepaymentRule: version.earlyRepaymentRule ?? base.earlyRepaymentRule,
    earlyRepaymentFeeRate: decimalField(version.earlyRepaymentFeeRate),
    guarantorRequired: Boolean(version.guarantorRequired),
    minimumGuarantors: version.minimumGuarantors == null ? '0' : String(version.minimumGuarantors),
    guarantorNotes: version.guarantorNotes ?? '',
    creditBureauRequired: Boolean(version.creditBureauRequired),
    minimumBureauScore: version.minimumBureauScore == null ? '' : String(version.minimumBureauScore),
    penaltyBasis: version.penaltyBasis ?? base.penaltyBasis,
    penaltyRate: decimalField(version.penaltyRate),
    penaltyAmount: decimalField(version.penaltyAmount),
    penaltyGraceDays: version.penaltyGraceDays == null ? '0' : String(version.penaltyGraceDays),
    fees: (version.fees ?? []).map((fee) => ({
      feeType: fee.feeType ?? 'PROCESSING',
      name: fee.name ?? '',
      calculation: fee.calculation ?? 'FLAT_AMOUNT',
      amount: decimalField(fee.amount),
      rate: decimalField(fee.rate),
    })),
    documents: (version.documents ?? []).map((document) => ({
      documentCode: document.documentCode ?? '',
      documentName: document.documentName ?? '',
      required: Boolean(document.required),
    })),
    eligibilityRules: (version.eligibilityRules ?? []).map((rule) => ({
      ruleCode: rule.ruleCode ?? '',
      description: rule.description ?? '',
    })),
    collateralRules: (version.collateralRules ?? []).map((rule) => ({
      collateralType: rule.collateralType ?? '',
      description: rule.description ?? '',
      mandatory: Boolean(rule.mandatory),
      minimumCoveragePercent: decimalField(rule.minimumCoveragePercent),
    })),
    approvalRules: (version.approvalRules ?? []).map((rule) => ({
      stepOrder: rule.stepOrder == null ? '' : String(rule.stepOrder),
      roleCode: rule.roleCode ?? '',
      description: rule.description ?? '',
    })),
  }
}

export function termsFromVersion(version: LoanProductVersion): CommercialTermsRequest {
  return toTerms(formFromVersion({ category: 'PERSONAL', productCode: 'TEMP' }, version))
}
