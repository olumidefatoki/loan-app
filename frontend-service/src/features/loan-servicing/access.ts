import { hasPermission } from '../../utils/permissions'
import type { ServicingPortal } from './types'

/** Matches the loan-account read rule on the servicing service. */
export const SERVICING_READ = ['REPAYMENT_VIEW', 'REPAYMENT_PROCESS', 'LOAN_APPLICATION_VIEW', 'REPORT_VIEW'] as const

export function canReadServicing(permissions: readonly string[] | undefined): boolean {
  return SERVICING_READ.some((permission) => hasPermission(permissions, permission))
}

/**
 * Staff need REPAYMENT_PROCESS. A customer may repay or settle a loan they own;
 * the servicing service rejects every other account.
 */
export function canProcessRepayment(portal: ServicingPortal, permissions: readonly string[] | undefined): boolean {
  if (portal === 'CUSTOMER') {
    return true
  }
  return hasPermission(permissions, 'REPAYMENT_PROCESS')
}

export function canAuditLoans(permissions: readonly string[] | undefined): boolean {
  return hasPermission(permissions, 'AUDIT_VIEW')
}

export function loansHome(portal: ServicingPortal): string {
  return portal === 'STAFF' ? '/staff/loans' : '/customer/loans'
}

export function loanPath(portal: ServicingPortal, loanId: string, suffix = ''): string {
  return `${loansHome(portal)}/${loanId}${suffix}`
}
