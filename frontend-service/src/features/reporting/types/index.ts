export type DecimalValue = string | number | null

export type CustomerSegment = 'INDIVIDUAL' | 'SME'
export type LoanStatus = 'PENDING_ACTIVATION' | 'ACTIVE' | 'OVERDUE' | 'CLOSED'
export type SecurityClass = 'SECURED' | 'UNSECURED'
export type RepaymentStatus =
  | 'RECEIVED'
  | 'AWAITING_CONFIRMATION'
  | 'FAILED'
  | 'POSTED'
  | 'REVERSAL_PENDING'
  | 'REVERSED'

export type ReportCode =
  | 'DISBURSEMENTS'
  | 'REPAYMENTS'
  | 'LOAN_PORTFOLIO'
  | 'PAR'
  | 'DEFAULTS'
  | 'BRANCH_PERFORMANCE'
  | 'PRODUCT_PERFORMANCE'
  | 'COLLECTIONS'
  | 'RECONCILIATION'
  | 'DELINQUENCY'
  | 'OUTSTANDING'
  | 'INTEREST_INCOME'
  | 'FEE_INCOME'
  | 'MATURITY'
  | 'CLOSURES'
  | 'RESTRUCTURED'
  | 'WRITE_OFFS'

export type ExportFormat = 'CSV' | 'XLSX' | 'PDF'
export type ExportStatus = 'PENDING' | 'RUNNING' | 'READY' | 'FAILED' | 'EXPIRED'

export type ReportFilters = {
  startDate: string
  endDate: string
  branchId: string
  productId: string
  customerSegment: CustomerSegment | ''
  loanStatus: LoanStatus | ''
  riskCategory: string
  loanOfficerId: string
  security: SecurityClass | ''
  repaymentStatus: RepaymentStatus | ''
  page: number
}

export type ReportQueryParams = {
  startDate?: string
  endDate?: string
  branchId?: string
  productId?: string
  customerSegment?: CustomerSegment
  loanStatus?: LoanStatus
  riskCategory?: string
  loanOfficerId?: string
  security?: SecurityClass
  repaymentStatus?: RepaymentStatus
  page: number
  size: number
}

export type ApplicationCounts = {
  total?: number | null
  pending?: number | null
  awaitingApproval?: number | null
  approved?: number | null
  rejected?: number | null
  disbursed?: number | null
  withdrawn?: number | null
  cancelled?: number | null
  expired?: number | null
}

export type GroupRow = {
  code?: string | null
  name?: string | null
  loanCount?: number | null
  outstandingPrincipal?: DecimalValue
  overduePrincipal?: DecimalValue
  par30?: DecimalValue
  par60?: DecimalValue
  par90?: DecimalValue
  disbursementPrincipal?: DecimalValue
  collectionCash?: DecimalValue
  income?: DecimalValue
  applications?: number | null
  pendingApplications?: number | null
}

export type OperationsDashboard = {
  currency?: string | null
  stockDate?: string | null
  stockBasis?: string | null
  periodBounded?: boolean | null
  periodStart?: string | null
  periodEnd?: string | null
  applications?: ApplicationCounts | null
  disbursedLoans?: number | null
  disbursementPrincipal?: DecimalValue
  outstandingPrincipal?: DecimalValue
  outstandingInterest?: DecimalValue
  overduePrincipal?: DecimalValue
  postedRepaymentCash?: DecimalValue
  contractualDue?: DecimalValue
  collectionRate?: DecimalValue
  collectionRateDefined?: boolean | null
}

export type CreditDashboard = {
  periodBounded?: boolean | null
  periodStart?: string | null
  periodEnd?: string | null
  applications?: ApplicationCounts | null
  approvedDecisions?: number | null
  rejectedDecisions?: number | null
  approvalRate?: DecimalValue
  approvalRateDefined?: boolean | null
  rejectionRate?: DecimalValue
  rejectionRateDefined?: boolean | null
  turnaroundDays?: DecimalValue
  turnaroundSample?: number | null
  averageLoanSize?: DecimalValue
  riskDistribution?: GroupRow[] | null
  approvalRule?: string | null
  turnaroundRule?: string | null
}

export type CollectionsDashboard = {
  stockDate?: string | null
  stockBasis?: string | null
  outstandingPrincipal?: DecimalValue
  overduePrincipal?: DecimalValue
  overdueCount?: number | null
  par30?: DecimalValue
  par60?: DecimalValue
  par90?: DecimalValue
  par30Principal?: DecimalValue
  par60Principal?: DecimalValue
  par90Principal?: DecimalValue
  par30Count?: number | null
  par60Count?: number | null
  par90Count?: number | null
  defaultRate?: DecimalValue
  nonPerformingLoans?: number | null
  nonPerformingPrincipal?: DecimalValue
  overdueStatusCount?: number | null
  postedRepaymentCash?: DecimalValue
  contractualDue?: DecimalValue
  collectionRate?: DecimalValue
  collectionRateDefined?: boolean | null
  openCases?: number | null
  recoveryAmount?: DecimalValue
  bucketCurrent?: number | null
  bucket1To30?: number | null
  bucket31To60?: number | null
  bucket61To90?: number | null
  bucketAbove90?: number | null
  parRule?: string | null
  bucketRule?: string | null
}

export type BranchDashboard = {
  generalLedger?: boolean | null
  branches?: GroupRow[] | null
}

