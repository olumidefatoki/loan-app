import { Stack, Typography } from '@mui/material'
import { useQuery } from '@tanstack/react-query'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { bucketPoints, groupCountPoints } from '../charts'
import {
  DetailLines,
  FactList,
  GroupTable,
  PeriodNote,
  ReportChart,
  ReportFrame,
  ReportQuery,
  ReportSection,
  RuleNote,
} from '../components'
import { delinquencyFigures, moneyReportFigures, portfolioMoneyFigures, rateFigure, reportMoney, ruleLines } from '../figures'
import { withLoanStatus } from '../filters'
import { useReportFilters } from '../hooks/useReportFilters'
import { getDelinquencyReport, getOutstandingReport, getPortfolioReport } from '../services/reportingApi'

export function PortfolioDashboardPage() {
  useDocumentTitle('Loan portfolio')
  return (
    <ReportFrame
      title="Loan portfolio"
      description="Composition, security, status, and overdue loans from the reporting service. Active and closed counts are separate outstanding reports, not a subtraction."
      reportCode="LOAN_PORTFOLIO"
    >
      <PortfolioBody />
    </ReportFrame>
  )
}

function PortfolioBody() {
  const { filters, params, setFilters } = useReportFilters()
  const portfolio = useQuery({
    queryKey: ['report-portfolio', params],
    queryFn: () => getPortfolioReport(params!),
    enabled: params != null,
  })
  const compareStatus = params != null && filters.loanStatus === ''
  const active = useQuery({
    queryKey: ['report-outstanding', 'ACTIVE', params],
    queryFn: () => getOutstandingReport(withLoanStatus(params!, 'ACTIVE')),
    enabled: compareStatus,
  })
  const closed = useQuery({
    queryKey: ['report-outstanding', 'CLOSED', params],
    queryFn: () => getOutstandingReport(withLoanStatus(params!, 'CLOSED')),
    enabled: compareStatus,
  })
  const delinquency = useQuery({
    queryKey: ['report-delinquency', params],
    queryFn: () => getDelinquencyReport(params!),
    enabled: params != null,
  })

  return (
    <Stack spacing={2}>
      <ReportQuery query={portfolio} loadingLabel="Loading the portfolio report" title="The portfolio report could not be loaded">
        {(report) => (
          <Stack spacing={2}>
            <ReportSection title="Portfolio">
              <PeriodNote bounded={report.periodBounded} start={report.periodStart} end={report.periodEnd} stockDate={report.stockDate} stockBasis={report.stockBasis} />
              <FactList group="portfolio-summary" figures={portfolioMoneyFigures(report)} />
              <RuleNote rules={ruleLines(report.rules)} />
            </ReportSection>
            <ReportSection title="Repayment performance">
              <FactList
                group="portfolio-repayment"
                figures={[
                  { label: 'Total repayments', value: reportMoney(report.totalRepaymentCollections, report.currency) },
                  { label: 'Collection recovery rate', value: rateFigure(report.collectionRate, report.collectionRateDefined) },
                ]}
              />
            </ReportSection>
            <ReportSection title="Portfolio by product">
              <ReportChart title="Product distribution" points={groupCountPoints(report.products)} emptyDescription="The portfolio report did not return product loan counts." />
              <GroupTable rows={report.products ?? []} currency={report.currency} label="Product rows" />
            </ReportSection>
            <ReportSection title="Portfolio by branch">
              <ReportChart title="Branch performance" points={groupCountPoints(report.branches)} emptyDescription="The portfolio report did not return branch loan counts." />
              <GroupTable rows={report.branches ?? []} currency={report.currency} label="Branch rows" />
            </ReportSection>
            <ReportSection title="Portfolio by customer segment">
              <GroupTable rows={report.individualAndSme ?? []} currency={report.currency} label="Segment rows" />
            </ReportSection>
            <ReportSection title="Secured and unsecured">
              <GroupTable rows={report.securedAndUnsecured ?? []} currency={report.currency} label="Security rows" />
            </ReportSection>
          </Stack>
        )}
      </ReportQuery>
      {compareStatus ? (
        <Stack spacing={2}>
          <ReportQuery query={active} loadingLabel="Loading active loans" title="Active loans could not be loaded">
            {(report) => (
              <ReportSection title="Active loans">
                <Typography color="text.secondary">Outstanding report filtered to ACTIVE by the service.</Typography>
                <FactList group="active-loans" figures={moneyReportFigures(report)} />
              </ReportSection>
            )}
          </ReportQuery>
          <ReportQuery query={closed} loadingLabel="Loading closed loans" title="Closed loans could not be loaded">
            {(report) => (
              <ReportSection title="Closed loans">
                <Typography color="text.secondary">Outstanding report filtered to CLOSED by the service.</Typography>
                <FactList group="closed-loans" figures={moneyReportFigures(report)} />
              </ReportSection>
            )}
          </ReportQuery>
        </Stack>
      ) : (
        <Typography color="text.secondary">Clear the loan status filter to compare the active and closed outstanding reports.</Typography>
      )}
      <ReportQuery query={delinquency} loadingLabel="Loading overdue loans" title="Overdue loans could not be loaded">
        {(report) => (
          <ReportSection title="Overdue loans">
            {report.rule ? <Typography color="text.secondary">{report.rule}</Typography> : null}
            <FactList group="overdue-loans" figures={delinquencyFigures(report)} />
            <ReportChart title="Delinquency buckets" points={bucketPoints(report)} emptyDescription="The delinquency report did not return bucket counts." />
            <DetailLines page={report.lines} onPage={(page) => setFilters({ ...filters, page })} />
          </ReportSection>
        )}
      </ReportQuery>
    </Stack>
  )
}
