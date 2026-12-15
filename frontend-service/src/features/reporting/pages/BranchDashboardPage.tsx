import { Stack, Typography } from '@mui/material'
import { useQuery } from '@tanstack/react-query'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { useAuth } from '../../authentication/hooks/useAuth'
import { canViewFinancial } from '../access'
import { groupCountPoints } from '../charts'
import { GroupTable, ReportChart, ReportFrame, ReportQuery, ReportSection } from '../components'
import { textOr } from '../figures'
import { useReportFilters } from '../hooks/useReportFilters'
import { getBranchDashboard, getBranchPerformance } from '../services/reportingApi'

export function BranchDashboardPage() {
  useDocumentTitle('Branch performance')
  return (
    <ReportFrame
      title="Branch performance"
      description="Branch rows from the branch dashboard. The financial branch performance report is included when you have report view. Both stay inside the branches the service allows."
      reportCode="BRANCH_PERFORMANCE"
    >
      <BranchBody />
    </ReportFrame>
  )
}

function BranchBody() {
  const { user } = useAuth()
  const { params } = useReportFilters()
  const financial = canViewFinancial(user?.permissions)
  const dashboard = useQuery({
    queryKey: ['report-branch-dashboard', params],
    queryFn: () => getBranchDashboard(params!),
    enabled: params != null,
  })
  const performance = useQuery({
    queryKey: ['report-branch-performance', params],
    queryFn: () => getBranchPerformance(params!),
    enabled: params != null && financial,
  })

  return (
    <Stack spacing={2}>
      <ReportQuery query={dashboard} loadingLabel="Loading the branch dashboard" title="The branch dashboard could not be loaded">
        {(report) => (
          <ReportSection title="Branch dashboard">
            <Typography color="text.secondary">
              {report.generalLedger ? 'Amounts use the general ledger.' : 'Amounts use the branch book, not a substituted general ledger total.'}
            </Typography>
            <ReportChart
              title="Branch performance"
              points={groupCountPoints(report.branches)}
              emptyDescription="The branch dashboard did not return loan counts."
            />
            <GroupTable rows={report.branches ?? []} label="Branch rows" />
          </ReportSection>
        )}
      </ReportQuery>
      {financial ? (
        <ReportQuery query={performance} loadingLabel="Loading branch performance" title="Branch performance could not be loaded">
          {(report) => (
            <ReportSection title="Branch performance report">
              {report.rule ? <Typography color="text.secondary">{textOr(report.rule)}</Typography> : null}
              <GroupTable rows={report.rows ?? []} label="Branch performance rows" />
            </ReportSection>
          )}
        </ReportQuery>
      ) : null}
    </Stack>
  )
}
