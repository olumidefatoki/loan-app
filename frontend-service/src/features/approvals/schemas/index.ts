import { z } from 'zod'
import { compareDecimal } from '../decimals'
import type { ApprovalStage } from '../types'

export const APPROVAL_STAGES = [
  'LOAN_OFFICER',
  'CREDIT_ANALYST',
  'BRANCH_MANAGER',
  'CREDIT_MANAGER',
  'SENIOR_CREDIT_MANAGER',
  'CREDIT_COMMITTEE',
] as const satisfies readonly ApprovalStage[]

export const CUSTOMER_SEGMENTS = ['INDIVIDUAL', 'SME'] as const
export const RISK_RATINGS = ['UNASSESSED', 'LOW', 'MEDIUM', 'HIGH', 'UNACCEPTABLE'] as const
export const COLLATERAL_POSITIONS = ['NONE', 'PENDING', 'ADEQUATE', 'INADEQUATE'] as const
export const SECURITY_CLASSES = ['SECURED', 'UNSECURED'] as const

const CODE = /^[A-Z][A-Z0-9_]{1,39}$/
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const MONEY = /^\d+(\.\d{1,2})?$/

function issue(ctx: z.RefinementCtx, path: (string | number)[], message: string) {
  ctx.addIssue({ code: 'custom', message, path })
}

function optionalToken(allowed: readonly string[]) {
  return z.string().trim().refine((value) => value.length === 0 || allowed.includes(value), 'Choose a listed value')
}

const levelSchema = z.object({
  stage: z.string(),
  sequence: z.string(),
  roleCode: z.string(),
  minAmount: z.string(),
  maxAmount: z.string(),
  quorum: z.string(),
  expiryHours: z.string(),
  manualRequired: z.boolean(),
  automated: z.boolean(),
  escalateOnExpiry: z.boolean(),
})

export const matrixSchema = z
  .object({
    code: z.string().trim(),
    name: z.string().trim(),
    description: z.string(),
    productId: z.string(),
    customerSegment: optionalToken(CUSTOMER_SEGMENTS),
    branchId: z.string(),
    riskRating: optionalToken(RISK_RATINGS),
    collateralStatus: optionalToken(COLLATERAL_POSITIONS),
    securityClassification: optionalToken(SECURITY_CLASSES),
    exceptionType: z.string(),
    automatedAllowed: z.boolean(),
    amountMin: z.string(),
    amountMax: z.string(),
    levels: z.array(levelSchema),
  })
  .superRefine((values, ctx) => {
    if (!CODE.test(values.code.toUpperCase())) {
      issue(ctx, ['code'], 'Use 2 to 40 uppercase letters, digits, or underscores')
    }
    if (values.name.length === 0 || values.name.length > 160) {
      issue(ctx, ['name'], 'Enter a name of 160 characters or fewer')
    }
    if (values.description.trim().length > 2000) {
      issue(ctx, ['description'], 'Use 2000 characters or fewer')
    }
    if (values.productId.trim().length > 0 && !UUID.test(values.productId.trim())) {
      issue(ctx, ['productId'], 'Enter a product id')
    }
    if (values.branchId.trim().length > 0 && !UUID.test(values.branchId.trim())) {
      issue(ctx, ['branchId'], 'Enter a branch id')
    }
    const exception = values.exceptionType.trim()
    if (exception.length > 0 && !CODE.test(exception.toUpperCase())) {
      issue(ctx, ['exceptionType'], 'Use uppercase letters, digits, or underscores')
    }
    if (!MONEY.test(values.amountMin.trim())) {
      issue(ctx, ['amountMin'], 'Enter a minimum amount with at most two decimal places')
    }
    const amountMax = values.amountMax.trim()
    if (amountMax.length > 0 && !MONEY.test(amountMax)) {
      issue(ctx, ['amountMax'], 'Enter a maximum amount with at most two decimal places')
    }
    if (MONEY.test(values.amountMin.trim()) && amountMax.length > 0 && MONEY.test(amountMax) && compareDecimal(amountMax, values.amountMin.trim()) < 0) {
      issue(ctx, ['amountMax'], 'The maximum must be at least the minimum')
    }
    if (values.levels.length === 0) {
      issue(ctx, ['levels'], 'Add at least one approval level')
    }
    const stages = new Set<string>()
    const sequences = new Set<number>()
    let coversCeiling = false
    values.levels.forEach((level, index) => {
      const prefix = ['levels', index] as const
      if (!APPROVAL_STAGES.some((stage) => stage === level.stage)) {
        issue(ctx, [...prefix, 'stage'], 'Choose a stage')
      } else if (stages.has(level.stage)) {
        issue(ctx, [...prefix, 'stage'], 'Each stage can appear once')
      } else {
        stages.add(level.stage)
      }
      const sequence = Number(level.sequence)
      if (!/^\d+$/.test(level.sequence.trim()) || sequence < 1) {
        issue(ctx, [...prefix, 'sequence'], 'Enter a sequence of 1 or higher')
      } else if (sequences.has(sequence)) {
        issue(ctx, [...prefix, 'sequence'], 'Level sequences must be unique')
      } else {
        sequences.add(sequence)
      }
      const role = level.roleCode.trim()
      if (!/^[A-Z][A-Z0-9_]{0,63}$/.test(role.toUpperCase())) {
        issue(ctx, [...prefix, 'roleCode'], 'Enter a role code')
      }
      const quorum = Number(level.quorum)
      if (!/^\d+$/.test(level.quorum.trim()) || quorum < 1) {
        issue(ctx, [...prefix, 'quorum'], 'Quorum must be at least 1')
      } else if (level.stage === 'CREDIT_COMMITTEE' && quorum < 2) {
        issue(ctx, [...prefix, 'quorum'], 'A credit committee needs at least two votes')
      }
      const expiry = Number(level.expiryHours)
      if (!/^\d+$/.test(level.expiryHours.trim()) || expiry > 8760) {
        issue(ctx, [...prefix, 'expiryHours'], 'Expiry hours must be between 0 and 8760')
      }
      if (level.manualRequired && level.automated) {
        issue(ctx, [...prefix, 'automated'], 'A level cannot be both manual and automated')
      }
      const minAmount = level.minAmount.trim()
      const maxAmount = level.maxAmount.trim()
      if (minAmount.length > 0 && !MONEY.test(minAmount)) {
        issue(ctx, [...prefix, 'minAmount'], 'Enter a minimum amount with at most two decimal places')
      }
      if (maxAmount.length > 0 && !MONEY.test(maxAmount)) {
        issue(ctx, [...prefix, 'maxAmount'], 'Enter a maximum amount with at most two decimal places')
      }
      if (minAmount.length > 0 && maxAmount.length > 0 && MONEY.test(minAmount) && MONEY.test(maxAmount) && compareDecimal(maxAmount, minAmount) < 0) {
        issue(ctx, [...prefix, 'maxAmount'], 'The maximum must be at least the minimum')
      }
      const bandMax = amountMax.length > 0 && MONEY.test(amountMax) ? amountMax : null
      if (maxAmount.length === 0 || (bandMax != null && MONEY.test(maxAmount) && compareDecimal(maxAmount, bandMax) >= 0)) {
        coversCeiling = true
      }
    })
    if (values.levels.length > 0 && !coversCeiling) {
      issue(ctx, ['levels'], 'A level must cover the top of the matrix amount band')
    }
  })

