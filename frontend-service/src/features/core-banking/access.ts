import { hasPermission } from '../../utils/permissions'

export const CORE_VIEW = ['INTEGRATION_VIEW', 'SYSTEM_CONFIGURE', 'REPORT_VIEW'] as const
export const CORE_OPERATE = ['INTEGRATION_OPERATE', 'SYSTEM_CONFIGURE'] as const
export const CORE_DISBURSE = ['LOAN_DISBURSE', 'INTEGRATION_OPERATE'] as const

export const TRANSACTION_STATES = ['INITIATED', 'PENDING', 'SUBMITTED', 'UNKNOWN', 'SUCCESSFUL', 'RECONCILIATION_REQUIRED'] as const
export const TRANSACTION_KINDS = ['DISBURSEMENT', 'REPAYMENT', 'REVERSAL'] as const

export function canViewCoreBanking(permissions: readonly string[] | undefined): boolean {
  return CORE_VIEW.some((permission) => hasPermission(permissions, permission))
}

export function canOpenCoreBanking(permissions: readonly string[] | undefined): boolean {
  return canViewCoreBanking(permissions) || canOperateCoreBanking(permissions) || canDisburse(permissions)
}

export function canOperateCoreBanking(permissions: readonly string[] | undefined): boolean {
  return CORE_OPERATE.some((permission) => hasPermission(permissions, permission))
}

export function canDisburse(permissions: readonly string[] | undefined): boolean {
  return CORE_DISBURSE.some((permission) => hasPermission(permissions, permission))
}

export function coreHome(): string {
  return '/staff/core-banking'
}

export function transactionPath(id: string): string {
  return `${coreHome()}/transactions/${id}`
}
