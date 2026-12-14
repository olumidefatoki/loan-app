import { z } from 'zod'
import { isUuid } from '../../../utils/ids'
import { employerRequired, insuranceOptional, POLICY_LENDING_RATIO } from '../labels'

const money = z.string().trim().regex(/^\d+(\.\d{1,2})?$/, 'Enter an amount with up to two decimal places')
const optionalMoney = z
  .string()
  .trim()
  .refine((value) => value.length === 0 || /^\d+(\.\d{1,2})?$/.test(value), 'Enter an amount with up to two decimal places')
const dateValue = z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, 'Enter a date')
const optionalDate = z
  .string()
  .trim()
  .refine((value) => value.length === 0 || /^\d{4}-\d{2}-\d{2}$/.test(value), 'Enter a date')
const ratioValue = z
  .string()
  .trim()
  .refine((value) => value.length === 0 || /^(0(\.\d{1,6})?|1(\.0{1,6})?)$/.test(value), 'Enter a ratio from 0.000001 to 1')

const COLLATERAL_TYPE = z.enum([
  'LAND',
  'RESIDENTIAL_PROPERTY',
  'COMMERCIAL_PROPERTY',
  'VEHICLE',
  'EQUIPMENT',
  'MACHINERY',
  'INVENTORY',
  'FIXED_DEPOSIT',
  'RECEIVABLES',
  'OTHER',
])

function issue(ctx: z.RefinementCtx, path: (string | number)[], message: string) {
  ctx.addIssue({ code: 'custom', path, message })
}

function blank(value: string): boolean {
  return value.trim().length === 0
}

function decimalExceeds(value: string, limit: string): boolean {
  const [leftWhole, leftFraction = ''] = value.split('.')
  const [rightWhole, rightFraction = ''] = limit.split('.')
  const scale = Math.max(leftFraction.length, rightFraction.length)
  const left = BigInt((leftWhole || '0') + leftFraction.padEnd(scale, '0'))
  const right = BigInt((rightWhole || '0') + rightFraction.padEnd(scale, '0'))
  return left > right
}

function positive(value: string): boolean {
  return /^0+(\.0+)?$/.test(value) === false
}

function insuranceIssues(
  values: {
    insurerName: string
    policyNumber: string
    coverAmount: string
    insuranceStartDate: string
    insuranceExpiryDate: string
  },
  prefix: (string | number)[],
  ctx: z.RefinementCtx,
) {
  const present = [values.insurerName, values.policyNumber, values.coverAmount, values.insuranceStartDate, values.insuranceExpiryDate].some(
    (value) => value.trim().length > 0,
  )
  if (!present) {
    return
  }
  if (blank(values.insurerName) || values.insurerName.trim().length > 255) {
    issue(ctx, [...prefix, 'insurerName'], 'Enter the insurer name')
  }
  if (blank(values.policyNumber) || values.policyNumber.trim().length > 128) {
    issue(ctx, [...prefix, 'policyNumber'], 'Enter the policy number')
  }
  if (!/^\d+(\.\d{1,2})?$/.test(values.coverAmount.trim()) || !positive(values.coverAmount.trim())) {
    issue(ctx, [...prefix, 'coverAmount'], 'Enter a cover amount greater than zero')
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(values.insuranceStartDate.trim())) {
    issue(ctx, [...prefix, 'insuranceStartDate'], 'Enter the cover start date')
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(values.insuranceExpiryDate.trim())) {
    issue(ctx, [...prefix, 'insuranceExpiryDate'], 'Enter the cover expiry date')
  }
}

const insuranceFields = {
  insurerName: z.string().trim().max(255),
  policyNumber: z.string().trim().max(128),
  coverAmount: optionalMoney,
  insuranceStartDate: optionalDate,
  insuranceExpiryDate: optionalDate,
}

