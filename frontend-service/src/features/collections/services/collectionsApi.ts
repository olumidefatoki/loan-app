import { api } from '../../../services/apiClient'
import { ApiRequestError } from '../../../services/apiError'
import type { ApiSuccess, PageResponse } from '../../../types/api'
import type { AuditPage } from '../../loan-servicing/types'
import { preserveDecimalJson } from '../decimals'
import type {
  ActivityPayload,
  AssignPayload,
  CaseDetail,
  ClosePayload,
  CollectionActivity,
  CollectionCase,
  CollectionsDashboard,
  CollectionsReport,
  DecisionPayload,
  DelinquencyReport,
  EscalatePayload,
  Escalation,
  ParReport,
  PromisePayload,
  PromiseRecord,
  Recovery,
  RecoveryPayload,
  RejectPayload,
  Restructuring,
  RestructuringPayload,
  StaffNotification,
} from '../types'

const decimalConfig = {
  transformResponse: [
    (data: unknown) => {
      if (typeof data !== 'string' || data.trim().length === 0) {
        return data
      }
      return preserveDecimalJson(data)
    },
  ],
}

async function read<T>(request: Promise<{ status: number; data: ApiSuccess<T> }>): Promise<T> {
  const response = await request
  if (!response.data?.success || response.data.data == null) {
    throw new ApiRequestError(
      response.data?.message || 'The collections service returned an empty response',
      response.status,
      response.data?.code ?? 'UNKNOWN',
      [],
      response.data?.correlationId,
    )
  }
  return response.data.data
}

export type CaseListQuery = {
  page: number
  size: number
  status?: string
  branchId?: string
}

export function getCollectionsDashboard(): Promise<CollectionsDashboard> {
  return read(api.get<ApiSuccess<CollectionsDashboard>>('/api/v1/dashboard/collections', decimalConfig))
}

export function getCollectionsReport(): Promise<CollectionsReport> {
  return read(api.get<ApiSuccess<CollectionsReport>>('/api/v1/reports/collections', decimalConfig)).then((report) => ({
    ...report,
    officers: report.officers ?? [],
  }))
}

export function getParReport(): Promise<ParReport> {
  return read(api.get<ApiSuccess<ParReport>>('/api/v1/reports/par', decimalConfig))
}

export function getDelinquencyReport(page: number, size: number): Promise<DelinquencyReport> {
  return read(
    api.get<ApiSuccess<DelinquencyReport>>('/api/v1/reports/delinquency', {
      ...decimalConfig,
      params: { page, size },
    }),
  ).then((report) => ({
    ...report,
    lines: {
      lines: report.lines?.lines ?? [],
      page: report.lines?.page ?? page,
      size: report.lines?.size ?? size,
      total: report.lines?.total ?? 0,
    },
  }))
}

export function listCases(query: CaseListQuery): Promise<PageResponse<CollectionCase>> {
  const params: Record<string, string | number> = { page: query.page, size: query.size }
  if (query.status) {
    params.status = query.status
  }
  if (query.branchId) {
    params.branchId = query.branchId
  }
  return read(
    api.get<ApiSuccess<PageResponse<CollectionCase>>>('/api/v1/collections/cases', {
      ...decimalConfig,
      params,
    }),
  ).then((page) => ({ ...page, items: page.items ?? [] }))
}

export function getCase(id: string): Promise<CaseDetail> {
  return read(api.get<ApiSuccess<CaseDetail>>(`/api/v1/collections/cases/${id}`, decimalConfig)).then((detail) => ({
    collectionCase: detail.collectionCase,
    assignments: detail.assignments ?? [],
    activities: detail.activities ?? [],
    promises: detail.promises ?? [],
    escalations: detail.escalations ?? [],
    recoveries: detail.recoveries ?? [],
  }))
}

export function assignCase(id: string, body: AssignPayload): Promise<CollectionCase> {
  return read(api.post<ApiSuccess<CollectionCase>>(`/api/v1/collections/cases/${id}/assign`, body, decimalConfig))
}

export function recordActivity(id: string, body: ActivityPayload): Promise<CollectionActivity> {
  return read(api.post<ApiSuccess<CollectionActivity>>(`/api/v1/collections/cases/${id}/activities`, body, decimalConfig))
}

export function registerPromise(id: string, body: PromisePayload): Promise<PromiseRecord> {
  return read(api.post<ApiSuccess<PromiseRecord>>(`/api/v1/collections/cases/${id}/promise-to-pay`, body, decimalConfig))
}

export function escalateCase(id: string, body: EscalatePayload): Promise<Escalation> {
  return read(api.post<ApiSuccess<Escalation>>(`/api/v1/collections/cases/${id}/escalate`, body, decimalConfig))
}

export function recordRecovery(id: string, body: RecoveryPayload): Promise<Recovery> {
  return read(api.post<ApiSuccess<Recovery>>(`/api/v1/collections/cases/${id}/recoveries`, body, decimalConfig))
}

export function closeCase(id: string, body: ClosePayload): Promise<CollectionCase> {
  return read(api.post<ApiSuccess<CollectionCase>>(`/api/v1/collections/cases/${id}/close`, body, decimalConfig))
}

export function listRestructuring(loanId: string): Promise<Restructuring[]> {
  return read(api.get<ApiSuccess<Restructuring[]>>(`/api/v1/loan-accounts/${loanId}/restructuring-history`, decimalConfig)).then(
    (items) => items ?? [],
  )
}

export function requestRestructuring(loanId: string, body: RestructuringPayload): Promise<Restructuring> {
  return read(api.post<ApiSuccess<Restructuring>>(`/api/v1/loan-accounts/${loanId}/restructure`, body, decimalConfig))
}

export function approveRestructuring(id: string, body: DecisionPayload): Promise<Restructuring> {
  return read(api.post<ApiSuccess<Restructuring>>(`/api/v1/admin/restructuring/${id}/approve`, body, decimalConfig))
}

export function rejectRestructuring(id: string, body: RejectPayload): Promise<Restructuring> {
  return read(api.post<ApiSuccess<Restructuring>>(`/api/v1/admin/restructuring/${id}/reject`, body, decimalConfig))
}

export function listNotifications(page: number, size: number): Promise<PageResponse<StaffNotification>> {
  return read(
    api.get<ApiSuccess<PageResponse<StaffNotification>>>('/api/v1/notifications', {
      params: { page, size },
    }),
  ).then((pageResult) => ({ ...pageResult, items: pageResult.items ?? [] }))
}

export function listCaseAudit(caseId: string, page: number, size: number): Promise<AuditPage> {
  return read(
    api.get<ApiSuccess<AuditPage>>('/api/v1/admin/audit-logs', {
      params: {
        entityType: 'collection_case',
        entityId: caseId,
        page,
        size,
      },
    }),
  ).then((audit) => ({ ...audit, items: audit.items ?? [] }))
}
