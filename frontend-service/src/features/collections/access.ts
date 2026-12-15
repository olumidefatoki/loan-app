import { hasPermission } from '../../utils/permissions'

export const COLLECTIONS_ACCESS = ['COLLECTION_VIEW', 'COLLECTION_MANAGE', 'RESTRUCTURING_APPROVE'] as const

export const REPORTING_CURRENCY = 'NGN'

export function canEnterCollections(permissions: readonly string[] | undefined): boolean {
  return COLLECTIONS_ACCESS.some((permission) => hasPermission(permissions, permission))
}

export function canViewCases(permissions: readonly string[] | undefined): boolean {
  return hasPermission(permissions, 'COLLECTION_VIEW') || hasPermission(permissions, 'COLLECTION_MANAGE')
}

export function canManageCollections(permissions: readonly string[] | undefined): boolean {
  return hasPermission(permissions, 'COLLECTION_MANAGE')
}

export function canApproveRestructuring(permissions: readonly string[] | undefined): boolean {
  return hasPermission(permissions, 'RESTRUCTURING_APPROVE')
}

export function canAuditCollections(permissions: readonly string[] | undefined): boolean {
  return hasPermission(permissions, 'AUDIT_VIEW')
}

export function collectionsHome(): string {
  return '/staff/collections'
}

export function casePath(caseId: string, suffix = ''): string {
  return `${collectionsHome()}/cases/${caseId}${suffix}`
}

export function restructuringPath(loanId?: string, suffix = ''): string {
  if (!loanId) {
    return `${collectionsHome()}/restructuring`
  }
  return `${collectionsHome()}/restructuring/${loanId}${suffix}`
}
