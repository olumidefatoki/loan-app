import { z } from 'zod'
import { compareDecimal, isZeroDecimal } from '../decimals'

const MONEY_MAX = '9999999999999.99'
const CODE = /^[A-Z][A-Z0-9_]{0,39}$/
const ROLE = /^[A-Z][A-Z0-9_]{0,63}$/
const PRODUCT_CODE = /^[A-Z][A-Z0-9_]{1,31}$/
const MONEY = /^\d+(\.\d{1,2})?$/
const RATE = /^\d+(\.\d{1,4})?$/

const CATEGORY = [
  'PERSONAL',
  'SALARY_ADVANCE',
  'EMERGENCY',
  'MICROENTERPRISE',
  'SME_WORKING_CAPITAL',
  'BUSINESS_EXPANSION',
  'INVENTORY_FINANCING',
  'ASSET_FINANCING',
  'AGRICULTURAL',
  'SECURED',
  'UNSECURED',
] as const

const feeSchema = z.object({
  feeType: z.string(),
  name: z.string(),
  calculation: z.string(),
  amount: z.string(),
  rate: z.string(),
})

const documentSchema = z.object({
  documentCode: z.string(),
  documentName: z.string(),
  required: z.boolean(),
})

const eligibilitySchema = z.object({
  ruleCode: z.string(),
  description: z.string(),
})

const collateralSchema = z.object({
  collateralType: z.string(),
  description: z.string(),
  mandatory: z.boolean(),
  minimumCoveragePercent: z.string(),
})

const approvalSchema = z.object({
  stepOrder: z.string(),
  roleCode: z.string(),
  description: z.string(),
})

const formObject = z.object({
  productCode: z.string(),
  category: z.string(),
  changeReason: z.string(),
  productName: z.string(),
  description: z.string(),
  customerSegment: z.string(),
  minimumAmount: z.string(),
  maximumAmount: z.string(),
  minimumTenure: z.string(),
  maximumTenure: z.string(),
  tenureUnit: z.string(),
  interestRate: z.string(),
  interestMethod: z.string(),
  interestPeriod: z.string(),
  repaymentFrequency: z.string(),
  dayCountConvention: z.string(),
  roundingPrecision: z.string(),
  roundingMethod: z.string(),
  gracePeriodDays: z.string(),
  earlyRepaymentRule: z.string(),
  earlyRepaymentFeeRate: z.string(),
  guarantorRequired: z.boolean(),
  minimumGuarantors: z.string(),
  guarantorNotes: z.string(),
  creditBureauRequired: z.boolean(),
  minimumBureauScore: z.string(),
  penaltyBasis: z.string(),
  penaltyRate: z.string(),
  penaltyAmount: z.string(),
  penaltyGraceDays: z.string(),
  fees: z.array(feeSchema),
  documents: z.array(documentSchema),
  eligibilityRules: z.array(eligibilitySchema),
  collateralRules: z.array(collateralSchema),
  approvalRules: z.array(approvalSchema),
})

export type ProductFormValues = z.infer<typeof formObject>

type Mode = 'create' | 'update' | 'open'

function issue(ctx: z.RefinementCtx, path: (string | number)[], message: string) {
  ctx.addIssue({ code: 'custom', path, message })
}

function requiredText(value: string, max: number, path: (string | number)[], label: string, ctx: z.RefinementCtx): string | null {
  const trimmed = value.trim()
  if (trimmed.length === 0) {
    issue(ctx, path, `${label} is required`)
    return null
  }
  if (trimmed.length > max) {
    issue(ctx, path, `${label} must be at most ${max} characters`)
    return null
  }
  return trimmed
}

function optionalText(value: string, max: number, path: (string | number)[], label: string, ctx: z.RefinementCtx): boolean {
  const trimmed = value.trim()
  if (trimmed.length > max) {
    issue(ctx, path, `${label} must be at most ${max} characters`)
    return false
  }
  return true
}

function oneOf(value: string, allowed: readonly string[], path: (string | number)[], label: string, ctx: z.RefinementCtx): string | null {
  const normalised = value.trim().toUpperCase()
  if (!allowed.includes(normalised)) {
    issue(ctx, path, `Unsupported ${label}`)
    return null
  }
  return normalised
}

function codeValue(value: string, pattern: RegExp, path: (string | number)[], label: string, ctx: z.RefinementCtx): string | null {
  const normalised = value.trim().toUpperCase()
  if (normalised.length === 0) {
    issue(ctx, path, `${label} is required`)
    return null
  }
  if (!pattern.test(normalised)) {
    issue(ctx, path, `${label} must be an uppercase code`)
    return null
  }
  return normalised
}

