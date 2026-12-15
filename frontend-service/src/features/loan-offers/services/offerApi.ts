import { api } from '../../../services/apiClient'
import { ApiRequestError } from '../../../services/apiError'
import type { ApiSuccess, PageResponse } from '../../../types/api'
import { preserveDecimalJson } from '../decimals'
import type {
  AcceptOfferBody,
  Agreement,
  AgreementQuery,
  GenerateOfferBody,
  LoanOffer,
  LoanOfferSummary,
  OfferAuditPage,
  OfferCustomer,
  OfferKyc,
  OfferReasonBody,
  ScheduleItem,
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
      response.data?.message || 'The offer service returned an empty response',
      response.status,
      response.data?.code ?? 'UNKNOWN',
      [],
      response.data?.correlationId,
    )
  }
  return response.data.data
}

export function listMyOffers(page: number, size: number): Promise<PageResponse<LoanOfferSummary>> {
  return read(
    api.get<ApiSuccess<PageResponse<LoanOfferSummary>>>('/api/v1/customers/me/loan-offers', {
      ...decimalConfig,
      params: { page, size },
    }),
  )
}

export function getOffer(id: string): Promise<LoanOffer> {
  return read(api.get<ApiSuccess<LoanOffer>>(`/api/v1/loan-offers/${id}`, decimalConfig))
}

export function getSchedule(id: string, version?: number): Promise<ScheduleItem[]> {
  return read(
    api.get<ApiSuccess<ScheduleItem[]>>(`/api/v1/loan-offers/${id}/schedule`, {
      ...decimalConfig,
      params: version == null ? {} : { version },
    }),
  )
}

export function getAgreement(id: string, query: AgreementQuery = {}): Promise<Agreement> {
  const params: Record<string, string | number> = {}
  if (query.kind) {
    params.kind = query.kind
  }
  if (query.version != null) {
    params.version = query.version
  }
  return read(api.get<ApiSuccess<Agreement>>(`/api/v1/loan-offers/${id}/agreement`, { params }))
}

export async function listAgreementVersions(id: string, offerVersion: number): Promise<Agreement[]> {
  const count = Math.min(Math.max(offerVersion, 0), 20)
  const versions = await Promise.all(
    Array.from({ length: count }, (_, index) => count - index).map(async (version) => {
      try {
        return await getAgreement(id, { version, kind: 'LOAN' })
      } catch (error) {
        if (error instanceof ApiRequestError && error.status === 404) {
          return null
        }
        throw error
      }
    }),
  )
  return versions.filter((item): item is Agreement => item != null)
}

export function acceptOffer(id: string, body: AcceptOfferBody): Promise<LoanOffer> {
  return read(api.post<ApiSuccess<LoanOffer>>(`/api/v1/loan-offers/${id}/accept`, body, decimalConfig))
}

export function declineOffer(id: string, body: OfferReasonBody): Promise<LoanOffer> {
  return read(api.post<ApiSuccess<LoanOffer>>(`/api/v1/loan-offers/${id}/decline`, body, decimalConfig))
}

export function cancelOffer(id: string, body: OfferReasonBody): Promise<LoanOffer> {
  return read(api.post<ApiSuccess<LoanOffer>>(`/api/v1/loan-offers/${id}/cancel`, body, decimalConfig))
}

export function generateOffer(applicationId: string, body: GenerateOfferBody): Promise<LoanOffer> {
  return read(api.post<ApiSuccess<LoanOffer>>(`/api/v1/loan-applications/${applicationId}/generate-offer`, body, decimalConfig))
}

export function getMyCustomer(): Promise<OfferCustomer> {
  return read(api.get<ApiSuccess<OfferCustomer>>('/api/v1/customers/me'))
}

export function getOfferKyc(customerId: string): Promise<OfferKyc> {
  return read(api.get<ApiSuccess<OfferKyc>>(`/api/v1/customers/${customerId}/kyc`))
}

export function listOfferAudit(page: number, size: number, entityId?: string): Promise<OfferAuditPage> {
  return read(
    api.get<ApiSuccess<OfferAuditPage>>('/api/v1/admin/audit-logs', {
      params: {
        module: 'LOAN_OFFER',
        entityType: 'loan_offer',
        ...(entityId ? { entityId } : {}),
        page,
        size,
      },
    }),
  )
}
