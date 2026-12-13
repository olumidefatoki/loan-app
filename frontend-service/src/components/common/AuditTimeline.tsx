import { Box, Stack, Typography } from '@mui/material'
import { EmptyState } from '../feedback/EmptyState'

export type AuditEvent = {
  id: string
  title: string
  at?: string | null
  actor?: string | null
  detail?: string | null
}

type AuditTimelineProps = {
  events: AuditEvent[]
}

function formatWhen(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return value
  }
  return new Intl.DateTimeFormat('en-NG', { dateStyle: 'medium', timeStyle: 'short' }).format(date)
}

export function AuditTimeline({ events }: AuditTimelineProps) {
  if (events.length === 0) {
    return <EmptyState title="No audit events" description="Events recorded by the bank will appear here." />
  }
  return (
    <Stack component="ol" spacing={0} sx={{ listStyle: 'none', m: 0, p: 0 }}>
      {events.map((event, index) => (
        <Stack key={event.id} component="li" direction="row" spacing={2}>
          <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: 'secondary.main', mt: 0.7 }} />
            {index < events.length - 1 ? <Box sx={{ width: 2, flex: 1, bgcolor: 'divider', minHeight: 28 }} /> : null}
          </Box>
          <Box sx={{ pb: 2 }}>
            <Typography sx={{ fontWeight: 600 }}>{event.title}</Typography>
            {event.at ? (
              <Typography variant="body2" color="text.secondary">
                {formatWhen(event.at)}
              </Typography>
            ) : null}
            {event.actor ? (
              <Typography variant="body2" color="text.secondary">
                {event.actor}
              </Typography>
            ) : null}
            {event.detail ? <Typography variant="body2">{event.detail}</Typography> : null}
          </Box>
        </Stack>
      ))}
    </Stack>
  )
}
