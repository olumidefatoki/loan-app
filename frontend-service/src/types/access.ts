import type { UserResponse } from './auth'

export type MfaSetup = {
  secret: string
  otpauthUri: string
}

export type CreateUserResponse = {
  user: UserResponse
  mfaSetup?: MfaSetup | null
}

export type RoleAssignmentResponse = {
  user: UserResponse
  mfaSetup?: MfaSetup | null
}

export type SessionResponse = {
  id: string
  status: string
  ipAddress?: string | null
  userAgent?: string | null
  createdAt?: string | null
  lastSeenAt?: string | null
  expiresAt?: string | null
  revokedAt?: string | null
  revokedReason?: string | null
}

export type RoleResponse = {
  id: string
  code: string
  name: string
  description?: string | null
  requiresMfa: boolean
  unrestrictedBranches: boolean
  systemRole: boolean
  permissions: string[]
}

export type PermissionResponse = {
  id: string
  code: string
  description: string
  systemPermission: boolean
}

export type CreateStaffRequest = {
  fullName: string
  email: string
  phoneNumber: string
  password: string
  roleCodes: string[]
  branchIds?: string[]
  primaryBranchId?: string
}

export type UpdateUserRequest = {
  fullName?: string
  email?: string
  phoneNumber?: string
  businessName?: string
  status?: 'ACTIVE' | 'DISABLED'
  branchIds?: string[]
  primaryBranchId?: string
}

export type CreateRoleRequest = {
  code: string
  name: string
  description?: string
  requiresMfa: boolean
  unrestrictedBranches: boolean
  permissionCodes: string[]
}

export type UpdateRoleRequest = {
  name: string
  description?: string
  requiresMfa: boolean
  unrestrictedBranches: boolean
  permissionCodes?: string[]
}

export type UserListQuery = {
  principalType?: 'STAFF' | 'CUSTOMER'
  branchId?: string
  page: number
  size: number
}
