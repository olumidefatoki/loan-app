import type { ApiSuccess, PageResponse } from '../../../types/api'
import { api } from '../../../services/apiClient'
import { ApiRequestError } from '../../../services/apiError'
import type {
  BureauCheck,
  CreditAssessment,
  CreditDashboard,
  CreditQueueItem,
  CreditReport,
  CreditRule,
  CustomerProfile,
  DashboardQuery,
  KycDetail,
  LoanApplicationDetail,
  QueueQuery,
  RecommendRequest,
  SaveCreditRuleRequest,
  ScoringModel,
  AssessmentComment,
} from '../types'

async function read<T>(request: Promise<{ status: number; data: ApiSuccess<T> }>): Promise<T> {
  const response = await request
  if (!response.data?.success || response.data.data == null) {
    throw new ApiRequestError(
      response.data?.message || 'The credit service returned an empty response',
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

export function getCreditDashboard(query: DashboardQuery = {}): Promise<CreditDashboard> {
  return read(
    api.get<ApiSuccess<CreditDashboard>>('/api/v1/dashboard/credit', {
      params: definedParams({ startDate: query.startDate, endDate: query.endDate }),
    }),
  )
}

export function listAssessmentQueue(query: QueueQuery): Promise<PageResponse<CreditQueueItem>> {
  return read(
    api.get<ApiSuccess<PageResponse<CreditQueueItem>>>('/api/v1/admin/credit-assessments/queue', {
      params: definedParams({
        decision: query.decision,
        includeUnassigned: query.includeUnassigned,
        page: query.page,
        size: query.size,
      }),
    }),
  )
}

export function openAssessment(applicationId: string): Promise<CreditAssessment> {
  return read(api.post<ApiSuccess<CreditAssessment>>('/api/v1/credit-assessments', { applicationId }))
}

export function getAssessment(id: string): Promise<CreditAssessment> {
  return read(api.get<ApiSuccess<CreditAssessment>>(`/api/v1/credit-assessments/${id}`))
}

export function getAssessmentReport(id: string): Promise<CreditReport> {
  return read(api.get<ApiSuccess<CreditReport>>(`/api/v1/credit-assessments/${id}/report`))
}

export function evaluateAssessment(id: string): Promise<CreditAssessment> {
  return read(api.post<ApiSuccess<CreditAssessment>>(`/api/v1/credit-assessments/${id}/evaluate`))
}

export function requestBureauCheck(id: string): Promise<BureauCheck> {
  return read(api.post<ApiSuccess<BureauCheck>>(`/api/v1/credit-assessments/${id}/bureau-check`))
}

export function addAssessmentComment(id: string, comment: string): Promise<AssessmentComment> {
  return read(api.post<ApiSuccess<AssessmentComment>>(`/api/v1/credit-assessments/${id}/comments`, { comment }))
}

export function submitRecommendation(id: string, body: RecommendRequest): Promise<CreditAssessment> {
  return read(api.post<ApiSuccess<CreditAssessment>>(`/api/v1/credit-assessments/${id}/recommend`, body))
}

export function getLoanApplication(id: string): Promise<LoanApplicationDetail> {
  return read(api.get<ApiSuccess<LoanApplicationDetail>>(`/api/v1/loan-applications/${id}`))
}

export function getCustomer(id: string): Promise<CustomerProfile> {
  return read(api.get<ApiSuccess<CustomerProfile>>(`/api/v1/customers/${id}`))
}

export function getCustomerKyc(id: string): Promise<KycDetail> {
  return read(api.get<ApiSuccess<KycDetail>>(`/api/v1/customers/${id}/kyc`))
}

export function listCreditRules(): Promise<CreditRule[]> {
  return read(api.get<ApiSuccess<CreditRule[]>>('/api/v1/admin/credit-scoring/rules'))
}

export function updateCreditRule(id: string, body: SaveCreditRuleRequest): Promise<CreditRule> {
  return read(api.put<ApiSuccess<CreditRule>>(`/api/v1/admin/credit-scoring/rules/${id}`, body))
}

export function listScoringModels(): Promise<ScoringModel[]> {
  return read(api.get<ApiSuccess<ScoringModel[]>>('/api/v1/admin/credit-scoring/models'))
}

export function getScoringModel(id: string): Promise<ScoringModel> {
  return read(api.get<ApiSuccess<ScoringModel>>(`/api/v1/admin/credit-scoring/models/${id}`))
}

export function activateScoringModel(id: string): Promise<ScoringModel> {
  return read(api.post<ApiSuccess<ScoringModel>>(`/api/v1/admin/credit-scoring/models/${id}/activate`))
}

export function ruleWriteBody(rule: CreditRule, active: boolean): SaveCreditRuleRequest {
  if (!rule.code || !rule.name || !rule.description || !rule.segment || !rule.ruleType || !rule.failureOutcome || !rule.policyVersion) {
    throw new ApiRequestError('The credit service did not return a complete rule, so it was left unchanged.', 0, 'INCOMPLETE_RULE', [])
  }
  return {
    code: rule.code,
    name: rule.name,
    description: rule.description,
    segment: rule.segment,
    productId: rule.productId,
    ruleType: rule.ruleType,
    mandatory: Boolean(rule.mandatory),
    exceptionAllowed: Boolean(rule.exceptionAllowed),
    threshold: rule.threshold,
    failureOutcome: rule.failureOutcome,
    policyVersion: rule.policyVersion,
    active,
  }
}
