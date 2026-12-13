import type { ApiSuccess, PageResponse } from '../../../types/api'
import { api } from '../../../services/apiClient'
import { ApiRequestError } from '../../../services/apiError'
import type {
  AccountVerifyInput,
  AuditPage,
  BankAccount,
  BeneficialOwnerInput,
  CreateCustomerInput,
  Customer,
  CustomerDocument,
  CustomerSearchQuery,
  CustomerSummary,
  DirectorInput,
  DocumentType,
  IndividualProfileInput,
  KycDetail,
  Party,
  ScreeningDetail,
  SmeProfileInput,
  UpdateCustomerInput,
} from '../types'

const channel = { headers: { 'X-Client-Channel': 'WEB' } }

async function read<T>(request: Promise<{ status: number; data: ApiSuccess<T> }>): Promise<T> {
  const response = await request
  if (!response.data?.success || response.data.data == null) {
    throw new ApiRequestError(
      response.data?.message || 'The customer service returned an empty response',
      response.status,
      response.data?.code ?? 'UNKNOWN',
      [],
      response.data?.correlationId,
    )
  }
  return response.data.data
}

function definedParams(params: CustomerSearchQuery): Record<string, string | number> {
  return Object.fromEntries(
    Object.entries(params).filter((entry): entry is [string, string | number] => entry[1] !== undefined && entry[1] !== ''),
  )
}

export function searchCustomers(query: CustomerSearchQuery): Promise<PageResponse<CustomerSummary>> {
  return read(api.get<ApiSuccess<PageResponse<CustomerSummary>>>('/api/v1/customers', { params: definedParams(query) }))
}

export function createCustomer(body: CreateCustomerInput): Promise<Customer> {
  return read(api.post<ApiSuccess<Customer>>('/api/v1/customers', body, channel))
}

export function getCustomer(id: string): Promise<Customer> {
  return read(api.get<ApiSuccess<Customer>>(`/api/v1/customers/${id}`))
}

export function updateCustomer(id: string, body: UpdateCustomerInput): Promise<Customer> {
  return read(api.put<ApiSuccess<Customer>>(`/api/v1/customers/${id}`, body, channel))
}

export function saveIndividualProfile(id: string, body: IndividualProfileInput): Promise<Customer> {
  return read(api.post<ApiSuccess<Customer>>(`/api/v1/customers/${id}/individual-profile`, body, channel))
}

export function saveSmeProfile(id: string, body: SmeProfileInput): Promise<Customer> {
  return read(api.post<ApiSuccess<Customer>>(`/api/v1/customers/${id}/sme-profile`, body, channel))
}

export function addDirector(id: string, body: DirectorInput): Promise<Party> {
  return read(api.post<ApiSuccess<Party>>(`/api/v1/customers/${id}/directors`, body, channel))
}

export function addBeneficialOwner(id: string, body: BeneficialOwnerInput): Promise<Party> {
  return read(api.post<ApiSuccess<Party>>(`/api/v1/customers/${id}/beneficial-owners`, body, channel))
}

export function runKyc(id: string): Promise<KycDetail> {
  return read(api.post<ApiSuccess<KycDetail>>(`/api/v1/customers/${id}/kyc`, {}, channel))
}

export function getCustomerKyc(id: string): Promise<KycDetail> {
  return read(api.get<ApiSuccess<KycDetail>>(`/api/v1/customers/${id}/kyc`))
}

export function uploadCustomerDocument(id: string, documentType: DocumentType, file: File): Promise<CustomerDocument> {
  const body = new FormData()
  body.append('documentType', documentType)
  body.append('file', file)
  return read(api.post<ApiSuccess<CustomerDocument>>(`/api/v1/customers/${id}/documents`, body, channel))
}

export function listCustomerDocuments(id: string): Promise<CustomerDocument[]> {
  return read(api.get<ApiSuccess<CustomerDocument[]>>(`/api/v1/customers/${id}/documents`))
}

export async function downloadCustomerDocument(id: string, documentId: string): Promise<Blob> {
  const response = await api.get<Blob>(`/api/v1/customers/${id}/documents/${documentId}`, { responseType: 'blob' })
  return response.data
}

export function verifyBankAccount(id: string, body: AccountVerifyInput): Promise<BankAccount> {
  return read(api.post<ApiSuccess<BankAccount>>(`/api/v1/customers/${id}/accounts/verify`, body, channel))
}

export function listBankAccounts(id: string): Promise<BankAccount[]> {
  return read(api.get<ApiSuccess<BankAccount[]>>(`/api/v1/customers/${id}/accounts`))
}

export function getScreening(id: string): Promise<ScreeningDetail> {
  return read(api.get<ApiSuccess<ScreeningDetail>>(`/api/v1/customers/${id}/screening`))
}

export function listCustomerAudit(id: string, page = 0, size = 20): Promise<AuditPage> {
  return read(
    api.get<ApiSuccess<AuditPage>>('/api/v1/admin/audit-logs', {
      params: { module: 'CUSTOMER', entityType: 'customer', entityId: id, page, size },
    }),
  )
}
