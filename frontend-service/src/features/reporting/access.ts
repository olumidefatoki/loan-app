import { hasPermission } from '../../utils/permissions'

/** Currency written by the reporting service on management dashboards and the reporting book. */
export const REPORTING_CURRENCY = 'NGN'

const FINANCIAL = ['REPORT_VIEW'] as const
const OPERATIONS = ['REPORT_VIEW', 'LOAN_APPLICATION_VIEW', 'LOAN_APPLICATION_CREATE', 'LOAN_DISBURSE', 'LOAN_APPROVE'] as const
const CREDIT = ['REPORT_VIEW', 'CREDIT_ASSESSMENT_VIEW', 'LOAN_APPROVE'] as const
const COLLECTIONS = [
  'REPORT_VIEW',
  'LOAN_APPLICATION_VIEW',
  'LOAN_APPLICATION_CREATE',
  'LOAN_DISBURSE',
  'LOAN_APPROVE',
  'COLLECTION_VIEW',
  'REPAYMENT_VIEW',
] as const
const EXPORT = ['REPORT_EXPORT'] as const
const PRODUCT_LIST = ['LOAN_PRODUCT_VIEW', 'LOAN_PRODUCT_MANAGE', 'LOAN_PRODUCT_APPROVE', 'LOAN_APPLICATION_VIEW'] as const

function anyOf(permissions: readonly string[] | undefined, allowed: readonly string[]): boolean {
  return allowed.some((permission) => hasPermission(permissions, permission))
}

export function canViewFinancial(permissions: readonly string[] | undefined): boolean {
  return anyOf(permissions, FINANCIAL)
}

export function canViewOperations(permissions: readonly string[] | undefined): boolean {
  return anyOf(permissions, OPERATIONS)
}

export function canViewCredit(permissions: readonly string[] | undefined): boolean {
  return anyOf(permissions, CREDIT)
}

export function canViewCollectionsReport(permissions: readonly string[] | undefined): boolean {
  return anyOf(permissions, COLLECTIONS)
}

/** Branch performance uses the same staff gate as the operations dashboard. */
export function canViewBranchReport(permissions: readonly string[] | undefined): boolean {
  return canViewOperations(permissions)
}

export function canExportReports(permissions: readonly string[] | undefined): boolean {
  return anyOf(permissions, EXPORT)
}

export function canListReportProducts(permissions: readonly string[] | undefined): boolean {
  return anyOf(permissions, PRODUCT_LIST)
}

export function canEnterReporting(permissions: readonly string[] | undefined): boolean {
  return (
    canViewFinancial(permissions) ||
    canViewOperations(permissions) ||
    canViewCredit(permissions) ||
    canViewCollectionsReport(permissions) ||
    canExportReports(permissions)
  )
}

export const REPORTING_ENTRY: readonly string[] = [
  ...new Set([...FINANCIAL, ...OPERATIONS, ...CREDIT, ...COLLECTIONS, ...EXPORT]),
]

export type ReportScreen = {
  id: string
  path: string
  title: string
  description: string
  allow: (permissions: readonly string[] | undefined) => boolean
}

export const REPORT_SCREENS: readonly ReportScreen[] = [
  {
    id: 'executive',
    path: 'executive',
    title: 'Executive dashboard',
    description: 'Management totals from the portfolio and operations reports.',
    allow: canViewFinancial,
  },
  {
    id: 'portfolio',
    path: 'portfolio',
    title: 'Loan portfolio',
    description: 'Portfolio composition, security, status, and overdue loans.',
    allow: canViewFinancial,
  },
  {
    id: 'origination',
    path: 'origination',
    title: 'Loan origination',
    description: 'Application counts and credit decisions returned for the selected filters.',
    allow: canViewOperations,
  },
  {
    id: 'disbursements',
    path: 'disbursements',
    title: 'Disbursements',
    description: 'Disbursed principal and the reconciled disbursement report.',
    allow: canViewOperations,
  },
  {
    id: 'repayments',
    path: 'repayments',
    title: 'Repayments',
    description: 'Posted repayment cash and the reconciled repayment report.',
    allow: canViewOperations,
  },
  {
    id: 'collections',
    path: 'collections',
    title: 'Collections',
    description: 'Overdue portfolio, portfolio at risk, and collection rate.',
    allow: canViewCollectionsReport,
  },
  {
    id: 'credit',
    path: 'credit',
    title: 'Credit risk',
    description: 'Approval activity, risk groups, defaults, and portfolio at risk.',
    allow: canViewCredit,
  },
  {
    id: 'branches',
    path: 'branches',
    title: 'Branch performance',
    description: 'Branch portfolio and application figures inside your branch assignment.',
    allow: canViewBranchReport,
  },
  {
    id: 'staff',
    path: 'staff',
    title: 'Staff performance',
    description: 'A loan officer filter applied by the reporting service. No officer ranking is invented here.',
    allow: canViewOperations,
  },
  {
    id: 'customers',
    path: 'customers',
    title: 'Customer analytics',
    description: 'Individual and SME portfolio rows. Customer headcount is shown only when the report includes it.',
    allow: canViewFinancial,
  },
  {
    id: 'products',
    path: 'products',
    title: 'Product performance',
    description: 'Disbursement, collection, and portfolio figures by loan product.',
    allow: canViewFinancial,
  },
  {
    id: 'financial',
    path: 'financial',
    title: 'Financial reports',
    description: 'Interest, fees, outstanding balances, maturity, closures, restructures, and write-offs.',
    allow: canViewFinancial,
  },
  {
    id: 'audit',
    path: 'audit',
    title: 'Audit reports',
    description: 'Subledger to general ledger reconciliation from the reporting service.',
    allow: canViewFinancial,
  },
  {
    id: 'exports',
    path: 'exports',
    title: 'Report export centre',
    description: 'CSV, Excel, and PDF extracts using the filters on this page.',
    allow: canExportReports,
  },
]

export function visibleReportScreens(permissions: readonly string[] | undefined): ReportScreen[] {
  return REPORT_SCREENS.filter((screen) => screen.allow(permissions))
}

export function reportScreen(path: string): ReportScreen | undefined {
  return REPORT_SCREENS.find((screen) => screen.path === path)
}
