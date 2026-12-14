import type { LoanCollateralList, LoanGuarantor } from '../../collateral/types'
import type { CreditAssessment, CustomerProfile } from '../../credit-assessment/types'
import type { LoanProduct } from '../../loan-products/types'
import type { LoanApplication } from '../../loan-origination/types'
import { api } from '../../../services/apiClient'
import { ApiRequestError } from '../../../services/apiError'
import type { ApiSuccess, PageResponse } from '../../../types/api'
import { preserveDecimalJson } from '../decimals'
import type { ScheduleLine } from '../types'
import type {
  Approval,
  ApprovalDecisionBody,
  ApprovalHistoryEntry,
  ApprovalMatrix,
  CreateApprovalBody,
  DelegateApprovalBody,
  Delegation,
  GrantDelegationBody,
  SaveApprovalMatrixBody,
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
      response.data?.message || 'The approval service returned an empty response',
      response.status,
      response.data?.code ?? 'UNKNOWN',
      [],
      response.data?.correlationId,
    )
  }
  return response.data.data
}

export type ApprovalApplication = LoanApplication & {
  interestRate?: string | number | null
  schedule?: ScheduleLine[] | null
}

export function createApproval(body: CreateApprovalBody): Promise<Approval> {
  return read(api.post<ApiSuccess<Approval>>('/api/v1/approvals', body, decimalConfig))
}

export function listMyApprovalQueue(page: number, size: number): Promise<PageResponse<Approval>> {
  return read(
    api.get<ApiSuccess<PageResponse<Approval>>>('/api/v1/approvals/my-queue', {
      ...decimalConfig,
      params: { page, size },
    }),
  )
}

export function getApproval(id: string): Promise<Approval> {
  return read(api.get<ApiSuccess<Approval>>(`/api/v1/approvals/${id}`, decimalConfig))
}

export function approveApproval(id: string, body: ApprovalDecisionBody): Promise<Approval> {
  return read(api.post<ApiSuccess<Approval>>(`/api/v1/approvals/${id}/approve`, body, decimalConfig))
}

export function rejectApproval(id: string, body: ApprovalDecisionBody): Promise<Approval> {
  return read(api.post<ApiSuccess<Approval>>(`/api/v1/approvals/${id}/reject`, body, decimalConfig))
}

export function returnApproval(id: string, body: ApprovalDecisionBody): Promise<Approval> {
  return read(api.post<ApiSuccess<Approval>>(`/api/v1/approvals/${id}/return`, body, decimalConfig))
}

export function requestApprovalInformation(id: string, body: ApprovalDecisionBody): Promise<Approval> {
  return read(api.post<ApiSuccess<Approval>>(`/api/v1/approvals/${id}/request-information`, body, decimalConfig))
}

export function delegateApproval(id: string, body: DelegateApprovalBody): Promise<Approval> {
  return read(api.post<ApiSuccess<Approval>>(`/api/v1/approvals/${id}/delegate`, body, decimalConfig))
}

export function getApprovalHistory(id: string): Promise<ApprovalHistoryEntry[]> {
  return read(api.get<ApiSuccess<ApprovalHistoryEntry[]>>(`/api/v1/approvals/${id}/history`, decimalConfig))
}

export function listApprovalMatrices(): Promise<ApprovalMatrix[]> {
  return read(api.get<ApiSuccess<ApprovalMatrix[]>>('/api/v1/admin/approval-matrices', decimalConfig))
}

export function getApprovalMatrix(id: string): Promise<ApprovalMatrix> {
  return read(api.get<ApiSuccess<ApprovalMatrix>>(`/api/v1/admin/approval-matrices/${id}`, decimalConfig))
}

export function createApprovalMatrix(body: SaveApprovalMatrixBody): Promise<ApprovalMatrix> {
  return read(api.post<ApiSuccess<ApprovalMatrix>>('/api/v1/admin/approval-matrices', body, decimalConfig))
}

export function updateApprovalMatrix(id: string, body: SaveApprovalMatrixBody): Promise<ApprovalMatrix> {
  return read(api.put<ApiSuccess<ApprovalMatrix>>(`/api/v1/admin/approval-matrices/${id}`, body, decimalConfig))
}

export async function deleteApprovalMatrix(id: string): Promise<void> {
  await api.delete(`/api/v1/admin/approval-matrices/${id}`)
}

export function activateApprovalMatrix(id: string): Promise<ApprovalMatrix> {
  return read(api.post<ApiSuccess<ApprovalMatrix>>(`/api/v1/admin/approval-matrices/${id}/activate`, undefined, decimalConfig))
}

export function listDelegations(userId?: string): Promise<Delegation[]> {
  return read(
    api.get<ApiSuccess<Delegation[]>>('/api/v1/admin/approval-delegations', {
      ...decimalConfig,
      params: userId ? { userId } : {},
    }),
  )
}

export function grantDelegation(body: GrantDelegationBody): Promise<Delegation> {
  return read(api.post<ApiSuccess<Delegation>>('/api/v1/admin/approval-delegations', body, decimalConfig))
}

export async function revokeDelegation(id: string): Promise<void> {
  await api.delete(`/api/v1/admin/approval-delegations/${id}`)
}

export function getApprovalApplication(id: string): Promise<ApprovalApplication> {
  return read(api.get<ApiSuccess<ApprovalApplication>>(`/api/v1/loan-applications/${id}`, decimalConfig))
}

export function getApprovalCustomer(id: string): Promise<CustomerProfile> {
  return read(api.get<ApiSuccess<CustomerProfile>>(`/api/v1/customers/${id}`, decimalConfig))
}

export function getApprovalAssessment(id: string): Promise<CreditAssessment> {
  return read(api.get<ApiSuccess<CreditAssessment>>(`/api/v1/credit-assessments/${id}`, decimalConfig))
}

export function getApprovalProduct(id: string): Promise<LoanProduct> {
  return read(api.get<ApiSuccess<LoanProduct>>(`/api/v1/loan-products/${id}`, decimalConfig))
}

export function listApprovalCollaterals(applicationId: string): Promise<LoanCollateralList> {
  return read(api.get<ApiSuccess<LoanCollateralList>>(`/api/v1/loan-applications/${applicationId}/collaterals`, decimalConfig))
}

export function listApprovalGuarantors(applicationId: string): Promise<LoanGuarantor[]> {
  return read(api.get<ApiSuccess<LoanGuarantor[]>>(`/api/v1/loan-applications/${applicationId}/guarantors`, decimalConfig))
}
