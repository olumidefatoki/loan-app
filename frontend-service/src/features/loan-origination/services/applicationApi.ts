import type { Customer } from '../../customers/types'
import { api } from '../../../services/apiClient'
import { ApiRequestError } from '../../../services/apiError'
import type { ApiSuccess, PageResponse } from '../../../types/api'
import { preserveApplicationJson } from '../decimals'
import { informationRequestPayload } from '../workflow'
import type {
  ApplicationDashboard,
  ApplicationDocument,
  ApplicationHistory,
  ApplicationListQuery,
  LoanApplication,
  LoanApplicationSummary,
  SaveLoanApplicationRequest,
} from '../types'

const web = {
  headers: { 'X-Client-Channel': 'WEB' },
  transformResponse: [
    (data: unknown) => {
      if (typeof data !== 'string' || data.trim().length === 0) {
        return data
      }
      return preserveApplicationJson(data)
    },
  ],
}

async function read<T>(request: Promise<{ status: number; data: ApiSuccess<T> }>): Promise<T> {
  const response = await request
  if (!response.data?.success || response.data.data == null) {
    throw new ApiRequestError(
      response.data?.message || 'The loan application service returned an empty response',
      response.status,
      response.data?.code ?? 'UNKNOWN',
      [],
      response.data?.correlationId,
    )
  }
  return response.data.data
}

function definedParams(params: Record<string, string | number | undefined>): Record<string, string | number> {
  return Object.fromEntries(
    Object.entries(params).filter((entry): entry is [string, string | number] => entry[1] !== undefined && entry[1] !== ''),
  )
}

export function createApplication(body: SaveLoanApplicationRequest): Promise<LoanApplication> {
  return read(api.post<ApiSuccess<LoanApplication>>('/api/v1/loan-applications', body, web))
}

export function updateApplication(id: string, body: SaveLoanApplicationRequest): Promise<LoanApplication> {
  return read(api.put<ApiSuccess<LoanApplication>>(`/api/v1/loan-applications/${id}`, body, web))
}

export function getLoanApplication(id: string): Promise<LoanApplication> {
  return read(api.get<ApiSuccess<LoanApplication>>(`/api/v1/loan-applications/${id}`, web))
}

export function listApplications(query: ApplicationListQuery = {}): Promise<PageResponse<LoanApplicationSummary>> {
  return read(
    api.get<ApiSuccess<PageResponse<LoanApplicationSummary>>>('/api/v1/loan-applications', {
      ...web,
      params: definedParams({
        customerId: query.customerId,
        productId: query.productId,
        branchId: query.branchId,
        status: query.status,
        customerSegment: query.customerSegment,
        q: query.q,
        sort: query.sort,
        direction: query.direction,
        page: query.page,
        size: query.size,
      }),
    }),
  )
}

export function listMyApplications(query: Pick<ApplicationListQuery, 'status' | 'sort' | 'direction' | 'page' | 'size'> = {}): Promise<PageResponse<LoanApplicationSummary>> {
  return read(
    api.get<ApiSuccess<PageResponse<LoanApplicationSummary>>>('/api/v1/loan-applications/my-applications', {
      ...web,
      params: definedParams({
        status: query.status,
        sort: query.sort,
        direction: query.direction,
        page: query.page,
        size: query.size,
      }),
    }),
  )
}

export function getApplicationSummary(): Promise<ApplicationDashboard> {
  return read(api.get<ApiSuccess<ApplicationDashboard>>('/api/v1/loan-applications/summary', web))
}

export function submitApplication(id: string): Promise<LoanApplication> {
  return read(api.post<ApiSuccess<LoanApplication>>(`/api/v1/loan-applications/${id}/submit`, undefined, web))
}

export function withdrawApplication(id: string, reason: string): Promise<LoanApplication> {
  return read(api.post<ApiSuccess<LoanApplication>>(`/api/v1/loan-applications/${id}/withdraw`, { reason }, web))
}

export function getApplicationHistory(id: string): Promise<ApplicationHistory> {
  return read(api.get<ApiSuccess<ApplicationHistory>>(`/api/v1/loan-applications/${id}/history`, web))
}

export function listApplicationDocuments(id: string): Promise<ApplicationDocument[]> {
  return read(api.get<ApiSuccess<ApplicationDocument[]>>(`/api/v1/loan-applications/${id}/documents`, web))
}

export function uploadApplicationDocument(id: string, documentCode: string, file: File): Promise<ApplicationDocument> {
  const body = new FormData()
  body.append('documentCode', documentCode)
  body.append('file', file)
  return read(api.post<ApiSuccess<ApplicationDocument>>(`/api/v1/loan-applications/${id}/documents`, body, web))
}

export function requestAdditionalInformation(id: string, reason: string): Promise<LoanApplication> {
  return read(
    api.post<ApiSuccess<LoanApplication>>(`/api/v1/admin/loan-applications/${id}/transitions`, informationRequestPayload(reason), web),
  )
}

export function getMyCustomer(): Promise<Customer> {
  return read(api.get<ApiSuccess<Customer>>('/api/v1/customers/me', { headers: { 'X-Client-Channel': 'WEB' } }))
}
