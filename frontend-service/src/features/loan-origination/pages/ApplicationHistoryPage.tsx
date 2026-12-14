import { Box, Stack, Typography } from '@mui/material'
import { useQuery } from '@tanstack/react-query'
import { StatusChip } from '../../../components/feedback/StatusChip'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { whenLabel } from '../../loan-products/display'
import { QueryState } from '../components/QueryState'
import { useApplicationWorkspace } from '../hooks'
import { getApplicationHistory } from '../services'
import { eventDetails } from '../workflow'

function byTime(left: string | null | undefined, right: string | null | undefined): number {
  return (left ?? '').localeCompare(right ?? '')
}

export function ApplicationHistoryPage() {
  useDocumentTitle('Application status timeline')
  const { application } = useApplicationWorkspace()
  const id = application.id
  const historyQuery = useQuery({
    queryKey: ['loan-application-history', id],
    queryFn: () => getApplicationHistory(id ?? ''),
    enabled: Boolean(id),
  })
  const statuses = [...(historyQuery.data?.statuses ?? [])].sort((left, right) => byTime(left.occurredAt, right.occurredAt))
  const events = [...(historyQuery.data?.events ?? [])].sort((left, right) => byTime(left.occurredAt, right.occurredAt))

  return (
    <QueryState
      isLoading={historyQuery.isLoading}
      error={historyQuery.error}
      onRetry={() => void historyQuery.refetch()}
      loadingLabel="Loading application history"
    >
      <Stack spacing={3}>
        <Typography color="text.secondary">Status changes recorded by the bank. This page does not move the application.</Typography>
        {statuses.length === 0 ? <Typography>No status changes have been recorded yet.</Typography> : null}
        <Stack component="ol" spacing={0} sx={{ listStyle: 'none', m: 0, p: 0 }}>
          {statuses.map((change, index) => (
            <Box
              component="li"
              key={change.id ?? `${change.occurredAt ?? 'change'}-${index}`}
              sx={{ borderLeft: '2px solid', borderColor: 'divider', pl: 2, pb: 2 }}
            >
              <Stack direction="row" spacing={1} useFlexGap sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
                {change.fromStatus ? <StatusChip status={change.fromStatus} /> : <Typography>Started</Typography>}
                <Typography color="text.secondary">to</Typography>
                {change.toStatus ? <StatusChip status={change.toStatus} /> : null}
              </Stack>
              {change.reason ? <Typography>{change.reason}</Typography> : null}
              <Typography variant="body2" color="text.secondary">
                {whenLabel(change.occurredAt)}
              </Typography>
            </Box>
          ))}
        </Stack>
        <Typography variant="h3" component="h2">
          Activity
        </Typography>
        {events.length === 0 ? <Typography color="text.secondary">No activity has been recorded yet.</Typography> : null}
        <Stack component="ul" spacing={1.5} sx={{ m: 0, pl: 2.5 }}>
          {events.map((event, index) => (
            <Stack component="li" key={event.id ?? `${event.eventType ?? 'event'}-${index}`} spacing={0.5}>
              <Typography sx={{ fontWeight: 600 }}>{event.eventType ?? 'Event'}</Typography>
              <Typography variant="body2" color="text.secondary">
                {whenLabel(event.occurredAt)}
              </Typography>
              {eventDetails(event.payload).map((line) => (
                <Typography key={line} variant="body2">
                  {line}
                </Typography>
              ))}
            </Stack>
          ))}
        </Stack>
      </Stack>
    </QueryState>
  )
}
