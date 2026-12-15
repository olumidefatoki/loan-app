import { asDecimal } from '../loan-servicing/decimals'
import { formatDate, moneyText, textOr, type Figure } from '../loan-servicing/display'
import { REPORTING_CURRENCY } from './access'
import type {
  ApplicationCounts,
  CollectionsDashboard,
  CreditDashboard,
  DecimalValue,
  DelinquencyReport,
  GroupRow,
  MoneyReport,
  OperationsDashboard,
  PortfolioReport,
} from './types'

export type { Figure }
export { formatDate, textOr }

export function reportMoney(value: DecimalValue | undefined, currency?: string | null): string {
  return moneyText(value, currency || REPORTING_CURRENCY)
}

/** A ratio is shown as the report returned it. A false defined flag is not replaced with zero. */
export function rateFigure(value: DecimalValue | undefined, defined?: boolean | null): string {
  if (defined === false) {
    return 'Not defined'
  }
  return asDecimal(value) ?? 'Not supplied'
}

export function countFigure(value: number | null | undefined): string {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return 'Not supplied'
  }
  return String(value)
}

export function decimalFigure(value: DecimalValue | undefined): string {
  return asDecimal(value) ?? 'Not supplied'
}

export function periodText(bounded: boolean | null | undefined, start: string | null | undefined, end: string | null | undefined): string {
  if (bounded) {
    return `${formatDate(start)} to ${formatDate(end)}`
  }
  return 'The report is not limited to a period.'
}

export function customerCensusFigures(): Figure[] {
  return [
    { label: 'Total customers', value: 'Not supplied' },
    { label: 'Individual customers', value: 'Not supplied' },
    { label: 'SME customers', value: 'Not supplied' },
  ]
}

export function segmentLoanFigure(rows: readonly GroupRow[] | null | undefined, code: string, label: string): Figure {
  const row = rows?.find((item) => item.code === code)
  return { label, value: row ? countFigure(row.loanCount) : 'Not supplied' }
}

export function applicationFigures(applications: ApplicationCounts | null | undefined): Figure[] {
  return [
    { label: 'Total loan applications', value: countFigure(applications?.total) },
    { label: 'Approved applications', value: countFigure(applications?.approved) },
    { label: 'Rejected applications', value: countFigure(applications?.rejected) },
    { label: 'Pending applications', value: countFigure(applications?.pending) },
    { label: 'Awaiting approval', value: countFigure(applications?.awaitingApproval) },
    { label: 'Disbursed applications', value: countFigure(applications?.disbursed) },
    { label: 'Withdrawn applications', value: countFigure(applications?.withdrawn) },
    { label: 'Cancelled applications', value: countFigure(applications?.cancelled) },
    { label: 'Expired applications', value: countFigure(applications?.expired) },
  ]
}

export function portfolioMoneyFigures(report: PortfolioReport): Figure[] {
  const currency = report.currency
  return [
    { label: 'Total disbursed amount', value: reportMoney(report.totalDisbursements, currency) },
    { label: 'Disbursed loans', value: countFigure(report.disbursedLoans) },
    { label: 'Average loan size', value: reportMoney(report.averageLoanSize, currency) },
    { label: 'Outstanding loan portfolio', value: reportMoney(report.outstandingPrincipal, currency) },
    { label: 'Outstanding interest', value: reportMoney(report.outstandingInterest, currency) },
    { label: 'Total repayments', value: reportMoney(report.totalRepaymentCollections, currency) },
    { label: 'Portfolio at risk', value: rateFigure(report.par30) },
    { label: 'PAR 60', value: rateFigure(report.par60) },
    { label: 'PAR 90', value: rateFigure(report.par90) },
    { label: 'PAR 30 principal', value: reportMoney(report.par30Principal, currency) },
    { label: 'Default rate', value: rateFigure(report.defaultRate) },
    { label: 'Non-performing loans', value: countFigure(report.nonPerformingLoans) },
    { label: 'Collection recovery rate', value: rateFigure(report.collectionRate, report.collectionRateDefined) },
    { label: 'Approval rate', value: rateFigure(report.approvalRate, report.approvalRateDefined) },
    { label: 'Rejection rate', value: rateFigure(report.rejectionRate, report.rejectionRateDefined) },
    { label: 'Turnaround days', value: decimalFigure(report.turnaroundDays) },
    { label: 'Turnaround sample', value: countFigure(report.turnaroundSample) },
  ]
}