export const registerCollateralSchema = z
  .object({
    customerId: z.string().trim().refine(isUuid, 'Choose a customer'),
    collateralType: COLLATERAL_TYPE,
    description: z.string().trim().min(1, 'Describe the asset').max(1000, 'Use 1000 characters or fewer'),
    ownerName: z.string().trim().min(1, 'Enter the owner').max(255, 'Use 255 characters or fewer'),
    ownerIdentifier: z.string().trim().max(128, 'Use 128 characters or fewer'),
    identificationNumber: z.string().trim().max(128, 'Use 128 characters or fewer'),
    location: z.string().trim().max(500, 'Use 500 characters or fewer'),
    marketValue: money,
    forcedSaleValue: money,
    eligibleLendingValue: optionalMoney,
    valuationDate: dateValue,
    expiryDate: optionalDate,
    valuerName: z.string().trim().min(1, 'Enter the valuation officer').max(255, 'Use 255 characters or fewer'),
    valuerReference: z.string().trim().max(128, 'Use 128 characters or fewer'),
    lendingRatio: ratioValue,
    ...insuranceFields,
  })
  .superRefine((values, ctx) => {
    if (!positive(values.marketValue)) {
      issue(ctx, ['marketValue'], 'Market value must be greater than zero')
    }
    if (!positive(values.forcedSaleValue)) {
      issue(ctx, ['forcedSaleValue'], 'Forced sale value must be greater than zero')
    }
    if (
      /^\d+(\.\d{1,2})?$/.test(values.marketValue) &&
      /^\d+(\.\d{1,2})?$/.test(values.forcedSaleValue) &&
      decimalExceeds(values.forcedSaleValue, values.marketValue)
    ) {
      issue(ctx, ['forcedSaleValue'], 'Forced sale value cannot exceed market value')
    }
    if (values.eligibleLendingValue.length > 0 && !positive(values.eligibleLendingValue)) {
      issue(ctx, ['eligibleLendingValue'], 'Eligible lending value must be greater than zero')
    }
    if (values.lendingRatio.length > 0) {
      if (!positive(values.lendingRatio) || decimalExceeds(values.lendingRatio, '1')) {
        issue(ctx, ['lendingRatio'], 'Lending ratio must be greater than 0 and at most 1')
      } else if (decimalExceeds(values.lendingRatio, POLICY_LENDING_RATIO[values.collateralType])) {
        issue(ctx, ['lendingRatio'], 'Lending ratio cannot exceed the policy ratio for this collateral type')
      }
    }
    const insuranceStarted = [
      values.insurerName,
      values.policyNumber,
      values.coverAmount,
      values.insuranceStartDate,
      values.insuranceExpiryDate,
    ].some((value) => value.trim().length > 0)
    if (!insuranceOptional(values.collateralType) && !insuranceStarted) {
      issue(ctx, ['insurerName'], 'Insurance is required for this collateral type')
    }
    insuranceIssues(values, [], ctx)
  })

export const updateCollateralSchema = z
  .object({
    description: z.string().trim().max(1000, 'Use 1000 characters or fewer'),
    ownerName: z.string().trim().max(255, 'Use 255 characters or fewer'),
    ownerIdentifier: z.string().trim().max(128, 'Use 128 characters or fewer'),
    identificationNumber: z.string().trim().max(128, 'Use 128 characters or fewer'),
    location: z.string().trim().max(500, 'Use 500 characters or fewer'),
    ...insuranceFields,
  })
  .superRefine((values, ctx) => {
    insuranceIssues(values, [], ctx)
  })

export const valuationSchema = z
  .object({
    kind: z.enum(['INITIAL', 'REVALUATION']),
    marketValue: money,
    forcedSaleValue: money,
    eligibleLendingValue: optionalMoney,
    valuationDate: dateValue,
    expiryDate: optionalDate,
    valuerName: z.string().trim().min(1, 'Enter the valuation officer').max(255, 'Use 255 characters or fewer'),
    valuerReference: z.string().trim().max(128, 'Use 128 characters or fewer'),
    lendingRatio: ratioValue,
    collateralType: COLLATERAL_TYPE,
  })
  .superRefine((values, ctx) => {
    if (!positive(values.marketValue)) {
      issue(ctx, ['marketValue'], 'Market value must be greater than zero')
    }
    if (!positive(values.forcedSaleValue)) {
      issue(ctx, ['forcedSaleValue'], 'Forced sale value must be greater than zero')
    }
    if (
      /^\d+(\.\d{1,2})?$/.test(values.marketValue) &&
      /^\d+(\.\d{1,2})?$/.test(values.forcedSaleValue) &&
      decimalExceeds(values.forcedSaleValue, values.marketValue)
    ) {
      issue(ctx, ['forcedSaleValue'], 'Forced sale value cannot exceed market value')
    }
    if (values.lendingRatio.length > 0 && decimalExceeds(values.lendingRatio, POLICY_LENDING_RATIO[values.collateralType])) {
      issue(ctx, ['lendingRatio'], 'Lending ratio cannot exceed the policy ratio for this collateral type')
    }
  })

