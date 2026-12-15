import { Stack, Typography } from '@mui/material'
import { useQuery } from '@tanstack/react-query'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { useAuth } from '../../authentication/hooks/useAuth'
import { canViewFinancial } from '../access'
import { DetailLines, FactList, PeriodNote, ReportFrame, ReportQuery, ReportSection, TrendNote } from '../components'
import { countFigure, moneyReportFigures, rateFigure, reportMoney } from '../figures'
import { useReportFilters } from '../hooks/useReportFilters'
import { getOperationsDashboard, getRepaymentReport } from '../services/reportingApi'

export function RepaymentDashboardPage() {
  useDocumentTitle('Repayments')
  return (
    <ReportFrame
      title="Repayments"
      description="Posted repayment cash from the operations dashboard, and the reconciled repayment report when you have report view."
      reportCode="REPAYMENTS"
    >
      <RepaymentBody />
    </ReportFrame>
  )
}

function RepaymentBody() {
  const { user } = useAuth()
  const { filters, params, setFilters } = useReportFilters()
  const financial = canViewFinancial(user?.permissions)
  const operations = useQuery({
    queryKey: ['report-operations', params],
    queryFn: () => getOperationsDashboard(params!),
    enabled: params != null,
  })
  const repayments = useQuery({
    queryKey: ['report-repayments', params],
    queryFn: () => getRepaymentReport(params!),
    enabled: params != null && financial,
  })

  return (
    <Stack spacing={2}>
      <TrendNote />
      <ReportQuery query={operations} loadingLabel="Loading repayment figures" title="Repayment figures could not be loaded">
        {(report) => (
          <ReportSection title="Posted repayments">
            <PeriodNote bounded={report.periodBounded} start={report.periodStart} end={report.periodEnd} />
            <FactList
              group="repayment-operations"
              figures={[
                { label: 'Posted repayment cash', value: reportMoney(report.postedRepaymentCash, report.currency) },
                { label: 'Contractual amount due', value: reportMoney(report.contractualDue, report.currency) },
                { label: 'Collection recovery rate', value: rateFigure(report.collectionRate, report.collectionRateDefined) },
                { label: 'Disbursed loans', value: countFigure(report.disbursedLoans) },
              ]}
            />
          </ReportSection>
        )}
      </ReportQuery>
      {financial ? (
        <ReportQuery query={repayments} loadingLabel="Loading the repayment report" title="The repayment report could not be loaded">
          {(report) => (
            <ReportSection title="Reconciled repayments">
              {report.rule ? <Typography color="text.secondary">{report.rule}</Typography> : null}
              <FactList group="repayment-report" figures={moneyReportFigures(report, operations.data?.currency)} />
              <DetailLines page={report.lines} currency={operations.data?.currency} onPage={(page) => setFilters({ ...filters, page })} />
            </ReportSection>
          )}
        </ReportQuery>
      ) : (
        <Typography color="text.secondary">The reconciled repayment report requires report view.</Typography>
      )}
    </Stack>
  )
}
