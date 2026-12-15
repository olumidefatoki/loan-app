import { Alert, Stack, Typography } from '@mui/material'
import { useQuery } from '@tanstack/react-query'
import { StatusChip } from '../../../components/feedback/StatusChip'
import { ActivityList } from '../components/ActivityList'
import { CaseSection } from '../components/CaseSection'
import { QueryState } from '../components/QueryState'
import { formatWhen, textOr } from '../display'
import { useCaseWorkspace } from '../hooks/case-context'
import { labelOf } from '../labels'
import { listNotifications } from '../services/collectionsApi'
import { REMINDER_EVENTS } from '../types'

export function ReminderHistoryPage() {
  const { detail } = useCaseWorkspace()
  const customerId = detail.collectionCase.customerId
  const followUps = detail.activities.filter((activity) => activity.activityType === 'PAYMENT_FOLLOW_UP')
  const notifications = useQuery({
    queryKey: ['collection-reminders', customerId],
    queryFn: () => listNotifications(0, 50),
  })
  const reminders = (notifications.data?.items ?? []).filter(
    (item) => item.customerId === customerId && REMINDER_EVENTS.includes(item.eventType as (typeof REMINDER_EVENTS)[number]),
  )

  return (
    <CaseSection
      title="Reminder history"
      description="Follow-ups stored on the case are listed first. In-app reminders are the ones addressed to this customer in your notification history. Nothing here is sent again or edited."
    >
      <Typography variant="h3" component="h2">
        Case follow-ups
      </Typography>
      <ActivityList activities={followUps} empty="No payment follow-ups were returned on this case." />
      <Typography variant="h3" component="h2">
        Notifications
      </Typography>
      <QueryState
        isLoading={notifications.isLoading}
        error={notifications.error}
        onRetry={() => void notifications.refetch()}
        loadingLabel="Loading reminders"
        title="Reminder history could not be loaded"
      >
        {reminders.length === 0 ? <Typography>No reminders for this customer were returned.</Typography> : null}
        {reminders.map((reminder) => (
          <Stack key={reminder.id} spacing={0.5}>
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
              <Typography sx={{ fontWeight: 600 }}>{labelOf(reminder.eventType)}</Typography>
              {reminder.status ? <StatusChip status={reminder.status} /> : null}
            </Stack>
            <Typography>{textOr(reminder.subject)}</Typography>
            <Typography>{textOr(reminder.body)}</Typography>
            <Typography color="text.secondary">
              {labelOf(reminder.channel)} · Created {formatWhen(reminder.createdAt)} · Sent {formatWhen(reminder.sentAt)}
            </Typography>
          </Stack>
        ))}
        {notifications.data && notifications.data.total > notifications.data.items.length ? (
          <Alert severity="info">
            The latest {notifications.data.items.length} of {notifications.data.total} notifications were checked.
          </Alert>
        ) : null}
      </QueryState>
    </CaseSection>
  )
}
