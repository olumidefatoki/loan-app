import type {
  CustomerSegment,
  ExportFormat,
  ExportRequest,
  LoanStatus,
  ReportCode,
  ReportFilters,
  ReportQueryParams,
  RepaymentStatus,
  SecurityClass,
} from './types'

export const PAGE_SIZE = 20

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/
const RISK_PATTERN = /^[A-Z0-9_]{1,32}$/

export const CUSTOMER_SEGMENTS = ['INDIVIDUAL', 'SME'] as const satisfies readonly CustomerSegment[]
export const LOAN_STATUSES = ['PENDING_ACTIVATION', 'ACTIVE', 'OVERDUE', 'CLOSED'] as const satisfies readonly LoanStatus[]
export const SECURITY_CLASSES = ['SECURED', 'UNSECURED'] as const satisfies readonly SecurityClass[]
export const REPAYMENT_STATUSES = [
  'RECEIVED',
  'AWAITING_CONFIRMATION',
  'FAILED',
  'POSTED',
  'REVERSAL_PENDING',
  'REVERSED',
] as const satisfies readonly RepaymentStatus[]

export function emptyFilters(): ReportFilters {
  return {
    startDate: '',
    endDate: '',
    branchId: '',
    productId: '',
    customerSegment: '',
    loanStatus: '',
    riskCategory: '',
    loanOfficerId: '',
    security: '',
    repaymentStatus: '',
    page: 0,
  }
}

export function isUuid(value: string): boolean {
  return UUID_PATTERN.test(value.trim())
}

export function readFilters(params: URLSearchParams): ReportFilters {
  return {
    startDate: dateOrBlank(params.get('startDate')),
    endDate: dateOrBlank(params.get('endDate')),
    branchId: text(params.get('branchId')),
    productId: text(params.get('productId')),
    customerSegment: oneOf(params.get('customerSegment'), CUSTOMER_SEGMENTS),
    loanStatus: oneOf(params.get('loanStatus'), LOAN_STATUSES),
    riskCategory: text(params.get('riskCategory')),
    loanOfficerId: text(params.get('loanOfficerId')),
    security: oneOf(params.get('security'), SECURITY_CLASSES),
    repaymentStatus: oneOf(params.get('repaymentStatus'), REPAYMENT_STATUSES),
    page: pageNumber(params.get('page')),
  }
}

export function writeFilters(filters: ReportFilters): URLSearchParams {
  const params = new URLSearchParams()
  assign(params, 'startDate', filters.startDate)
  assign(params, 'endDate', filters.endDate)
  assign(params, 'branchId', filters.branchId)
  assign(params, 'productId', filters.productId)
  assign(params, 'customerSegment', filters.customerSegment)
  assign(params, 'loanStatus', filters.loanStatus)
  assign(params, 'riskCategory', filters.riskCategory)
  assign(params, 'loanOfficerId', filters.loanOfficerId)
  assign(params, 'security', filters.security)
  assign(params, 'repaymentStatus', filters.repaymentStatus)
  if (filters.page > 0) {
    params.set('page', String(filters.page))
  }
  return params
}

/**
 * Returns a message when the filters must not be sent.
 * Branch membership is checked against the branches on the signed-in profile.
 */
export function filterIssue(filters: ReportFilters, branchIds: readonly string[]): string | null {
  const start = filters.startDate.trim()
  const end = filters.endDate.trim()
  if ((start === '') !== (end === '')) {
    return 'Enter both a start date and an end date, or leave both blank.'
  }
  if (start && end && end < start) {
    return 'The end date must be on or after the start date.'
  }
  const branch = filters.branchId.trim()
  if (branch) {
    if (!isUuid(branch)) {
      return 'Branch must be a branch identifier.'
    }
    if (branchIds.length > 0 && !branchIds.some((id) => id.toLowerCase() === branch.toLowerCase())) {
      return 'That branch is outside the branches on your profile.'
    }
  }
  if (filters.productId.trim() && !isUuid(filters.productId)) {
    return 'Loan product must be a product identifier.'
  }
  if (filters.loanOfficerId.trim() && !isUuid(filters.loanOfficerId)) {
    return 'Loan officer must be a staff identifier.'
  }
  if (filters.riskCategory.trim() && !RISK_PATTERN.test(filters.riskCategory.trim().toUpperCase())) {
    return 'Risk category can use letters, numbers, and underscores only.'
  }
  return null
}

export function toReportParams(filters: ReportFilters): ReportQueryParams {
  const params: ReportQueryParams = { page: filters.page, size: PAGE_SIZE }
  if (filters.startDate && filters.endDate) {
    params.startDate = filters.startDate
    params.endDate = filters.endDate
  }
  if (filters.branchId.trim()) {
    params.branchId = filters.branchId.trim()
  }
  if (filters.productId.trim()) {
    params.productId = filters.productId.trim()
  }
  if (filters.customerSegment) {
    params.customerSegment = filters.customerSegment
  }
  if (filters.loanStatus) {
    params.loanStatus = filters.loanStatus
  }
  const risk = filters.riskCategory.trim().toUpperCase()
  if (risk) {
    params.riskCategory = risk
  }
  if (filters.loanOfficerId.trim()) {
    params.loanOfficerId = filters.loanOfficerId.trim()
  }
  if (filters.security) {
    params.security = filters.security
  }
  if (filters.repaymentStatus) {
    params.repaymentStatus = filters.repaymentStatus
  }
  return params
}

export function toExportRequest(report: ReportCode, format: ExportFormat, filters: ReportFilters): ExportRequest {
  const params = toReportParams(filters)
  return {
    report,
    format,
    startDate: params.startDate,
    endDate: params.endDate,
    branchId: params.branchId,
    productId: params.productId,
    customerSegment: params.customerSegment,
    loanStatus: params.loanStatus,
    riskCategory: params.riskCategory,
    loanOfficerId: params.loanOfficerId,
    security: params.security,
    repaymentStatus: params.repaymentStatus,
  }
}

export function withLoanStatus(params: ReportQueryParams, loanStatus: LoanStatus): ReportQueryParams {
  return { ...params, loanStatus, page: 0 }
}

function dateOrBlank(value: string | null): string {
  const textValue = text(value)
  return DATE_PATTERN.test(textValue) ? textValue : ''
}

function text(value: string | null): string {
  return value?.trim() ?? ''
}

function oneOf<T extends string>(value: string | null, allowed: readonly T[]): T | '' {
  const token = text(value).toUpperCase()
  return allowed.find((item) => item === token) ?? ''
}

function pageNumber(value: string | null): number {
  if (!value || !/^\d+$/.test(value)) {
    return 0
  }
  const page = Number(value)
  if (!Number.isSafeInteger(page) || page > 500) {
    return 0
  }
  return page
}

function assign(params: URLSearchParams, key: string, value: string): void {
  if (value.trim()) {
    params.set(key, value.trim())
  }
}
