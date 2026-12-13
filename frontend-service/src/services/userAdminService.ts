import type { ApiSuccess, PageResponse } from '../types/api'
import type {
  CreateRoleRequest,
  CreateStaffRequest,
  CreateUserResponse,
  PermissionResponse,
  RoleAssignmentResponse,
  RoleResponse,
  SessionResponse,
  UpdateRoleRequest,
  UpdateUserRequest,
  UserListQuery,
} from '../types/access'
import type { MessageResponse, UserResponse } from '../types/auth'
import { api } from './apiClient'

function definedBody(body: object): Record<string, unknown> {
  return Object.fromEntries(Object.entries(body).filter(([, value]) => value !== undefined))
}

export async function listUsers(query: UserListQuery): Promise<PageResponse<UserResponse>> {
  const response = await api.get<ApiSuccess<PageResponse<UserResponse>>>('/api/v1/admin/users', {
    params: definedBody({
      principalType: query.principalType,
      branchId: query.branchId,
      page: query.page,
      size: query.size,
    }),
  })
  return response.data.data
}

export async function createStaff(body: CreateStaffRequest): Promise<CreateUserResponse> {
  const response = await api.post<ApiSuccess<CreateUserResponse>>('/api/v1/admin/users', definedBody(body))
  return response.data.data
}

export async function getUser(id: string): Promise<UserResponse> {
  const response = await api.get<ApiSuccess<UserResponse>>(`/api/v1/admin/users/${id}`)
  return response.data.data
}

export async function updateUser(id: string, body: UpdateUserRequest): Promise<UserResponse> {
  const response = await api.put<ApiSuccess<UserResponse>>(`/api/v1/admin/users/${id}`, definedBody(body))
  return response.data.data
}

export async function disableUser(id: string): Promise<UserResponse> {
  const response = await api.delete<ApiSuccess<UserResponse>>(`/api/v1/admin/users/${id}`)
  return response.data.data
}

export async function assignRoles(id: string, roleCodes: string[]): Promise<RoleAssignmentResponse> {
  const response = await api.post<ApiSuccess<RoleAssignmentResponse>>(`/api/v1/admin/users/${id}/roles`, { roleCodes })
  return response.data.data
}

export async function listSessions(id: string): Promise<SessionResponse[]> {
  const response = await api.get<ApiSuccess<SessionResponse[]>>(`/api/v1/admin/users/${id}/sessions`)
  return response.data.data
}

export async function revokeSessions(id: string): Promise<MessageResponse> {
  const response = await api.post<ApiSuccess<MessageResponse>>(`/api/v1/admin/users/${id}/revoke-sessions`, {})
  return response.data.data
}

export async function listRoles(): Promise<RoleResponse[]> {
  const response = await api.get<ApiSuccess<RoleResponse[]>>('/api/v1/admin/roles')
  return response.data.data
}

export async function getRole(id: string): Promise<RoleResponse> {
  const response = await api.get<ApiSuccess<RoleResponse>>(`/api/v1/admin/roles/${id}`)
  return response.data.data
}

export async function createRole(body: CreateRoleRequest): Promise<RoleResponse> {
  const response = await api.post<ApiSuccess<RoleResponse>>('/api/v1/admin/roles', definedBody(body))
  return response.data.data
}

export async function updateRole(id: string, body: UpdateRoleRequest): Promise<RoleResponse> {
  const response = await api.put<ApiSuccess<RoleResponse>>(`/api/v1/admin/roles/${id}`, definedBody(body))
  return response.data.data
}

export async function deleteRole(id: string): Promise<void> {
  await api.delete(`/api/v1/admin/roles/${id}`)
}

export async function listPermissions(): Promise<PermissionResponse[]> {
  const response = await api.get<ApiSuccess<PermissionResponse[]>>('/api/v1/admin/permissions')
  return response.data.data
}

export async function createPermission(body: { code: string; description: string }): Promise<PermissionResponse> {
  const response = await api.post<ApiSuccess<PermissionResponse>>('/api/v1/admin/permissions', body)
  return response.data.data
}

export async function updatePermission(id: string, description: string): Promise<PermissionResponse> {
  const response = await api.put<ApiSuccess<PermissionResponse>>(`/api/v1/admin/permissions/${id}`, { description })
  return response.data.data
}

export async function deletePermission(id: string): Promise<void> {
  await api.delete(`/api/v1/admin/permissions/${id}`)
}
