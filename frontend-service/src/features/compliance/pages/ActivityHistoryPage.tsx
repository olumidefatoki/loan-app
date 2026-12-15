import { Stack, Typography } from '@mui/material'
import { CaseSection } from '../components/CaseSection'
import { formatWhen, safeText, textOr } from '../display'
import { useComplianceCase } from '../hooks/case-context'
import { labelOf } from '../labels'

export function ActivityHistoryPage() {
  const { detail } = useComplianceCase()
  const activities = detail.activities

  return (
    <CaseSection
      title="Compliance activity history"
      description="Assignment, notes, escalation, and the decision are kept in the order the compliance service returned. This history is not edited or deleted here."
    >
      {activities.length === 0 ? <Typography>No activity has been recorded for this case.</Typography> : null}
      <Stack component="ol" spacing={2} sx={{ m: 0, pl: 2.5 }}>
        {activities.map((item) => (
          <Stack key={item.id} component="li" spacing={0.5}>
            <Typography sx={{ fontWeight: 600 }}>{labelOf(item.activityType)}</Typography>
            <Typography>{safeText(item.note)}</Typography>
            <Typography color="text.secondary">
              {textOr(item.actorName, 'Officer')} · {formatWhen(item.createdAt)}
            </Typography>
          </Stack>
        ))}
      </Stack>
    </CaseSection>
  )
}
