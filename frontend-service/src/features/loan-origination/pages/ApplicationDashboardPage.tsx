import { Button, Card, CardContent, Stack, Typography } from '@mui/material'
import { useQueries, useQuery } from '@tanstack/react-query'
import { Link as RouterLink } from 'react-router'
import { StatusChip } from '../../../components/feedback/StatusChip'
import { PageHeader } from '../../../components/navigation/PageHeader'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { useAuth } from '../../authentication/hooks/useAuth'
import { moneyLabel, textOr, whenLabel } from '../../loan-products/display'
import { QueryState } from '../components/QueryState'
import { APPLICATION_STATUSES, statusLabel } from '../labels'
import { getApplicationSummary, listApplications, listMyApplications } from '../services'
import type { ApplicationPortal } from '../types'
import { applicationIsEditable, applicationPath, canOriginateApplication } from '../workflow'

type ApplicationDashboardPageProps = {
  portal: ApplicationPortal
}

export function ApplicationDashboardPage({ portal }: ApplicationDashboardPageProps) {
  useDocumentTitle('Loan applications')
  const { user } = useAuth()
  const canStart = canOriginateApplication(portal, user?.permissions)
  const staffCounts = useQueries({
    queries: APPLICATION_STATUSES.map((status) => ({
      queryKey: ['loan-applications', 'count', status],
      queryFn: () => listApplications({ status, page: 0, size: 1 }),
      enabled: portal === 'STAFF',
    })),
  })
  const summaryQuery = useQuery({
    queryKey: ['loan-applications', 'summary'],
    queryFn: getApplicationSummary,
    enabled: portal === 'CUSTOMER',
  })
  const recentQuery = useQuery({
    queryKey: ['loan-applications', 'recent', portal],
    queryFn: () =>
      portal === 'STAFF'
        ? listApplications({ page: 0, size: 5, sort: 'updatedAt', direction: 'desc' })
        : listMyApplications({ page: 0, size: 5, sort: 'updatedAt', direction: 'desc' }),
  })
  const loading = portal === 'CUSTOMER' ? summaryQuery.isLoading || recentQuery.isLoading : staffCounts.some((query) => query.isLoading) || recentQuery.isLoading
  const error = portal === 'CUSTOMER' ? summaryQuery.error ?? recentQuery.error : staffCounts.find((query) => query.error)?.error ?? recentQuery.error
  const summary = summaryQuery.data
  const customerCards = summary
    ? [
        ['All applications', summary.total],
        ['Drafts', summary.drafts],
        ['In progress', summary.inProgress],
        ['Offers', summary.offers],
        ['Approved', summary.approved],
        ['Disbursed', summary.disbursed],
        ['Closed', summary.closed],
      ]
    : []

  return (
    <>
      <PageHeader
        title="Loan applications"
        description={
          portal === 'STAFF'
            ? 'Counts follow the status recorded for each application. Drafts can be resumed. Submitted applications stay with the bank.'
            : 'Your drafts, applications in progress, and the amount you have requested.'
        }
        actions={
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
            <Button component={RouterLink} to={applicationPath(portal, 'list')} variant="outlined">
              Application listing
            </Button>
            {canStart ? (
              <Button component={RouterLink} to={applicationPath(portal, 'new')} variant="contained">
                Start application
              </Button>
            ) : null}
          </Stack>
        }
      />
      <QueryState
        isLoading={loading}
        error={error}
        onRetry={() => {
          void recentQuery.refetch()
          void summaryQuery.refetch()
          for (const query of staffCounts) {
            void query.refetch()
          }
        }}
        loadingLabel="Loading loan applications"
      >
        <Stack spacing={3}>
          {portal === 'CUSTOMER' && summary ? (
            <Stack spacing={2}>
              <Stack direction="row" spacing={2} useFlexGap sx={{ flexWrap: 'wrap' }}>
                {customerCards.map(([label, value]) => (
                  <Card key={String(label)} sx={{ minWidth: 160, flex: '1 1 160px' }}>
                    <CardContent>
                      <Typography color="text.secondary">{label}</Typography>
                      <Typography variant="h2" component="p">
                        {value ?? 0}
                      </Typography>
                    </CardContent>
                  </Card>
                ))}
              </Stack>
              <Typography>
                Requested amount still on book: {moneyLabel(summary.requestedAmount, 'NGN')}
              </Typography>
            </Stack>
          ) : null}
          {portal === 'STAFF' ? (
            <Stack direction="row" spacing={2} useFlexGap sx={{ flexWrap: 'wrap' }}>
              {APPLICATION_STATUSES.map((status, index) => (
                <Card key={status} sx={{ minWidth: 180, flex: '1 1 180px' }}>
                  <CardContent>
                    <Stack spacing={1}>
                      <Typography color="text.secondary">{statusLabel(status)}</Typography>
                      <Typography variant="h2" component="p">
                        {staffCounts[index]?.data?.total ?? 0}
                      </Typography>
                      <Button component={RouterLink} to={`${applicationPath(portal, 'list')}?status=${status}`} size="small">
                        View
                      </Button>
                    </Stack>
                  </CardContent>
                </Card>
              ))}
            </Stack>
          ) : null}
          <Typography variant="h3" component="h2">
            Recent applications
          </Typography>
          {(recentQuery.data?.items ?? []).length === 0 ? <Typography color="text.secondary">No applications yet.</Typography> : null}
          <Stack component="ul" spacing={1.5} sx={{ m: 0, pl: 0, listStyle: 'none' }}>
            {(recentQuery.data?.items ?? []).flatMap((item) => {
              if (!item.id) {
                return []
              }
              return [
                <Stack key={item.id} component="li" direction={{ xs: 'column', sm: 'row' }} spacing={1} sx={{ alignItems: { sm: 'center' } }}>
                  <RouterLink to={applicationPath(portal, item.id)}>{textOr(item.reference, 'Open application')}</RouterLink>
                  {item.status ? <StatusChip status={item.status} /> : null}
                  <Typography color="text.secondary">{moneyLabel(item.amount, item.currencyCode || 'NGN')}</Typography>
                  <Typography color="text.secondary">{whenLabel(item.updatedAt)}</Typography>
                  {applicationIsEditable(item.status, item.correctionOpen) ? (
                    <RouterLink to={applicationPath(portal, item.id, 'edit')}>Resume</RouterLink>
                  ) : null}
                </Stack>,
              ]
            })}
          </Stack>
        </Stack>
      </QueryState>
    </>
  )
}