function moneyValue(value: string, path: (string | number)[], label: string, required: boolean, ctx: z.RefinementCtx): string | null {
  const trimmed = value.trim()
  if (trimmed.length === 0) {
    if (required) {
      issue(ctx, path, `${label} is required`)
    }
    return null
  }
  if (!MONEY.test(trimmed)) {
    issue(ctx, path, `${label} must have at most 2 decimal places`)
    return null
  }
  if (compareDecimal(trimmed, MONEY_MAX) > 0) {
    issue(ctx, path, `${label} must be at most ${MONEY_MAX}`)
    return null
  }
  return trimmed
}

function rateValue(value: string, path: (string | number)[], label: string, required: boolean, ctx: z.RefinementCtx): string | null {
  const trimmed = value.trim()
  if (trimmed.length === 0) {
    if (required) {
      issue(ctx, path, `${label} is required`)
    }
    return null
  }
  if (!RATE.test(trimmed)) {
    issue(ctx, path, `${label} must have at most 4 decimal places`)
    return null
  }
  return trimmed
}

function integerValue(value: string, min: number, max: number, path: (string | number)[], label: string, ctx: z.RefinementCtx): number | null {
  if (!/^\d+$/.test(value.trim())) {
    issue(ctx, path, `${label} is required`)
    return null
  }
  const parsed = Number(value.trim())
  if (!Number.isSafeInteger(parsed) || parsed < min || parsed > max) {
    issue(ctx, path, `${label} must be between ${min} and ${max}`)
    return null
  }
  return parsed
}

function withinRate(value: string | null, path: (string | number)[], label: string, ctx: z.RefinementCtx) {
  if (value != null && (compareDecimal(value, '0') < 0 || compareDecimal(value, '100') > 0)) {
    issue(ctx, path, `${label} must be between 0 and 100`)
  }
}

function tenureDays(tenure: number, unit: string): number {
  if (unit === 'WEEKS') {
    return tenure * 7
  }
  if (unit === 'MONTHS') {
    return tenure * 31
  }
  return tenure
}

function validateFees(values: ProductFormValues, ctx: z.RefinementCtx) {
  if (values.fees.length > 30) {
    issue(ctx, ['fees'], 'A product version accepts at most 30 fees')
    return
  }
  const names = new Set<string>()
  values.fees.forEach((fee, index) => {
    const prefix = ['fees', index] as const
    oneOf(fee.feeType, ['PROCESSING', 'MANAGEMENT'], [...prefix, 'feeType'], 'fee type', ctx)
    const name = requiredText(fee.name, 120, [...prefix, 'name'], 'Fee name', ctx)
    const calculation = oneOf(fee.calculation, ['FLAT_AMOUNT', 'PERCENTAGE'], [...prefix, 'calculation'], 'fee calculation', ctx)
    if (name && names.has(name.toLowerCase())) {
      issue(ctx, [...prefix, 'name'], 'Fee name must be unique')
    }
    if (name) {
      names.add(name.toLowerCase())
    }
    const amount = moneyValue(fee.amount, [...prefix, 'amount'], 'Fee amount', false, ctx)
    const rate = rateValue(fee.rate, [...prefix, 'rate'], 'Fee rate', false, ctx)
    if (calculation === 'FLAT_AMOUNT') {
      if (amount == null || compareDecimal(amount, '0') < 0) {
        issue(ctx, [...prefix, 'amount'], 'Flat fee amount must be zero or greater')
      }
      if (rate != null) {
        issue(ctx, [...prefix, 'rate'], 'Flat fee uses amount')
      }
    }
    if (calculation === 'PERCENTAGE') {
      if (rate == null || compareDecimal(rate, '0') < 0 || compareDecimal(rate, '100') > 0) {
        issue(ctx, [...prefix, 'rate'], 'Percentage fee rate must be between 0 and 100')
      }
      if (amount != null) {
        issue(ctx, [...prefix, 'amount'], 'Percentage fee uses rate')
      }
    }
  })
}

function validateDocuments(values: ProductFormValues, ctx: z.RefinementCtx) {
  if (values.documents.length > 30) {
    issue(ctx, ['documents'], 'A product version accepts at most 30 documents')
    return
  }
  const codes = new Set<string>()
  values.documents.forEach((document, index) => {
    const prefix = ['documents', index] as const
    const code = codeValue(document.documentCode, CODE, [...prefix, 'documentCode'], 'Document code', ctx)
    requiredText(document.documentName, 160, [...prefix, 'documentName'], 'Document name', ctx)
    if (code && codes.has(code)) {
      issue(ctx, [...prefix, 'documentCode'], 'Document code must be unique')
    }
    if (code) {
      codes.add(code)
    }
  })
}

