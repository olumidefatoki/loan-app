import { api } from '../../../services/apiClient'
import { ApiRequestError } from '../../../services/apiError'
import type { ApiSuccess, PageResponse } from '../../../types/api'
import { preserveCoreDecimals } from '../decimals'
import type { CoreTransaction, DisbursementBody, Reconciliation } from '../types'

const decimalConfig = {
  transformResponse: [
    (data: unknown) => {
      if (typeof data !== 'string' || data.trim().length === 0) {
        return data
      }
      return preserveCoreDecimals(data)
    },
  ],
}

async function read<T>(request: Promise<{ status: number; data: ApiSuccess<T> }>, fallback: string): Promise<T> {
  const response = await request
  if (!response.data?.success || response.data.data == null) {
    throw new ApiRequestError(
      response.data?.message || fallback,
      response.status,
      response.data?.code ?? 'UNKNOWN',
      [],
      response.data?.correlationId,
    )
  }
  return response.data.data
}

export function listTransactions(query: { page: number; size: number; state?: string; kind?: string }): Promise<PageResponse<CoreTransaction>> {
  const params: Record<string, string | number> = { page: query.page, size: query.size }
  if (query.state) {
    params.state = query.state
  }
  if (query.kind) {
    params.kind = query.kind
  }
  return read(
    api.get<ApiSuccess<PageResponse<CoreTransaction>>>('/api/v1/admin/integrations/core-banking/transactions', { ...decimalConfig, params }),
    'Core banking transactions could not be loaded',
  ).then((page) => ({ ...page, items: page.items ?? [] }))
}

export function getTransaction(id: string): Promise<CoreTransaction> {
  return read(
    api.get<ApiSuccess<CoreTransaction>>(`/api/v1/admin/integrations/core-banking/transactions/${id}`, decimalConfig),
    'The core banking transaction could not be loaded',
  )
}

export function enquireTransaction(id: string): Promise<CoreTransaction> {
  return read(
    api.post<ApiSuccess<CoreTransaction>>(`/api/v1/admin/integrations/core-banking/transactions/${id}/enquiry`, undefined, decimalConfig),
    'The enquiry could not be completed',
  )
}

export function reconcileTransaction(id: string): Promise<Reconciliation> {
  return read(
    api.post<ApiSuccess<Reconciliation>>(`/api/v1/admin/integrations/core-banking/transactions/${id}/reconcile`, undefined, decimalConfig),
    'Reconciliation could not be completed',
  )
}

export function submitDisbursement(body: DisbursementBody): Promise<CoreTransaction> {
  return read(
    api.post<ApiSuccess<CoreTransaction>>('/api/v1/admin/integrations/core-banking/disbursements', body, decimalConfig),
    'The disbursement could not be submitted',
  )
}
