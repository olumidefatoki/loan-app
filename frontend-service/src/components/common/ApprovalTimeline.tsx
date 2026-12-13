import { Box, Stack, Typography } from '@mui/material'
import { EmptyState } from '../feedback/EmptyState'
import { StatusChip } from '../feedback/StatusChip'

export type ApprovalStep = {
  id: string
  label: string
  status: string
  actor?: string | null
  at?: string | null
  comment?: string | null
}

type ApprovalTimelineProps = {
  steps: ApprovalStep[]
}

function formatWhen(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return value
  }
  return new Intl.DateTimeFormat('en-NG', { dateStyle: 'medium', timeStyle: 'short' }).format(date)
}

export function ApprovalTimeline({ steps }: ApprovalTimelineProps) {
  if (steps.length === 0) {
    return <EmptyState title="No approval steps" description="The approval history from the bank will appear here." />
  }
  return (
    <Stack component="ol" spacing={2} sx={{ listStyle: 'none', m: 0, p: 0 }}>
      {steps.map((step) => (
        <Stack key={step.id} component="li" spacing={0.5} sx={{ borderLeft: 3, borderColor: 'divider', pl: 2 }}>
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
            <Typography sx={{ fontWeight: 600 }}>{step.label}</Typography>
            <StatusChip status={step.status} />
          </Stack>
          {step.actor ? (
            <Typography variant="body2" color="text.secondary">
              {step.actor}
            </Typography>
          ) : null}
          {step.at ? (
            <Typography variant="body2" color="text.secondary">
              {formatWhen(step.at)}
            </Typography>
          ) : null}
          {step.comment ? <Box component="p" sx={{ m: 0 }}>{step.comment}</Box> : null}
        </Stack>
      ))}
    </Stack>
  )
}
