import { hasPermission } from '../../utils/permissions'

/** Matches the approval read rule on the loan service. */
export const APPROVAL_ACCESS = [
  'APPROVAL_VIEW',
  'LOAN_APPROVE',
  'LOAN_REJECT',
  'LOAN_APPLICATION_VIEW',
  'APPROVAL_DELEGATE',
  'APPROVAL_MATRIX_MANAGE',
] as const

/** Matches who may open an approval request. */
export const APPROVAL_OPEN = [
  'APPROVAL_VIEW',
  'LOAN_APPROVE',
  'CREDIT_ASSESSMENT_RUN',
  'LOAN_APPLICATION_CREATE',
] as const

export const APPLICATION_READ = [
  'LOAN_APPLICATION_VIEW',
  'LOAN_APPLICATION_CREATE',
  'LOAN_APPROVE',
  'LOAN_REJECT',
  'LOAN_DISBURSE',
] as const

export const PRODUCT_READ = [
  'LOAN_PRODUCT_VIEW',
  'LOAN_PRODUCT_MANAGE',
  'LOAN_PRODUCT_APPROVE',
  'LOAN_APPLICATION_VIEW',
] as const

export const CREDIT_READ = ['CREDIT_ASSESSMENT_VIEW', 'CREDIT_ASSESSMENT_RUN'] as const

export const CUSTOMER_READ = ['CUSTOMER_VIEW'] as const

export const COLLATERAL_READ = [
  'COLLATERAL_VIEW',
  'COLLATERAL_MANAGE',
  'COLLATERAL_VERIFY',
  'COLLATERAL_RELEASE',
  'LOAN_APPLICATION_VIEW',
  'LOAN_APPLICATION_CREATE',
] as const

export const GUARANTOR_READ = ['GUARANTOR_VIEW', 'GUARANTOR_MANAGE', 'GUARANTOR_VERIFY'] as const

export function allows(permissions: readonly string[] | undefined, required: readonly string[]): boolean {
  return required.some((permission) => hasPermission(permissions, permission))
}

export function canAccessApprovals(permissions: readonly string[] | undefined): boolean {
  return allows(permissions, APPROVAL_ACCESS)
}

export function canOpenApproval(permissions: readonly string[] | undefined): boolean {
  return allows(permissions, APPROVAL_OPEN)
}

export function canManageMatrix(permissions: readonly string[] | undefined): boolean {
  return hasPermission(permissions, 'APPROVAL_MATRIX_MANAGE')
}