export type ReportingRules = {
  par?: string | null
  collectionRate?: string | null
  defaultRate?: string | null
  approvalRate?: string | null
  turnaround?: string | null
  averageLoanSize?: string | null
  disbursement?: string | null
  collections?: string | null
  security?: string | null
}

export type PortfolioReport = {
  currency?: string | null
  stockDate?: string | null
  stockBasis?: string | null
  periodBounded?: boolean | null
  periodStart?: string | null
  periodEnd?: string | null
  latestSnapshot?: string | null
  totalDisbursements?: DecimalValue
  disbursedLoans?: number | null
  averageLoanSize?: DecimalValue
  outstandingPrincipal?: DecimalValue
  outstandingInterest?: DecimalValue
  totalRepaymentCollections?: DecimalValue
  collectionRate?: DecimalValue
  collectionRateDefined?: boolean | null
  par30?: DecimalValue
  par60?: DecimalValue
  par90?: DecimalValue
  par30Principal?: DecimalValue
  par60Principal?: DecimalValue
  par90Principal?: DecimalValue
  defaultRate?: DecimalValue
  nonPerformingLoans?: number | null
  nonPerformingPrincipal?: DecimalValue
  approvalRate?: DecimalValue
  approvalRateDefined?: boolean | null
  rejectionRate?: DecimalValue
  rejectionRateDefined?: boolean | null
  turnaroundDays?: DecimalValue
  turnaroundSample?: number | null
  individualAndSme?: GroupRow[] | null
  securedAndUnsecured?: GroupRow[] | null
  creditRisk?: GroupRow[] | null
  products?: GroupRow[] | null
  branches?: GroupRow[] | null
  rules?: ReportingRules | null
}

export type LoanLine = {
  journalReference?: string | null
  loanReference?: string | null
  eventDate?: string | null
  amount?: DecimalValue
  principal?: DecimalValue
  interest?: DecimalValue
  fees?: DecimalValue
  penalties?: DecimalValue
  status?: string | null
  event?: string | null
  branch?: string | null
  product?: string | null
  segment?: string | null
  security?: string | null
  risk?: string | null
  customerName?: string | null
  daysPastDue?: number | null
  bucket?: string | null
}

export type DetailPage = {
  lines?: LoanLine[] | null
  page?: number | null
  size?: number | null
  total?: number | null
}

export type MoneyReport = {
  generalLedger?: DecimalValue
  subledger?: DecimalValue
  variance?: DecimalValue
  count?: number | null
  rule?: string | null
  lines?: DetailPage | null
}

export type ParSummary = {
  stockDate?: string | null
  stockBasis?: string | null
  denominator?: DecimalValue
  loanCount?: number | null
  par30?: DecimalValue
  par60?: DecimalValue
  par90?: DecimalValue
  par30Principal?: DecimalValue
  par60Principal?: DecimalValue
  par90Principal?: DecimalValue
  rule?: string | null
}

export type DefaultReport = {
  defaultRate?: DecimalValue
  nonPerformingLoans?: number | null
  nonPerformingPrincipal?: DecimalValue
  denominator?: DecimalValue
  rule?: string | null
  lines?: DetailPage | null
}

export type GroupReport = {
  rule?: string | null
  rows?: GroupRow[] | null
}

export type IncomeReport = {
  accountCode?: string | null
  accountName?: string | null
  generalLedger?: DecimalValue
  subledger?: DecimalValue
  variance?: DecimalValue
  rule?: string | null
  products?: GroupRow[] | null
}

export type DelinquencyReport = {
  bucketCurrent?: number | null
  bucket1To30?: number | null
  bucket31To60?: number | null
  bucket61To90?: number | null
  bucketAbove90?: number | null
  overduePrincipal?: DecimalValue
  rule?: string | null
  lines?: DetailPage | null
}

export type WriteOffReport = {
  accountCode?: string | null
  generalLedgerExpense?: DecimalValue
  uncollectibleCases?: number | null
  uncollectibleExposure?: DecimalValue
  recoveryAmount?: DecimalValue
  linkedPostedRepayment?: DecimalValue
  recoveryVariance?: DecimalValue
  recoveryCount?: number | null
  unpostedRecoveries?: number | null
  rule?: string | null
  lines?: DetailPage | null
}

export type MeasureRow = {
  measure?: string | null
  subledger?: DecimalValue
  generalLedger?: DecimalValue
  variance?: DecimalValue
  note?: string | null
}

export type ReconciliationReport = {
  balancesAreCurrent?: boolean | null
  rule?: string | null
  measures?: MeasureRow[] | null
}

export type ExportResponse = {
  id?: string | null
  report?: string | null
  format?: string | null
  status?: string | null
  expiresAt?: string | null
  rowCount?: number | null
  fileName?: string | null
  downloadPath?: string | null
  token?: string | null
}

export type ExportRequest = {
  report: ReportCode
  format: ExportFormat
  startDate?: string
  endDate?: string
  branchId?: string
  productId?: string
  customerSegment?: CustomerSegment
  loanStatus?: LoanStatus
  riskCategory?: string
  loanOfficerId?: string
  security?: SecurityClass
  repaymentStatus?: RepaymentStatus
}

export type ReportProductOption = {
  id: string
  productCode?: string | null
  productName?: string | null
}
