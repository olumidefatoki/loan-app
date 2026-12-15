import { api } from '../../../services/apiClient'
import { ApiRequestError } from '../../../services/apiError'
import type { ApiSuccess, PageResponse } from '../../../types/api'
import { preserveDecimalJson } from '../decimals'
import type {
  BranchDashboard,
  CollectionsDashboard,
  CreditDashboard,
  DefaultReport,
  DelinquencyReport,
  ExportRequest,
  ExportResponse,
  GroupReport,
  IncomeReport,
  MoneyReport,
  OperationsDashboard,
  ParSummary,
  PortfolioReport,
  ReconciliationReport,
  ReportProductOption,
  ReportQueryParams,
  WriteOffReport,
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

function definedParams(params: ReportQueryParams): Record<string, string | number> {
  return Object.fromEntries(
    Object.entries(params).filter((entry): entry is [string, string | number] => entry[1] !== undefined && entry[1] !== ''),
  )
}

function getReport<T>(path: string, params: ReportQueryParams): Promise<T> {
  return read(
    api.get<ApiSuccess<T>>(path, {
      ...decimalConfig,
      params: definedParams(params),
    }),
    'The reporting service returned an empty response',
  )
}

export function getOperationsDashboard(params: ReportQueryParams): Promise<OperationsDashboard> {
  return getReport('/api/v1/dashboard/operations', params)
}

export function getCreditDashboard(params: ReportQueryParams): Promise<CreditDashboard> {
  return getReport('/api/v1/dashboard/credit', params)
}

export function getCollectionsDashboard(params: ReportQueryParams): Promise<CollectionsDashboard> {
  return getReport('/api/v1/dashboard/collections', params)
}

export function getBranchDashboard(params: ReportQueryParams): Promise<BranchDashboard> {
  return getReport<BranchDashboard>('/api/v1/dashboard/branch', params).then((report) => ({
    ...report,
    branches: report.branches ?? [],
  }))
}

export function getPortfolioReport(params: ReportQueryParams): Promise<PortfolioReport> {
  return getReport<PortfolioReport>('/api/v1/reports/loan-portfolio', params).then((report) => ({
    ...report,
    individualAndSme: report.individualAndSme ?? [],
    securedAndUnsecured: report.securedAndUnsecured ?? [],
    creditRisk: report.creditRisk ?? [],
    products: report.products ?? [],
    branches: report.branches ?? [],
  }))
}

export function getDisbursementReport(params: ReportQueryParams): Promise<MoneyReport> {
  return getReport('/api/v1/reports/disbursements', params)
}

export function getRepaymentReport(params: ReportQueryParams): Promise<MoneyReport> {
  return getReport('/api/v1/reports/repayments', params)
}

export function getDefaultReport(params: ReportQueryParams): Promise<DefaultReport> {
  return getReport('/api/v1/reports/defaults', params)
}

export function getBranchPerformance(params: ReportQueryParams): Promise<GroupReport> {
  return getReport<GroupReport>('/api/v1/reports/branch-performance', params).then((report) => ({
    ...report,
    rows: report.rows ?? [],
  }))
}

export function getProductPerformance(params: ReportQueryParams): Promise<GroupReport> {
  return getReport<GroupReport>('/api/v1/reports/product-performance', params).then((report) => ({
    ...report,
    rows: report.rows ?? [],
  }))
}

export function getReconciliationReport(params: ReportQueryParams): Promise<ReconciliationReport> {
  return getReport<ReconciliationReport>('/api/v1/reports/reconciliation', params).then((report) => ({
    ...report,
    measures: report.measures ?? [],
  }))
}

export function getParReport(params: ReportQueryParams): Promise<ParSummary> {
  return getReport('/api/v1/reports/management-par', params)
}

export function getInterestReport(params: ReportQueryParams): Promise<IncomeReport> {
  return getReport<IncomeReport>('/api/v1/reports/interest-income', params).then((report) => ({
    ...report,
    products: report.products ?? [],
  }))
}

export function getFeeReport(params: ReportQueryParams): Promise<IncomeReport> {
  return getReport<IncomeReport>('/api/v1/reports/fee-income', params).then((report) => ({
    ...report,
    products: report.products ?? [],
  }))
}

export function getOutstandingReport(params: ReportQueryParams): Promise<MoneyReport> {
  return getReport('/api/v1/reports/outstanding', params)
}

export function getMaturityReport(params: ReportQueryParams): Promise<MoneyReport> {
  return getReport('/api/v1/reports/maturity', params)
}

export function getDelinquencyReport(params: ReportQueryParams): Promise<DelinquencyReport> {
  return getReport('/api/v1/reports/delinquency', params)
}

export function getClosuresReport(params: ReportQueryParams): Promise<MoneyReport> {
  return getReport('/api/v1/reports/closures', params)
}

export function getRestructuredReport(params: ReportQueryParams): Promise<MoneyReport> {
  return getReport('/api/v1/reports/restructured', params)
}

export function getWriteOffReport(params: ReportQueryParams): Promise<WriteOffReport> {
  return getReport('/api/v1/reports/write-offs', params)
}

export function requestExport(body: ExportRequest): Promise<ExportResponse> {
  return read(
    api.post<ApiSuccess<ExportResponse>>('/api/v1/reports/exports', body, decimalConfig),
    'The export request returned an empty response',
  )
}

export function getExport(id: string): Promise<ExportResponse> {
  return read(
    api.get<ApiSuccess<ExportResponse>>(`/api/v1/reports/exports/${id}`, decimalConfig),
    'The export status returned an empty response',
  )
}

export async function downloadExport(id: string, token: string): Promise<Blob> {
  const response = await api.get<Blob>(`/api/v1/reports/exports/${id}/download`, {
    params: { token },
    responseType: 'blob',
  })
  return response.data
}

export async function listReportProducts(): Promise<ReportProductOption[]> {
  const page = await read(
    api.get<ApiSuccess<PageResponse<ReportProductOption>>>('/api/v1/loan-products', {
      params: { page: 0, size: 100 },
    }),
    'The loan product list returned an empty response',
  )
  return (page.items ?? []).flatMap((item) => (item.id ? [item] : []))
}
