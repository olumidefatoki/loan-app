import type { ExportFormat, ReportCode } from './types'

export const REPORT_CODES: readonly ReportCode[] = [
  'DISBURSEMENTS',
  'REPAYMENTS',
  'LOAN_PORTFOLIO',
  'PAR',
  'DEFAULTS',
  'BRANCH_PERFORMANCE',
  'PRODUCT_PERFORMANCE',
  'COLLECTIONS',
  'RECONCILIATION',
  'DELINQUENCY',
  'OUTSTANDING',
  'INTEREST_INCOME',
  'FEE_INCOME',
  'MATURITY',
  'CLOSURES',
  'RESTRUCTURED',
  'WRITE_OFFS',
]

export const EXPORT_FORMATS: readonly { value: ExportFormat; label: string }[] = [
  { value: 'CSV', label: 'CSV' },
  { value: 'XLSX', label: 'Excel' },
  { value: 'PDF', label: 'PDF' },
]

const REPORT_LABELS: Record<ReportCode, string> = {
  DISBURSEMENTS: 'Disbursements',
  REPAYMENTS: 'Repayments',
  LOAN_PORTFOLIO: 'Loan portfolio',
  PAR: 'Portfolio at risk',
  DEFAULTS: 'Defaults',
  BRANCH_PERFORMANCE: 'Branch performance',
  PRODUCT_PERFORMANCE: 'Product performance',
  COLLECTIONS: 'Collections',
  RECONCILIATION: 'Reconciliation',
  DELINQUENCY: 'Delinquency',
  OUTSTANDING: 'Outstanding loans',
  INTEREST_INCOME: 'Interest income',
  FEE_INCOME: 'Fee income',
  MATURITY: 'Maturity',
  CLOSURES: 'Closures',
  RESTRUCTURED: 'Restructured loans',
  WRITE_OFFS: 'Write-offs',
}

export function reportLabel(code: string | null | undefined): string {
  if (!code) {
    return 'Report'
  }
  return REPORT_LABELS[code as ReportCode] ?? code
}

export function isReportCode(value: string | null | undefined): value is ReportCode {
  return REPORT_CODES.some((code) => code === value)
}

export function isExportFormat(value: string | null | undefined): value is ExportFormat {
  return value === 'CSV' || value === 'XLSX' || value === 'PDF'
}
