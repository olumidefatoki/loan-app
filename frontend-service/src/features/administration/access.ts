import { hasPermission } from '../../utils/permissions'

export const ADMINISTRATION_ENTRY = [
  'SYSTEM_CONFIGURE',
  'USER_MANAGE',
  'NOTIFICATION_MANAGE',
  'OPERATIONS_VIEW',
  'APPROVAL_MATRIX_MANAGE',
  'INTEGRATION_VIEW',
] as const

export function canEnterAdministration(permissions: readonly string[] | undefined): boolean {
  return ADMINISTRATION_ENTRY.some((permission) => hasPermission(permissions, permission))
}

export function canConfigureSystem(permissions: readonly string[] | undefined): boolean {
  return hasPermission(permissions, 'SYSTEM_CONFIGURE')
}

export function canManageUsers(permissions: readonly string[] | undefined): boolean {
  return hasPermission(permissions, 'USER_MANAGE')
}

export function canManageNotifications(permissions: readonly string[] | undefined): boolean {
  return hasPermission(permissions, 'NOTIFICATION_MANAGE')
}

export function canViewOperations(permissions: readonly string[] | undefined): boolean {
  return hasPermission(permissions, 'OPERATIONS_VIEW') || canConfigureSystem(permissions)
}

export function canManageWorkflow(permissions: readonly string[] | undefined): boolean {
  return hasPermission(permissions, 'APPROVAL_MATRIX_MANAGE')
}

export function canViewIntegrations(permissions: readonly string[] | undefined): boolean {
  return hasPermission(permissions, 'INTEGRATION_VIEW')
}

export function administrationHome(): string {
  return '/staff/administration'
}
