import { Stack, Typography } from '@mui/material'
import { useQuery } from '@tanstack/react-query'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { useAuth } from '../../authentication/hooks/useAuth'
import { canViewFinancial } from '../access'
import { DetailLines, FactList, PeriodNote, ReportFrame, ReportQuery, ReportSection, TrendNote } from '../components'
import { moneyReportFigures, reportMoney, countFigure } from '../figures'
import { useReportFilters } from '../hooks/useReportFilters'
import { getDisbursementReport, getOperationsDashboard } from '../services/reportingApi'

export function DisbursementDashboardPage() {
  useDocumentTitle('Disbursements')
  return (
    <ReportFrame
      title="Disbursements"
      description="Disbursement principal from the operations dashboard, and the reconciled disbursement report when you have report view."
      reportCode="DISBURSEMENTS"
    >
      <DisbursementBody />
    </ReportFrame>
  )
}

function DisbursementBody() {
  const { user } = useAuth()
  const { filters, params, setFilters } = useReportFilters()
  const financial = canViewFinancial(user?.permissions)
  const operations = useQuery({
    queryKey: ['report-operations', params],
    queryFn: () => getOperationsDashboard(params!),
    enabled: params != null,
  })
  const disbursements = useQuery({
    queryKey: ['report-disbursements', params],
    queryFn: () => getDisbursementReport(params!),
    enabled: params != null && financial,
  })

  return (
    <Stack spacing={2}>
      <TrendNote />
      <ReportQuery query={operations} loadingLabel="Loading disbursement figures" title="Disbursement figures could not be loaded">
        {(report) => (
          <ReportSection title="Disbursed book">
            <PeriodNote bounded={report.periodBounded} start={report.periodStart} end={report.periodEnd} stockDate={report.stockDate} />
            <FactList
              group="disbursement-operations"
              figures={[
                { label: 'Disbursed loans', value: countFigure(report.disbursedLoans) },
                { label: 'Disbursement principal', value: reportMoney(report.disbursementPrincipal, report.currency) },
              ]}
            />
          </ReportSection>
        )}
      </ReportQuery>
      {financial ? (
        <ReportQuery query={disbursements} loadingLabel="Loading the disbursement report" title="The disbursement report could not be loaded">
          {(report) => (
            <ReportSection title="Reconciled disbursements">
              {report.rule ? <Typography color="text.secondary">{report.rule}</Typography> : null}
              <FactList group="disbursement-report" figures={moneyReportFigures(report, operations.data?.currency)} />
              <DetailLines page={report.lines} currency={operations.data?.currency} onPage={(page) => setFilters({ ...filters, page })} />
            </ReportSection>
          )}
        </ReportQuery>
      ) : (
        <Typography color="text.secondary">The reconciled disbursement report requires report view.</Typography>
      )}
    </Stack>
  )
}
