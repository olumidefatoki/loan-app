import type { ApiSuccess, PageResponse } from '../../../types/api'
import { api } from '../../../services/apiClient'
import { ApiRequestError } from '../../../services/apiError'
import { preserveDecimalJson } from '../decimals'
import type {
  AllocateCollateralBody,
  AuditPage,
  CollateralDetail,
  CollateralListQuery,
  CollateralSummary,
  CreateCollateralBody,
  CreateGuarantorBody,
  CreateValuationBody,
  GuaranteeAcceptanceBody,
  Guarantor,
  GuarantorDocumentCode,
  GuarantorVerificationBody,
  LinkGuarantorBody,
  LoanCollateral,
  LoanCollateralList,
  LoanGuarantor,
  ReleaseCollateralBody,
  StoredDocument,
  UpdateCollateralBody,
  Valuation,
  ValuationDecisionBody,
  VerifyCollateralBody,
  CollateralDocumentCode,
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
      response.data?.message || 'The collateral service returned an empty response',
      response.status,
      response.data?.code ?? 'UNKNOWN',
      [],
      response.data?.correlationId,
    )
  }
  return response.data.data
}

function definedParams(params: Record<string, string | number | boolean | undefined>): Record<string, string | number | boolean> {
  return Object.fromEntries(
    Object.entries(params).filter((entry): entry is [string, string | number | boolean] => entry[1] !== undefined && entry[1] !== ''),
  )
}

export function listCollaterals(query: CollateralListQuery): Promise<PageResponse<CollateralSummary>> {
  return read(
    api.get<ApiSuccess<PageResponse<CollateralSummary>>>('/api/v1/collaterals', {
      ...decimalConfig,
      params: definedParams({
        customerId: query.customerId,
        type: query.type,
        status: query.status,
        q: query.q,
        page: query.page,
        size: query.size,
      }),
    }),
  )
}

export function getCollateral(id: string): Promise<CollateralDetail> {
  return read(api.get<ApiSuccess<CollateralDetail>>(`/api/v1/collaterals/${id}`, decimalConfig))
}

export function createCollateral(body: CreateCollateralBody): Promise<CollateralDetail> {
  return read(api.post<ApiSuccess<CollateralDetail>>('/api/v1/collaterals', body, decimalConfig))
}

export function updateCollateral(id: string, body: UpdateCollateralBody): Promise<CollateralDetail> {
  return read(api.put<ApiSuccess<CollateralDetail>>(`/api/v1/collaterals/${id}`, body, decimalConfig))
}

export function uploadCollateralDocument(id: string, documentCode: CollateralDocumentCode, file: File): Promise<StoredDocument> {
  const body = new FormData()
  body.append('file', file)
  return read(
    api.post<ApiSuccess<StoredDocument>>(`/api/v1/collaterals/${id}/documents`, body, {
      params: { documentCode },
    }),
  )
}

export async function downloadCollateralDocument(id: string, documentId: string): Promise<Blob> {
  const response = await api.get<Blob>(`/api/v1/collaterals/${id}/documents/${documentId}`, { responseType: 'blob' })
  return response.data
}

export function submitValuation(id: string, body: CreateValuationBody): Promise<Valuation> {
  return read(api.post<ApiSuccess<Valuation>>(`/api/v1/collaterals/${id}/valuations`, body, decimalConfig))
}

export function decideValuation(id: string, valuationId: string, body: ValuationDecisionBody): Promise<Valuation> {
  return read(api.post<ApiSuccess<Valuation>>(`/api/v1/collaterals/${id}/valuations/${valuationId}/decision`, body, decimalConfig))
}

export function verifyCollateral(id: string, body: VerifyCollateralBody): Promise<CollateralDetail> {
  return read(api.post<ApiSuccess<CollateralDetail>>(`/api/v1/collaterals/${id}/verify`, body, decimalConfig))
}

export function releaseCollateral(id: string, body: ReleaseCollateralBody): Promise<CollateralDetail> {
  return read(api.post<ApiSuccess<CollateralDetail>>(`/api/v1/collaterals/${id}/release`, body, decimalConfig))
}

export function allocateCollateral(applicationId: string, body: AllocateCollateralBody): Promise<LoanCollateral> {
  return read(api.post<ApiSuccess<LoanCollateral>>(`/api/v1/loan-applications/${applicationId}/collaterals`, body, decimalConfig))
}

export function listApplicationCollaterals(applicationId: string): Promise<LoanCollateralList> {
  return read(api.get<ApiSuccess<LoanCollateralList>>(`/api/v1/loan-applications/${applicationId}/collaterals`, decimalConfig))
}

export function createGuarantor(body: CreateGuarantorBody): Promise<Guarantor> {
  return read(api.post<ApiSuccess<Guarantor>>('/api/v1/guarantors', body, decimalConfig))
}

export function getGuarantor(id: string): Promise<Guarantor> {
  return read(api.get<ApiSuccess<Guarantor>>(`/api/v1/guarantors/${id}`, decimalConfig))
}

export function uploadGuarantorDocument(id: string, documentCode: GuarantorDocumentCode, file: File): Promise<StoredDocument> {
  const body = new FormData()
  body.append('file', file)
  return read(
    api.post<ApiSuccess<StoredDocument>>(`/api/v1/guarantors/${id}/documents`, body, {
      params: { documentCode },
    }),
  )
}

export async function downloadGuarantorDocument(id: string, documentId: string): Promise<Blob> {
  const response = await api.get<Blob>(`/api/v1/guarantors/${id}/documents/${documentId}`, { responseType: 'blob' })
  return response.data
}

export function verifyGuarantor(id: string, body: GuarantorVerificationBody): Promise<Guarantor> {
  return read(api.post<ApiSuccess<Guarantor>>(`/api/v1/guarantors/${id}/verify`, body, decimalConfig))
}

export function acceptGuarantee(id: string, body: GuaranteeAcceptanceBody): Promise<Guarantor> {
  return read(api.post<ApiSuccess<Guarantor>>(`/api/v1/guarantors/${id}/accept`, body, decimalConfig))
}

export function linkGuarantor(applicationId: string, body: LinkGuarantorBody): Promise<LoanGuarantor> {
  return read(api.post<ApiSuccess<LoanGuarantor>>(`/api/v1/loan-applications/${applicationId}/guarantors`, body, decimalConfig))
}

export function listApplicationGuarantors(applicationId: string): Promise<LoanGuarantor[]> {
  return read(api.get<ApiSuccess<LoanGuarantor[]>>(`/api/v1/loan-applications/${applicationId}/guarantors`, decimalConfig))
}

export function listEntityAudit(entityType: 'collateral' | 'guarantor', entityId: string, page: number, size: number): Promise<AuditPage> {
  return read(
    api.get<ApiSuccess<AuditPage>>('/api/v1/admin/audit-logs', {
      params: {
        module: entityType === 'collateral' ? 'COLLATERAL' : 'GUARANTOR',
        entityType,
        entityId,
        page,
        size,
      },
    }),
  )
}
