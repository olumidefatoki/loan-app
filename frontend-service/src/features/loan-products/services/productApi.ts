import type { ApiSuccess, PageResponse } from '../../../types/api'
import { api } from '../../../services/apiClient'
import { ApiRequestError } from '../../../services/apiError'
import { preserveDecimalJson } from '../decimals'
import { offeredProductSummaries } from '../workflow'
import type {
  CommercialTermsRequest,
  CreateLoanProductRequest,
  CreateLoanProductVersionRequest,
  LoanProduct,
  LoanProductSummary,
  LoanProductVersion,
  ProductActionRequest,
  ProductListQuery,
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
      response.data?.message || 'The loan product service returned an empty response',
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

export function listLoanProducts(query: ProductListQuery = {}): Promise<PageResponse<LoanProductSummary>> {
  return read(
    api.get<ApiSuccess<PageResponse<LoanProductSummary>>>('/api/v1/loan-products', {
      ...decimalConfig,
      params: definedParams({
        status: query.status,
        category: query.category,
        customerSegment: query.customerSegment,
        page: query.page,
        size: query.size,
      }),
    }),
  )
}

/** Active products only. Suspended, draft, and retired products are removed before a new application can use them. */
export async function listProductsForNewApplications(
  query: Omit<ProductListQuery, 'status'> = {},
): Promise<PageResponse<LoanProductSummary>> {
  const page = await listLoanProducts({ ...query, status: 'ACTIVE' })
  const items = offeredProductSummaries(page.items ?? [])
  const removed = (page.items?.length ?? 0) - items.length
  return {
    ...page,
    items,
    total: Math.max(0, (page.total ?? items.length) - removed),
  }
}

export function getLoanProduct(id: string): Promise<LoanProduct> {
  return read(api.get<ApiSuccess<LoanProduct>>(`/api/v1/loan-products/${id}`, decimalConfig))
}

export function listLoanProductVersions(id: string): Promise<LoanProductVersion[]> {
  return read(api.get<ApiSuccess<LoanProductVersion[]>>(`/api/v1/admin/loan-products/${id}/versions`, decimalConfig))
}

export function createLoanProduct(body: CreateLoanProductRequest): Promise<LoanProduct> {
  return read(api.post<ApiSuccess<LoanProduct>>('/api/v1/admin/loan-products', body, decimalConfig))
}

export function updateLoanProduct(id: string, body: CommercialTermsRequest): Promise<LoanProduct> {
  return read(api.put<ApiSuccess<LoanProduct>>(`/api/v1/admin/loan-products/${id}`, body, decimalConfig))
}

export function openLoanProductVersion(id: string, body: CreateLoanProductVersionRequest): Promise<LoanProduct> {
  return read(api.post<ApiSuccess<LoanProduct>>(`/api/v1/admin/loan-products/${id}/versions`, body, decimalConfig))
}

export function submitLoanProduct(id: string): Promise<LoanProduct> {
  return read(api.post<ApiSuccess<LoanProduct>>(`/api/v1/admin/loan-products/${id}/submit`, undefined, decimalConfig))
}

export function approveLoanProduct(id: string): Promise<LoanProduct> {
  return read(api.post<ApiSuccess<LoanProduct>>(`/api/v1/admin/loan-products/${id}/approve`, undefined, decimalConfig))
}

export function activateLoanProduct(id: string, body: ProductActionRequest = {}): Promise<LoanProduct> {
  return read(api.post<ApiSuccess<LoanProduct>>(`/api/v1/admin/loan-products/${id}/activate`, body, decimalConfig))
}

export function suspendLoanProduct(id: string, reason: string): Promise<LoanProduct> {
  return read(api.post<ApiSuccess<LoanProduct>>(`/api/v1/admin/loan-products/${id}/suspend`, { reason }, decimalConfig))
}

export function deactivateLoanProduct(id: string, reason: string): Promise<LoanProduct> {
  return read(api.post<ApiSuccess<LoanProduct>>(`/api/v1/admin/loan-products/${id}/deactivate`, { reason }, decimalConfig))
}
