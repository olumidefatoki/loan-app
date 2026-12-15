import { hasPermission } from '../../utils/permissions'

export const AUDIT_VIEW = 'AUDIT_VIEW'

export function canViewAudit(permissions: readonly string[] | undefined): boolean {
  return hasPermission(permissions, AUDIT_VIEW)
}

export function auditHome(): string {
  return '/staff/audit'
}

export function auditEventPath(eventId: string): string {
  return `${auditHome()}/events/${eventId}`
}
