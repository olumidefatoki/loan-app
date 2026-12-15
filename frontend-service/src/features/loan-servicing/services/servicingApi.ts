import { api } from '../../../services/apiClient'
import { ApiRequestError } from '../../../services/apiError'
import type { ApiSuccess, PageResponse } from '../../../types/api'
import { preserveDecimalJson } from '../decimals'
import type {
  AuditPage,
  Balance,
  LoanAccount,
  Repayment,
  RepaymentPayload,
  Restructuring,
  Schedule,
  ServicingCustomer,
  SettlementPayload,
  SettlementQuote,
  Statement,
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
      response.data?.message || 'The loan account service returned an empty response',
      response.status,
      response.data?.code ?? 'UNKNOWN',
      [],
      response.data?.correlationId,
    )
  }
  return response.data.data
}

export type LoanListQuery = {
  page: number
  size: number
  status?: string
  customerId?: string
}

export function listLoanAccounts(query: LoanListQuery): Promise<PageResponse<LoanAccount>> {
  const params: Record<string, string | number> = { page: query.page, size: query.size }
  if (query.status) {
    params.status = query.status
  }
  if (query.customerId) {
    params.customerId = query.customerId
  }
  return read(
    api.get<ApiSuccess<PageResponse<LoanAccount>>>('/api/v1/loan-accounts', {
      ...decimalConfig,
      params,
    }),
  ).then((page) => ({ ...page, items: page.items ?? [] }))
}

export function getLoanAccount(id: string): Promise<LoanAccount> {
  return read(api.get<ApiSuccess<LoanAccount>>(`/api/v1/loan-accounts/${id}`, decimalConfig))
}

export function getLoanBalance(id: string): Promise<Balance> {
  return read(api.get<ApiSuccess<Balance>>(`/api/v1/loan-accounts/${id}/balance`, decimalConfig))
}

export function getLoanSchedule(id: string, version?: number): Promise<Schedule> {
  return read(
    api.get<ApiSuccess<Schedule>>(`/api/v1/loan-accounts/${id}/schedule`, {
      ...decimalConfig,
      params: version == null ? {} : { version },
    }),
  ).then((schedule) => ({ ...schedule, lines: schedule.lines ?? [] }))
}

export function getLoanStatement(id: string, from?: string, to?: string): Promise<Statement> {
  const params: Record<string, string> = {}
  if (from) {
    params.from = from
  }
  if (to) {
    params.to = to
  }
  return read(
    api.get<ApiSuccess<Statement>>(`/api/v1/loan-accounts/${id}/statement`, {
      ...decimalConfig,
      params,
    }),
  ).then((statement) => ({
    ...statement,
    movements: statement.movements ?? [],
    events: statement.events ?? [],
    repayments: (statement.repayments ?? []).map((repayment) => ({
      ...repayment,
      allocations: repayment.allocations ?? [],
    })),
  }))
}

export function quoteSettlement(id: string, valueDate: string): Promise<SettlementQuote> {
  const body = valueDate.trim().length > 0 ? { valueDate: valueDate.trim() } : {}
  return read(api.post<ApiSuccess<SettlementQuote>>(`/api/v1/loan-accounts/${id}/settlement-quote`, body, decimalConfig))
}

export function settleLoan(id: string, body: SettlementPayload): Promise<Repayment> {
  return read(api.post<ApiSuccess<Repayment>>(`/api/v1/loan-accounts/${id}/settle`, body, decimalConfig)).then(withAllocations)
}

export function recordRepayment(body: RepaymentPayload): Promise<Repayment> {
  return read(api.post<ApiSuccess<Repayment>>('/api/v1/repayments', body, decimalConfig)).then(withAllocations)
}

export function getRepayment(id: string): Promise<Repayment> {
  return read(api.get<ApiSuccess<Repayment>>(`/api/v1/repayments/${id}`, decimalConfig)).then(withAllocations)
}

export function listRestructuring(id: string): Promise<Restructuring[]> {
  return read(api.get<ApiSuccess<Restructuring[]>>(`/api/v1/loan-accounts/${id}/restructuring-history`, decimalConfig)).then(
    (items) => items ?? [],
  )
}

export function listLoanAudit(entityId: string, page: number, size: number): Promise<AuditPage> {
  return read(
    api.get<ApiSuccess<AuditPage>>('/api/v1/admin/audit-logs', {
      params: {
        module: 'LOAN_ACCOUNT',
        entityType: 'loan_account',
        entityId,
        page,
        size,
      },
    }),
  ).then((audit) => ({ ...audit, items: audit.items ?? [] }))
}

export function getServicingCustomer(id: string): Promise<ServicingCustomer> {
  return read(api.get<ApiSuccess<ServicingCustomer>>(`/api/v1/customers/${id}`))
}

export function getMyCustomer(): Promise<ServicingCustomer> {
  return read(api.get<ApiSuccess<ServicingCustomer>>('/api/v1/customers/me'))
}

function withAllocations(repayment: Repayment): Repayment {
  return { ...repayment, allocations: repayment.allocations ?? [] }
}