export function operationsFigures(report: OperationsDashboard): Figure[] {
  const currency = report.currency
  return [
    ...applicationFigures(report.applications),
    { label: 'Disbursed loans', value: countFigure(report.disbursedLoans) },
    { label: 'Disbursement principal', value: reportMoney(report.disbursementPrincipal, currency) },
    { label: 'Outstanding principal', value: reportMoney(report.outstandingPrincipal, currency) },
    { label: 'Outstanding interest', value: reportMoney(report.outstandingInterest, currency) },
    { label: 'Overdue principal', value: reportMoney(report.overduePrincipal, currency) },
    { label: 'Posted repayment cash', value: reportMoney(report.postedRepaymentCash, currency) },
    { label: 'Contractual amount due', value: reportMoney(report.contractualDue, currency) },
    { label: 'Collection recovery rate', value: rateFigure(report.collectionRate, report.collectionRateDefined) },
  ]
}

export function creditFigures(report: CreditDashboard): Figure[] {
  return [
    { label: 'Approved decisions', value: countFigure(report.approvedDecisions) },
    { label: 'Rejected decisions', value: countFigure(report.rejectedDecisions) },
    { label: 'Approval rate', value: rateFigure(report.approvalRate, report.approvalRateDefined) },
    { label: 'Rejection rate', value: rateFigure(report.rejectionRate, report.rejectionRateDefined) },
    { label: 'Turnaround days', value: decimalFigure(report.turnaroundDays) },
    { label: 'Turnaround sample', value: countFigure(report.turnaroundSample) },
    { label: 'Average loan size', value: reportMoney(report.averageLoanSize, REPORTING_CURRENCY) },
    ...applicationFigures(report.applications),
  ]
}

export function collectionsFigures(report: CollectionsDashboard): Figure[] {
  return [
    { label: 'Outstanding principal', value: reportMoney(report.outstandingPrincipal) },
    { label: 'Overdue loans', value: countFigure(report.overdueCount) },
    { label: 'Overdue principal', value: reportMoney(report.overduePrincipal) },
    { label: 'Portfolio at risk', value: rateFigure(report.par30) },
    { label: 'PAR 60', value: rateFigure(report.par60) },
    { label: 'PAR 90', value: rateFigure(report.par90) },
    { label: 'PAR 30 principal', value: reportMoney(report.par30Principal) },
    { label: 'PAR 30 loans', value: countFigure(report.par30Count) },
    { label: 'Default rate', value: rateFigure(report.defaultRate) },
    { label: 'Non-performing loans', value: countFigure(report.nonPerformingLoans) },
    { label: 'Collection recovery rate', value: rateFigure(report.collectionRate, report.collectionRateDefined) },
    { label: 'Posted repayment cash', value: reportMoney(report.postedRepaymentCash) },
    { label: 'Contractual amount due', value: reportMoney(report.contractualDue) },
    { label: 'Open cases', value: countFigure(report.openCases) },
    { label: 'Write-off recovery', value: reportMoney(report.recoveryAmount) },
  ]
}

export function moneyReportFigures(report: MoneyReport, currency?: string | null): Figure[] {
  return [
    { label: 'General ledger', value: reportMoney(report.generalLedger, currency) },
    { label: 'Subledger', value: reportMoney(report.subledger, currency) },
    { label: 'Variance', value: reportMoney(report.variance, currency) },
    { label: 'Count', value: countFigure(report.count) },
  ]
}

export function delinquencyFigures(report: DelinquencyReport): Figure[] {
  return [
    { label: 'Current loans', value: countFigure(report.bucketCurrent) },
    { label: '1 to 30 days', value: countFigure(report.bucket1To30) },
    { label: '31 to 60 days', value: countFigure(report.bucket31To60) },
    { label: '61 to 90 days', value: countFigure(report.bucket61To90) },
    { label: 'Above 90 days', value: countFigure(report.bucketAbove90) },
    { label: 'Overdue principal', value: reportMoney(report.overduePrincipal) },
  ]
}

export function ruleLines(rules: PortfolioReport['rules']): string[] {
  if (!rules) {
    return []
  }
  return [
    rules.par,
    rules.collectionRate,
    rules.defaultRate,
    rules.approvalRate,
    rules.turnaround,
    rules.averageLoanSize,
    rules.disbursement,
    rules.collections,
    rules.security,
  ].flatMap((rule) => (rule && rule.trim() ? [rule.trim()] : []))
}