export type MatrixFormValues = z.infer<typeof matrixSchema>

export const openApprovalSchema = z.object({
  applicationId: z.string().trim().regex(UUID, 'Enter the application id'),
  exceptionType: z.string().trim().refine((value) => value.length === 0 || CODE.test(value.toUpperCase()), 'Use uppercase letters, digits, or underscores'),
  reason: z.string().trim().max(500, 'Use 500 characters or fewer'),
})

export type OpenApprovalValues = z.infer<typeof openApprovalSchema>

export const decisionSchema = z
  .object({
    action: z.string(),
    reason: z.string().trim().min(1, 'A comment is required').max(500, 'Use 500 characters or fewer'),
    delegateUserId: z.string(),
  })
  .superRefine((values, ctx) => {
    if (values.action === 'delegate' && !UUID.test(values.delegateUserId.trim())) {
      issue(ctx, ['delegateUserId'], 'Enter the approver user id')
    }
  })

export type DecisionFormValues = z.infer<typeof decisionSchema>

export const delegationSchema = z
  .object({
    userId: z.string().trim().regex(UUID, 'Enter the user id'),
    roleCode: z.string().trim().min(1, 'Enter a role code').max(64, 'Use 64 characters or fewer'),
    stage: z.string().refine((value) => APPROVAL_STAGES.some((stage) => stage === value), 'Choose a stage'),
    branchId: z.string(),
    maxAmount: z.string().trim().regex(MONEY, 'Enter a limit with at most two decimal places'),
    validFrom: z.string().min(1, 'Enter a start time'),
    validUntil: z.string(),
    reason: z.string().trim().min(1, 'A comment is required').max(500, 'Use 500 characters or fewer'),
  })
  .superRefine((values, ctx) => {
    if (values.branchId.trim().length > 0 && !UUID.test(values.branchId.trim())) {
      issue(ctx, ['branchId'], 'Enter a branch id')
    }
    const from = new Date(values.validFrom)
    if (Number.isNaN(from.getTime())) {
      issue(ctx, ['validFrom'], 'Enter a valid start time')
    }
    if (values.validUntil.trim().length > 0) {
      const until = new Date(values.validUntil)
      if (Number.isNaN(until.getTime())) {
        issue(ctx, ['validUntil'], 'Enter a valid end time')
      } else if (!Number.isNaN(from.getTime()) && until.getTime() <= from.getTime()) {
        issue(ctx, ['validUntil'], 'The end time must be after the start time')
      }
    }
  })

export type DelegationFormValues = z.infer<typeof delegationSchema>

export function emptyLevel(): MatrixFormValues['levels'][number] {
  return {
    stage: 'LOAN_OFFICER',
    sequence: '1',
    roleCode: '',
    minAmount: '0',
    maxAmount: '',
    quorum: '1',
    expiryHours: '24',
    manualRequired: true,
    automated: false,
    escalateOnExpiry: false,
  }
}

export function emptyMatrixForm(): MatrixFormValues {
  return {
    code: '',
    name: '',
    description: '',
    productId: '',
    customerSegment: '',
    branchId: '',
    riskRating: '',
    collateralStatus: '',
    securityClassification: '',
    exceptionType: '',
    automatedAllowed: false,
    amountMin: '0',
    amountMax: '',
    levels: [emptyLevel()],
  }
}
