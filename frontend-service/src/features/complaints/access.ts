import { hasPermission } from '../../utils/permissions'

export const COMPLAINT_VIEW = 'COMPLAINT_VIEW'
export const COMPLAINT_MANAGE = 'COMPLAINT_MANAGE'

export const COMPLAINT_ACCESS = [COMPLAINT_VIEW, COMPLAINT_MANAGE] as const

export const COMPLAINT_CATEGORIES = ['SERVICE', 'LOAN', 'REPAYMENT', 'FEE', 'STAFF', 'PRIVACY', 'OTHER'] as const

export const COMPLAINT_STATUSES = ['OPEN', 'ASSIGNED', 'IN_PROGRESS', 'ESCALATED', 'RESOLVED', 'CLOSED'] as const

export const OPEN_COMPLAINT_STATUSES = ['OPEN', 'ASSIGNED', 'IN_PROGRESS', 'ESCALATED'] as const

export function canViewComplaints(permissions: readonly string[] | undefined): boolean {
  return COMPLAINT_ACCESS.some((permission) => hasPermission(permissions, permission))
}

export function canManageComplaints(permissions: readonly string[] | undefined): boolean {
  return hasPermission(permissions, COMPLAINT_MANAGE)
}

export function complaintsHome(portal: 'STAFF' | 'CUSTOMER'): string {
  return portal === 'STAFF' ? '/staff/complaints' : '/customer/complaints'
}

export function complaintPath(portal: 'STAFF' | 'CUSTOMER', id: string): string {
  return `${complaintsHome(portal)}/${id}`
}
