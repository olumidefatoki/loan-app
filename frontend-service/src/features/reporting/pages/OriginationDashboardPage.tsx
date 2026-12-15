import { Stack, Typography } from '@mui/material'
import { useQuery } from '@tanstack/react-query'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { useAuth } from '../../authentication/hooks/useAuth'
import { canViewCredit } from '../access'
import { funnelPoints } from '../charts'
import { FactList, PeriodNote, ReportChart, ReportFrame, ReportQuery, ReportSection } from '../components'
import { creditFigures, operationsFigures } from '../figures'
import { useReportFilters } from '../hooks/useReportFilters'
import { getCreditDashboard, getOperationsDashboard } from '../services/reportingApi'

export function OriginationDashboardPage() {
  useDocumentTitle('Loan origination')
  return (
    <ReportFrame
      title="Loan origination"
      description="Application counts from the operations dashboard. Credit decisions appear when your role can open the credit dashboard."
    >
      <OriginationBody />
    </ReportFrame>
  )
}

function OriginationBody() {
  const { user } = useAuth()
  const { params } = useReportFilters()
  const operations = useQuery({
    queryKey: ['report-operations', params],
    queryFn: () => getOperationsDashboard(params!),
    enabled: params != null,
  })
  const credit = useQuery({
    queryKey: ['report-credit', params],
    queryFn: () => getCreditDashboard(params!),
    enabled: params != null && canViewCredit(user?.permissions),
  })

  return (
    <Stack spacing={2}>
      <ReportQuery query={operations} loadingLabel="Loading origination figures" title="Origination figures could not be loaded">
        {(report) => (
          <ReportSection title="Applications">
            <PeriodNote bounded={report.periodBounded} start={report.periodStart} end={report.periodEnd} />
            <FactList group="origination" figures={operationsFigures(report)} />
            <ReportChart
              title="Loan application funnel"
              points={funnelPoints(report.applications)}
              emptyDescription="The operations dashboard did not return application counts."
            />
          </ReportSection>
        )}
      </ReportQuery>
      {canViewCredit(user?.permissions) ? (
        <ReportQuery query={credit} loadingLabel="Loading credit decisions" title="Credit decisions could not be loaded">
          {(report) => (
            <ReportSection title="Credit decisions">
              <PeriodNote bounded={report.periodBounded} start={report.periodStart} end={report.periodEnd} />
              <FactList group="origination-credit" figures={creditFigures(report)} />
              {report.approvalRule ? <Typography color="text.secondary">{report.approvalRule}</Typography> : null}
              {report.turnaroundRule ? <Typography color="text.secondary">{report.turnaroundRule}</Typography> : null}
            </ReportSection>
          )}
        </ReportQuery>
      ) : (
        <Typography color="text.secondary">Credit decisions stay hidden until the role includes credit assessment view, loan approval, or report view.</Typography>
      )}
    </Stack>
  )
}
