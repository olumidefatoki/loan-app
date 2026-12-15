import { api } from '../../../services/apiClient'
import { ApiRequestError } from '../../../services/apiError'
import type { ApiSuccess } from '../../../types/api'
import type { AuditEvent, AuditLogPage, AuditQuery } from '../types'

async function read<T>(request: Promise<{ status: number; data: ApiSuccess<T> }>): Promise<T> {
  const response = await request
  if (!response.data?.success || response.data.data == null) {
    throw new ApiRequestError(
      response.data?.message || 'The audit service returned an empty response',
      response.status,
      response.data?.code ?? 'UNKNOWN',
      [],
      response.data?.correlationId,
    )
  }
  return response.data.data
}

export function listAuditEvents(query: AuditQuery): Promise<AuditLogPage> {
  const params: Record<string, string | number> = { page: query.page, size: query.size }
  if (query.module) {
    params.module = query.module
  }
  if (query.action) {
    params.action = query.action
  }
  if (query.entityType) {
    params.entityType = query.entityType
  }
  if (query.entityId) {
    params.entityId = query.entityId
  }
  return read(api.get<ApiSuccess<AuditLogPage>>('/api/v1/admin/audit-logs', { params })).then((page) => ({
    ...page,
    items: page.items ?? [],
  }))
}

export function getAuditEvent(id: string): Promise<AuditEvent> {
  return read(api.get<ApiSuccess<AuditEvent>>(`/api/v1/admin/audit-logs/${id}`))
}