export const valuationDecisionSchema = z
  .object({
    decision: z.enum(['APPROVE', 'REJECT']),
    reason: z.string().trim().max(500, 'Use 500 characters or fewer'),
  })
  .superRefine((values, ctx) => {
    if (values.decision === 'REJECT' && blank(values.reason)) {
      issue(ctx, ['reason'], 'Enter the reason for rejection')
    }
  })

export const verifyCollateralSchema = z
  .object({
    check: z.enum(['OWNERSHIP', 'DOCUMENTS', 'LEGAL', 'INSURANCE', 'ENCUMBRANCE', 'APPROVE', 'REJECT']),
    outcome: z.string().trim(),
    notes: z.string().trim().max(500, 'Use 500 characters or fewer'),
    encumbranceHolder: z.string().trim().max(255, 'Use 255 characters or fewer'),
    encumbranceReference: z.string().trim().max(128, 'Use 128 characters or fewer'),
    encumbranceAmount: optionalMoney,
  })
  .superRefine((values, ctx) => {
    const needsOutcome = values.check !== 'APPROVE' && values.check !== 'REJECT'
    if (needsOutcome && blank(values.outcome)) {
      issue(ctx, ['outcome'], 'Choose an outcome')
    }
    if ((values.check === 'REJECT' || values.outcome === 'FAILED') && blank(values.notes)) {
      issue(ctx, ['notes'], 'Notes are required')
    }
    if (values.check === 'ENCUMBRANCE' && values.outcome === 'ENCUMBERED') {
      if (blank(values.encumbranceHolder)) {
        issue(ctx, ['encumbranceHolder'], 'Enter the encumbrance holder')
      }
      if (blank(values.encumbranceReference)) {
        issue(ctx, ['encumbranceReference'], 'Enter the encumbrance reference')
      }
      if (!/^\d+(\.\d{1,2})?$/.test(values.encumbranceAmount) || !positive(values.encumbranceAmount)) {
        issue(ctx, ['encumbranceAmount'], 'Enter the encumbrance amount')
      }
    }
  })

export const releaseSchema = z.object({
  settlementReference: z.string().trim().min(1, 'Enter the settlement reference').max(128, 'Use 128 characters or fewer'),
  dischargeReference: z.string().trim().min(1, 'Enter the discharge reference').max(128, 'Use 128 characters or fewer'),
  reason: z.string().trim().min(1, 'Enter the reason for release').max(500, 'Use 500 characters or fewer'),
})

export const allocateSchema = z.object({
  applicationId: z.string().trim().refine(isUuid, 'Enter the loan application id'),
  allocatedAmount: money.refine(positive, 'Allocated amount must be greater than zero'),
  sharedSecurity: z.boolean(),
})

