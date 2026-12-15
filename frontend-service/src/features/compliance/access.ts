import { hasPermission } from '../../utils/permissions'

export const COMPLIANCE_VIEW = 'COMPLIANCE_VIEW'
export const COMPLIANCE_MANAGE = 'COMPLIANCE_MANAGE'
export const COMPLIANCE_DECIDE = 'COMPLIANCE_DECIDE'

export function canViewCompliance(permissions: readonly string[] | undefined): boolean {
  return hasPermission(permissions, COMPLIANCE_VIEW)
}

export function canManageCompliance(permissions: readonly string[] | undefined): boolean {
  return hasPermission(permissions, COMPLIANCE_MANAGE)
}

export function canDecideCompliance(permissions: readonly string[] | undefined): boolean {
  return hasPermission(permissions, COMPLIANCE_DECIDE)
}

export function canViewCustomer(permissions: readonly string[] | undefined): boolean {
  return hasPermission(permissions, 'CUSTOMER_VIEW')
}

export function complianceHome(): string {
  return '/staff/compliance'
}

export function casePath(caseId: string, suffix = ''): string {
  return `${complianceHome()}/cases/${caseId}${suffix}`
}
