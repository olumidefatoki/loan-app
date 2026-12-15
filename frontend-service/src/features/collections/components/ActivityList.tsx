import { Stack, Typography } from '@mui/material'
import { StatusChip } from '../../../components/feedback/StatusChip'
import { formatWhen, textOr } from '../display'
import { labelOf } from '../labels'
import type { CollectionActivity } from '../types'

type ActivityListProps = {
  activities: CollectionActivity[]
  empty: string
}

export function ActivityList({ activities, empty }: ActivityListProps) {
  if (activities.length === 0) {
    return <Typography>{empty}</Typography>
  }
  return (
    <Stack spacing={1.5}>
      {activities.map((activity, index) => (
        <Stack key={activity.id ?? `activity-${index}`} spacing={0.5}>
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
            <Typography sx={{ fontWeight: 600 }}>{labelOf(activity.activityType)}</Typography>
            {activity.channel ? <StatusChip status={activity.channel} /> : null}
          </Stack>
          <Typography>{textOr(activity.summary)}</Typography>
          <Typography color="text.secondary">
            {formatWhen(activity.contactedAt)} · Officer {textOr(activity.actorId)}
          </Typography>
        </Stack>
      ))}
    </Stack>
  )
}