export const registerGuarantorSchema = z
  .object({
    fullName: z.string().trim().min(1, 'Enter the guarantor name').max(255, 'Use 255 characters or fewer'),
    phoneNumber: z.string().trim().regex(/^\+[1-9]\d{7,14}$/, 'Use the international format, for example +2348012345678'),
    email: z.string().trim().max(255),
    addressLine: z.string().trim().min(1, 'Enter the address').max(500, 'Use 500 characters or fewer'),
    bvn: z.string().trim().regex(/^\d{11}$/, 'Enter the 11-digit BVN'),
    nin: z.string().trim().regex(/^\d{11}$/, 'Enter the 11-digit NIN'),
    bvnVerificationReference: z.string().trim().min(1, 'Enter the BVN verification reference').max(128),
    ninVerificationReference: z.string().trim().min(1, 'Enter the NIN verification reference').max(128),
    employmentStatus: z.enum(['EMPLOYED', 'SELF_EMPLOYED', 'UNEMPLOYED', 'RETIRED', 'STUDENT']),
    employerName: z.string().trim().max(255),
    jobTitle: z.string().trim().max(160),
    monthlyIncome: money,
    monthlyObligations: money,
    consentGiven: z.boolean(),
    consentStatement: z.string().trim().min(1, 'Record the consent statement').max(2000, 'Use 2000 characters or fewer'),
  })
  .superRefine((values, ctx) => {
    if (values.email.length > 0 && !z.email().safeParse(values.email).success) {
      issue(ctx, ['email'], 'Enter a valid email address')
    }
    if (employerRequired(values.employmentStatus) && blank(values.employerName)) {
      issue(ctx, ['employerName'], 'Employer name is required')
    }
    if (!values.consentGiven) {
      issue(ctx, ['consentGiven'], 'Guarantor consent must be recorded')
    }
  })

export const guarantorDecisionSchema = z
  .object({
    decision: z.enum(['VERIFY', 'REJECT']),
    notes: z.string().trim().max(500, 'Use 500 characters or fewer'),
  })
  .superRefine((values, ctx) => {
    if (values.decision === 'REJECT' && blank(values.notes)) {
      issue(ctx, ['notes'], 'Notes are required')
    }
  })

export const guaranteeDecisionSchema = z
  .object({
    decision: z.enum(['ACCEPT', 'REJECT']),
    notes: z.string().trim().max(500, 'Use 500 characters or fewer'),
  })
  .superRefine((values, ctx) => {
    if (values.decision === 'REJECT' && blank(values.notes)) {
      issue(ctx, ['notes'], 'Notes are required')
    }
  })

export const linkGuarantorSchema = z.object({
  applicationId: z.string().trim().refine(isUuid, 'Enter the loan application id'),
  relationship: z.string().trim().min(1, 'Enter the relationship').max(80, 'Use 80 characters or fewer'),
})

export type RegisterCollateralValues = z.infer<typeof registerCollateralSchema>
export type UpdateCollateralValues = z.infer<typeof updateCollateralSchema>
export type ValuationValues = z.infer<typeof valuationSchema>
export type ValuationDecisionValues = z.infer<typeof valuationDecisionSchema>
export type VerifyCollateralValues = z.infer<typeof verifyCollateralSchema>
export type ReleaseValues = z.infer<typeof releaseSchema>
export type AllocateValues = z.infer<typeof allocateSchema>
export type RegisterGuarantorValues = z.infer<typeof registerGuarantorSchema>
export type GuarantorDecisionValues = z.infer<typeof guarantorDecisionSchema>
export type GuaranteeDecisionValues = z.infer<typeof guaranteeDecisionSchema>
export type LinkGuarantorValues = z.infer<typeof linkGuarantorSchema>

export function emptyRegisterCollateral(): RegisterCollateralValues {
  return {
    customerId: '',
    collateralType: 'LAND',
    description: '',
    ownerName: '',
    ownerIdentifier: '',
    identificationNumber: '',
    location: '',
    marketValue: '',
    forcedSaleValue: '',
    eligibleLendingValue: '',
    valuationDate: '',
    expiryDate: '',
    valuerName: '',
    valuerReference: '',
    lendingRatio: '',
    insurerName: '',
    policyNumber: '',
    coverAmount: '',
    insuranceStartDate: '',
    insuranceExpiryDate: '',
  }
}

export function emptyGuarantor(): RegisterGuarantorValues {
  return {
    fullName: '',
    phoneNumber: '',
    email: '',
    addressLine: '',
    bvn: '',
    nin: '',
    bvnVerificationReference: '',
    ninVerificationReference: '',
    employmentStatus: 'EMPLOYED',
    employerName: '',
    jobTitle: '',
    monthlyIncome: '',
    monthlyObligations: '',
    consentGiven: false,
    consentStatement: '',
  }
}