function validateEligibility(values: ProductFormValues, ctx: z.RefinementCtx) {
  if (values.eligibilityRules.length > 30) {
    issue(ctx, ['eligibilityRules'], 'A product version accepts at most 30 eligibility rules')
    return
  }
  const codes = new Set<string>()
  values.eligibilityRules.forEach((rule, index) => {
    const prefix = ['eligibilityRules', index] as const
    const code = codeValue(rule.ruleCode, CODE, [...prefix, 'ruleCode'], 'Eligibility rule code', ctx)
    requiredText(rule.description, 1000, [...prefix, 'description'], 'Eligibility description', ctx)
    if (code && codes.has(code)) {
      issue(ctx, [...prefix, 'ruleCode'], 'Eligibility rule code must be unique')
    }
    if (code) {
      codes.add(code)
    }
  })
}

function validateCollateral(values: ProductFormValues, category: string | null, ctx: z.RefinementCtx) {
  if (values.collateralRules.length > 30) {
    issue(ctx, ['collateralRules'], 'A product version accepts at most 30 collateral rules')
    return
  }
  if (category === 'UNSECURED' && values.collateralRules.length > 0) {
    issue(ctx, ['collateralRules'], 'An unsecured product has no collateral rules')
    return
  }
  const types = new Set<string>()
  let mandatory = false
  values.collateralRules.forEach((rule, index) => {
    const prefix = ['collateralRules', index] as const
    const type = codeValue(rule.collateralType, CODE, [...prefix, 'collateralType'], 'Collateral type', ctx)
    optionalText(rule.description, 500, [...prefix, 'description'], 'Collateral description', ctx)
    const coverage = moneyValue(rule.minimumCoveragePercent, [...prefix, 'minimumCoveragePercent'], 'Coverage percent', false, ctx)
    if (type && types.has(type)) {
      issue(ctx, [...prefix, 'collateralType'], 'Collateral type must be unique')
    }
    if (type) {
      types.add(type)
    }
    if (rule.mandatory) {
      mandatory = true
      if (coverage == null || compareDecimal(coverage, '0') <= 0 || compareDecimal(coverage, '100') > 0) {
        issue(ctx, [...prefix, 'minimumCoveragePercent'], 'Mandatory collateral needs a coverage percent from 0.01 to 100')
      }
    } else if (coverage != null && (compareDecimal(coverage, '0') < 0 || compareDecimal(coverage, '100') > 0)) {
      issue(ctx, [...prefix, 'minimumCoveragePercent'], 'Coverage percent must be between 0 and 100')
    }
  })
  if (category === 'SECURED' && !mandatory) {
    issue(ctx, ['collateralRules'], 'A secured product needs at least one mandatory collateral rule')
  }
}

function validateApprovals(values: ProductFormValues, ctx: z.RefinementCtx) {
  if (values.approvalRules.length > 20) {
    issue(ctx, ['approvalRules'], 'A product version accepts at most 20 approval steps')
    return
  }
  const steps = new Set<number>()
  values.approvalRules.forEach((rule, index) => {
    const prefix = ['approvalRules', index] as const
    codeValue(rule.roleCode, ROLE, [...prefix, 'roleCode'], 'Role code', ctx)
    optionalText(rule.description, 500, [...prefix, 'description'], 'Approval description', ctx)
    const step = integerValue(rule.stepOrder, 1, 20, [...prefix, 'stepOrder'], 'Approval step', ctx)
    if (step != null && steps.has(step)) {
      issue(ctx, [...prefix, 'stepOrder'], 'Approval step order must be unique')
    }
    if (step != null) {
      steps.add(step)
    }
  })
  const ordered = [...steps].sort((left, right) => left - right)
  for (let index = 0; index < ordered.length; index += 1) {
    if (ordered[index] !== index + 1) {
      issue(ctx, ['approvalRules'], 'Approval steps must start at 1 and increase by one')
      break
    }
  }
}

