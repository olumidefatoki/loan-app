import { Stack, Typography } from '@mui/material'
import { useQuery } from '@tanstack/react-query'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { useAuth } from '../../authentication/hooks/useAuth'
import { canViewFinancial } from '../access'
import { FactList, PeriodNote, ReportFrame, ReportQuery, ReportSection } from '../components'
import { operationsFigures, portfolioMoneyFigures } from '../figures'
import { useReportFilters } from '../hooks/useReportFilters'
import { getOperationsDashboard, getPortfolioReport } from '../services/reportingApi'

export function StaffDashboardPage() {
  useDocumentTitle('Staff performance')
  return (
    <ReportFrame
      title="Staff performance"
      description="Filter by loan officer to ask the service for that officer's book. There is no officer ranking on the reporting service, so this screen does not build one."
      reportCode="LOAN_PORTFOLIO"
    >
      <StaffBody />
    </ReportFrame>
  )
}

function StaffBody() {
  const { user } = useAuth()
  const { filters, params } = useReportFilters()
  const financial = canViewFinancial(user?.permissions)
  const operations = useQuery({
    queryKey: ['report-operations', params],
    queryFn: () => getOperationsDashboard(params!),
    enabled: params != null,
  })
  const portfolio = useQuery({
    queryKey: ['report-portfolio', params],
    queryFn: () => getPortfolioReport(params!),
    enabled: params != null && financial,
  })
  const officer = filters.loanOfficerId.trim()

  return (
    <Stack spacing={2}>
      <Typography color="text.secondary">
        {officer
          ? 'The loan officer identifier above is sent with these requests. Branch scope is still applied by the service.'
          : 'No loan officer filter is applied. The figures are the branch scope already applied to your account.'}
      </Typography>
      <ReportQuery query={operations} loadingLabel="Loading the officer book" title="The officer book could not be loaded">
        {(report) => (
          <ReportSection title="Operations">
            <PeriodNote bounded={report.periodBounded} start={report.periodStart} end={report.periodEnd} stockDate={report.stockDate} />
            <FactList group="staff-operations" figures={operationsFigures(report)} />
          </ReportSection>
        )}
      </ReportQuery>
      {financial ? (
        <ReportQuery query={portfolio} loadingLabel="Loading the portfolio for this officer" title="The officer portfolio could not be loaded">
          {(report) => (
            <ReportSection title="Portfolio">
              <FactList group="staff-portfolio" figures={portfolioMoneyFigures(report)} />
            </ReportSection>
          )}
        </ReportQuery>
      ) : (
        <Typography color="text.secondary">The management portfolio for this officer requires report view.</Typography>
      )}
    </Stack>
  )
}
