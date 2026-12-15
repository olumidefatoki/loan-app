import { api } from '../../../services/apiClient'
import { ApiRequestError } from '../../../services/apiError'
import type { ApiSuccess, PageResponse } from '../../../types/api'
import type {
  AssignPayload,
  CaseActivity,
  CaseDetail,
  ComplianceAlert,
  ComplianceCase,
  NotePayload,
  ReasonPayload,
  ResolvePayload,
} from '../types'

async function read<T>(request: Promise<{ status: number; data: ApiSuccess<T> }>): Promise<T> {
  const response = await request
  if (!response.data?.success || response.data.data == null) {
    throw new ApiRequestError(
      response.data?.message || 'The compliance service returned an empty response',
      response.status,
      response.data?.code ?? 'UNKNOWN',
      [],
      response.data?.correlationId,
    )
  }
  return response.data.data
}

function pageOf<T>(page: PageResponse<T>): PageResponse<T> {
  return { ...page, items: page.items ?? [] }
}

export type ComplianceListQuery = {
  page: number
  size: number
  status?: string
  alertType?: string
  caseType?: string
}

export function listAlerts(query: ComplianceListQuery): Promise<PageResponse<ComplianceAlert>> {
  const params: Record<string, string | number> = { page: query.page, size: query.size }
  if (query.status) {
    params.status = query.status
  }
  if (query.alertType) {
    params.alertType = query.alertType
  }
  return read(api.get<ApiSuccess<PageResponse<ComplianceAlert>>>('/api/v1/admin/compliance/alerts', { params })).then(pageOf)
}

export function listCases(query: ComplianceListQuery): Promise<PageResponse<ComplianceCase>> {
  const params: Record<string, string | number> = { page: query.page, size: query.size }
  if (query.status) {
    params.status = query.status
  }
  if (query.caseType) {
    params.caseType = query.caseType
  }
  return read(api.get<ApiSuccess<PageResponse<ComplianceCase>>>('/api/v1/admin/compliance/cases', { params })).then(pageOf)
}

export function getCase(id: string): Promise<CaseDetail> {
  return read(api.get<ApiSuccess<CaseDetail>>(`/api/v1/admin/compliance/cases/${id}`)).then((detail) => ({
    complianceCase: detail.complianceCase,
    activities: detail.activities ?? [],
  }))
}

export function assignCase(id: string, body: AssignPayload): Promise<ComplianceCase> {
  return read(api.post<ApiSuccess<ComplianceCase>>(`/api/v1/admin/compliance/cases/${id}/assign`, body))
}

export function recordNote(id: string, body: NotePayload): Promise<CaseActivity> {
  return read(api.post<ApiSuccess<CaseActivity>>(`/api/v1/admin/compliance/cases/${id}/activities`, body))
}

export function escalateCase(id: string, body: ReasonPayload): Promise<ComplianceCase> {
  return read(api.post<ApiSuccess<ComplianceCase>>(`/api/v1/admin/compliance/cases/${id}/escalate`, body))
}

export function resolveCase(id: string, body: ResolvePayload): Promise<ComplianceCase> {
  return read(api.post<ApiSuccess<ComplianceCase>>(`/api/v1/admin/compliance/cases/${id}/resolve`, body))
}