export function productFormSchema(mode: Mode) {
  return formObject.superRefine((values, ctx) => {
    if (mode === 'create') {
      const code = values.productCode.trim().toUpperCase()
      if (!PRODUCT_CODE.test(code)) {
        issue(ctx, ['productCode'], 'Product code must be an uppercase code')
      }
    }
    const category = oneOf(values.category, CATEGORY, ['category'], 'category', ctx)
    if (mode === 'open' && values.changeReason.trim().length === 0) {
      issue(ctx, ['changeReason'], 'Enter a reason for this version')
    }
    if (values.changeReason.trim().length > 500) {
      issue(ctx, ['changeReason'], 'Change reason must be at most 500 characters')
    }
    requiredText(values.productName, 160, ['productName'], 'Product name', ctx)
    optionalText(values.description, 2000, ['description'], 'Description', ctx)
    oneOf(values.customerSegment, ['INDIVIDUAL', 'SME', 'BOTH'], ['customerSegment'], 'customer segment', ctx)
    const minimumAmount = moneyValue(values.minimumAmount, ['minimumAmount'], 'Minimum amount', true, ctx)
    const maximumAmount = moneyValue(values.maximumAmount, ['maximumAmount'], 'Maximum amount', true, ctx)
    if (minimumAmount && maximumAmount && compareDecimal(maximumAmount, minimumAmount) < 0) {
      issue(ctx, ['maximumAmount'], 'Maximum amount must be greater than or equal to minimum amount')
    }
    if (maximumAmount && compareDecimal(maximumAmount, '0') <= 0) {
      issue(ctx, ['maximumAmount'], 'Maximum amount must be greater than zero')
    }
    const minimumTenure = integerValue(values.minimumTenure, 1, 6000, ['minimumTenure'], 'Minimum tenor', ctx)
    const maximumTenure = integerValue(values.maximumTenure, 1, 6000, ['maximumTenure'], 'Maximum tenor', ctx)
    if (minimumTenure != null && maximumTenure != null && maximumTenure < minimumTenure) {
      issue(ctx, ['maximumTenure'], 'Maximum tenor must be greater than or equal to minimum tenor')
    }
    const tenureUnit = oneOf(values.tenureUnit, ['DAYS', 'WEEKS', 'MONTHS'], ['tenureUnit'], 'tenor unit', ctx)
    const interestRate = rateValue(values.interestRate, ['interestRate'], 'Interest rate', true, ctx)
    withinRate(interestRate, ['interestRate'], 'Interest rate', ctx)
    oneOf(values.interestMethod, ['FLAT', 'REDUCING_BALANCE'], ['interestMethod'], 'interest method', ctx)
    oneOf(values.interestPeriod, ['ANNUAL', 'MONTHLY'], ['interestPeriod'], 'interest period', ctx)
    oneOf(values.repaymentFrequency, ['DAILY', 'WEEKLY', 'MONTHLY'], ['repaymentFrequency'], 'repayment frequency', ctx)
    oneOf(values.dayCountConvention, ['ACTUAL_365', 'ACTUAL_360', 'THIRTY_360'], ['dayCountConvention'], 'day count', ctx)
    integerValue(values.roundingPrecision, 0, 6, ['roundingPrecision'], 'Rounding precision', ctx)
    oneOf(values.roundingMethod, ['HALF_UP', 'HALF_EVEN'], ['roundingMethod'], 'rounding method', ctx)
    const grace = integerValue(values.gracePeriodDays, 0, 3660, ['gracePeriodDays'], 'Grace period', ctx)
    if (grace != null && maximumTenure != null && tenureUnit && grace > tenureDays(maximumTenure, tenureUnit)) {
      issue(ctx, ['gracePeriodDays'], 'Grace period must fall within the maximum tenor')
    }
    const earlyRule = oneOf(values.earlyRepaymentRule, ['ALLOWED', 'ALLOWED_WITH_FEE', 'NOT_ALLOWED'], ['earlyRepaymentRule'], 'early repayment rule', ctx)
    const earlyFee = rateValue(values.earlyRepaymentFeeRate, ['earlyRepaymentFeeRate'], 'Early repayment fee rate', false, ctx)
    if (earlyRule === 'ALLOWED_WITH_FEE' && earlyFee == null) {
      issue(ctx, ['earlyRepaymentFeeRate'], 'Early repayment fee rate is required when a fee applies')
    }
    if (earlyRule && earlyRule !== 'ALLOWED_WITH_FEE' && earlyFee != null) {
      issue(ctx, ['earlyRepaymentFeeRate'], 'Early repayment fee rate applies only when the rule is ALLOWED_WITH_FEE')
    }
    withinRate(earlyFee, ['earlyRepaymentFeeRate'], 'Early repayment fee rate', ctx)
    const guarantors = integerValue(values.minimumGuarantors, 0, 20, ['minimumGuarantors'], 'Minimum guarantors', ctx)
    if (values.guarantorRequired && guarantors != null && guarantors < 1) {
      issue(ctx, ['minimumGuarantors'], 'At least one guarantor is required')
    }
    if (!values.guarantorRequired && guarantors != null && guarantors !== 0) {
      issue(ctx, ['minimumGuarantors'], 'Minimum guarantors must be zero when a guarantor is not required')
    }
    optionalText(values.guarantorNotes, 500, ['guarantorNotes'], 'Guarantor notes', ctx)
    const bureauScore = values.minimumBureauScore.trim()
    if (!values.creditBureauRequired && bureauScore.length > 0) {
      issue(ctx, ['minimumBureauScore'], 'Minimum bureau score applies only when a credit bureau check is required')
    }
    if (values.creditBureauRequired && bureauScore.length > 0) {
      integerValue(values.minimumBureauScore, 0, 900, ['minimumBureauScore'], 'Minimum bureau score', ctx)
    }
    const penaltyBasis = oneOf(values.penaltyBasis, ['NONE', 'FLAT_AMOUNT', 'PERCENTAGE_OF_OVERDUE', 'PERCENTAGE_OF_INSTALMENT'], ['penaltyBasis'], 'penalty basis', ctx)
    const penaltyRate = rateValue(values.penaltyRate, ['penaltyRate'], 'Penalty rate', false, ctx)
    const penaltyAmount = moneyValue(values.penaltyAmount, ['penaltyAmount'], 'Penalty amount', false, ctx)
    const rateZero = penaltyRate == null || isZeroDecimal(penaltyRate)
    const amountZero = penaltyAmount == null || isZeroDecimal(penaltyAmount)
    if (penaltyBasis === 'NONE' && (!rateZero || !amountZero)) {
      issue(ctx, ['penaltyBasis'], 'A product without a penalty must have a zero penalty rate and amount')
    }
    if (penaltyBasis === 'FLAT_AMOUNT') {
      if (penaltyAmount == null || compareDecimal(penaltyAmount, '0') <= 0) {
        issue(ctx, ['penaltyAmount'], 'Flat penalty amount must be greater than zero')
      }
      if (!rateZero) {
        issue(ctx, ['penaltyRate'], 'Flat penalty uses penalty amount')
      }
    }
    if (penaltyBasis === 'PERCENTAGE_OF_OVERDUE' || penaltyBasis === 'PERCENTAGE_OF_INSTALMENT') {
      if (penaltyRate == null || compareDecimal(penaltyRate, '0') <= 0 || compareDecimal(penaltyRate, '100') > 0) {
        issue(ctx, ['penaltyRate'], 'Penalty rate must be greater than 0 and at most 100')
      }
      if (!amountZero) {
        issue(ctx, ['penaltyAmount'], 'Percentage penalty uses penalty rate')
      }
    }
    const penaltyGrace = integerValue(values.penaltyGraceDays, 0, 3660, ['penaltyGraceDays'], 'Penalty grace period', ctx)
    if (penaltyGrace != null && maximumTenure != null && tenureUnit && penaltyGrace > tenureDays(maximumTenure, tenureUnit)) {
      issue(ctx, ['penaltyGraceDays'], 'Penalty grace period must fall within the maximum tenor')
    }
    validateFees(values, ctx)
    validateDocuments(values, ctx)
    validateEligibility(values, ctx)
    validateCollateral(values, category, ctx)
    validateApprovals(values, ctx)
  })
}

export function emptyProductForm(): ProductFormValues {
  return {
    productCode: '',
    category: 'PERSONAL',
    changeReason: '',
    productName: '',
    description: '',
    customerSegment: 'INDIVIDUAL',
    minimumAmount: '',
    maximumAmount: '',
    minimumTenure: '1',
    maximumTenure: '12',
    tenureUnit: 'MONTHS',
    interestRate: '',
    interestMethod: 'REDUCING_BALANCE',
    interestPeriod: 'ANNUAL',
    repaymentFrequency: 'MONTHLY',
    dayCountConvention: 'ACTUAL_365',
    roundingPrecision: '2',
    roundingMethod: 'HALF_UP',
    gracePeriodDays: '0',
    earlyRepaymentRule: 'ALLOWED',
    earlyRepaymentFeeRate: '',
    guarantorRequired: false,
    minimumGuarantors: '0',
    guarantorNotes: '',
    creditBureauRequired: false,
    minimumBureauScore: '',
    penaltyBasis: 'NONE',
    penaltyRate: '',
    penaltyAmount: '',
    penaltyGraceDays: '0',
    fees: [],
    documents: [],
    eligibilityRules: [],
    collateralRules: [],
    approvalRules: [],
  }
}
