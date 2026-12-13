import { Button, Card, CardContent, Stack, Typography } from '@mui/material'
import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Link as RouterLink } from 'react-router'
import { DateRangePicker, type DateRange } from '../../../components/forms/DateRangePicker'
import { EmptyState } from '../../../components/feedback/EmptyState'
import { PageHeader } from '../../../components/navigation/PageHeader'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { useAuth } from '../../authentication/hooks/useAuth'
import { hasPermission } from '../../../utils/permissions'
import { BackendResultNotice } from '../components/BackendResultNotice'
import { MetricList } from '../components/MetricList'
import { QueryState } from '../components/QueryState'
import { moneyText, rateText, ratioText, textOr } from '../display'
import { getCreditDashboard } from '../services/creditApi'

export function CreditDashboardPage() {
  useDocumentTitle('Credit assessment')
  const { user } = useAuth()
  const canManage = hasPermission(user?.permissions, 'CREDIT_POLICY_MANAGE')
  const [range, setRange] = useState<DateRange>({ from: null, to: null })
  const dashboardQuery = useQuery({
    queryKey: ['credit-dashboard', range.from, range.to],
    queryFn: () =>
      getCreditDashboard({
        startDate: range.from ?? undefined,
        endDate: range.to ?? undefined,
      }),
  })
  const dashboard = dashboardQuery.data
  const distribution = dashboard?.riskDistribution ?? []

  return (
    <>
      <PageHeader
        title="Credit assessment"
        description="Approval activity and risk distribution returned by the credit dashboard."
        actions={
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
            <Button component={RouterLink} to="/staff/credit/queue" variant="contained">
              Pending assessments
            </Button>
            {canManage ? (
              <Button component={RouterLink} to="/staff/credit/configuration" variant="outlined">
                Scoring configuration
              </Button>
            ) : null}
          </Stack>
        }
      />
      <Stack spacing={2}>
        <BackendResultNotice />
        <DateRangePicker value={range} onChange={setRange} fromLabel="Period start" toLabel="Period end" />
        <QueryState
          isLoading={dashboardQuery.isLoading}
          error={dashboardQuery.error}
          onRetry={() => {
            void dashboardQuery.refetch()
          }}
          loadingLabel="Loading the credit dashboard"
        >
          {dashboard ? (
            <Stack spacing={2}>
              <Card>
                <CardContent>
                  <Stack spacing={2}>
                    <Typography variant="h3" component="h2">
                      Decision activity
                    </Typography>
                    <Typography color="text.secondary">
                      {dashboard.periodBounded
                        ? `${textOr(dashboard.periodStart)} to ${textOr(dashboard.periodEnd)}`
                        : 'The dashboard is not limited to a period.'}
                    </Typography>
                    <MetricList
                      group="credit-dashboard"
                      figures={[
                        { label: 'Approved decisions', value: textOr(dashboard.approvedDecisions, 'Not supplied') },
                        { label: 'Rejected decisions', value: textOr(dashboard.rejectedDecisions, 'Not supplied') },
                        { label: 'Approval rate', value: rateText(dashboard.approvalRate, dashboard.approvalRateDefined) },
                        { label: 'Rejection rate', value: rateText(dashboard.rejectionRate, dashboard.rejectionRateDefined) },
                        { label: 'Turnaround days', value: ratioText(dashboard.turnaroundDays) },
                        { label: 'Turnaround sample', value: textOr(dashboard.turnaroundSample, 'Not supplied') },
                        { label: 'Average loan size', value: moneyText(dashboard.averageLoanSize) },
                        { label: 'Pending applications', value: textOr(dashboard.applications?.pending, 'Not supplied') },
                      ]}
                    />
                    {dashboard.approvalRule ? (
                      <Typography color="text.secondary">Approval rule: {dashboard.approvalRule}</Typography>
                    ) : null}
                    {dashboard.turnaroundRule ? (
                      <Typography color="text.secondary">Turnaround rule: {dashboard.turnaroundRule}</Typography>
                    ) : null}
                  </Stack>
                </CardContent>
              </Card>
              <Card>
                <CardContent>
                  <Stack spacing={2}>
                    <Typography variant="h3" component="h2">
                      Risk distribution
                    </Typography>
                    {distribution.length === 0 ? (
                      <EmptyState title="No risk distribution" description="The dashboard did not return risk groups for this period." />
                    ) : (
                      <Stack spacing={1.5}>
                        {distribution.map((row, index) => (
                          <MetricList
                            key={row.code ?? row.name ?? `risk-${index}`}
                            group={row.code ?? `risk-${index}`}
                            figures={[
                              { label: 'Risk group', value: textOr(row.name ?? row.code) },
                              { label: 'Applications', value: textOr(row.applications, 'Not supplied') },
                              { label: 'Loans', value: textOr(row.loanCount, 'Not supplied') },
                              { label: 'Outstanding principal', value: moneyText(row.outstandingPrincipal) },
                            ]}
                          />
                        ))}
                      </Stack>
                    )}
                  </Stack>
                </CardContent>
              </Card>
            </Stack>
          ) : null}
        </QueryState>
      </Stack>
    </>
  )
}
