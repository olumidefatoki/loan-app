import { Alert, Stack, Typography } from '@mui/material'
import { StatusChip } from '../../../components/feedback/StatusChip'
import { ApprovalSection } from '../components/ApprovalSection'
import { FactList } from '../components/FactList'
import { formatWhen, stageLabel, textOr, yesNo } from '../display'
import { useApprovalWorkspace } from '../hooks/approval-context'
import { useDecisionAvailability } from '../hooks/useDecisionAvailability'
import { pendingLevels, requiredLevels } from '../workflow'
import { asDecimal } from '../decimals'

export function ApprovalEscalationPage() {
  const { approval, history, historyError } = useApprovalWorkspace()
  const { level, version } = useDecisionAvailability()
  const amount = asDecimal(approval.amount)
  const required = amount && version?.levels ? requiredLevels(version.levels, amount) : null
  const next = required ? pendingLevels(required, approval.stageSequence)[0] : null
  const escalations = history.filter((entry) => entry.decision === 'ESCALATE' || entry.decision === 'EXPIRE')

  return (
    <ApprovalSection
      title="Approval escalation"
      description="The approval service escalates an open stage when its level is set to escalate on expiry and a later stage is required. Otherwise the approval expires."
    >
      {historyError ? <Alert severity="warning">{historyError}</Alert> : null}
      <FactList
        group="approval-escalation"
        figures={[
          { label: 'Current stage', value: stageLabel(approval.stage) },
          { label: 'Expires', value: formatWhen(approval.expiresAt) },
          { label: 'Escalates on expiry', value: level ? yesNo(level.escalateOnExpiry) : 'Held by the approval service' },
          { label: 'Next stage', value: next ? stageLabel(next.stage) : 'No later stage is required for this amount' },
          { label: 'Expiry hours on this level', value: textOr(level?.expiryHours, 'Held by the approval service') },
        ]}
      />
      {level?.escalateOnExpiry ? (
        <Alert severity="info">
          When this stage passes {formatWhen(approval.expiresAt)}, the approval service moves it to the next required stage and records an escalation.
        </Alert>
      ) : level ? (
        <Alert severity="info">This level does not escalate. When it expires, the approval service closes the request as expired.</Alert>
      ) : (
        <Alert severity="info">
          Escalation is applied by the approval service from the matrix level. This screen shows the expiry time and any escalation already recorded.
        </Alert>
      )}
      <Typography variant="h3" component="h2">
        Escalation history
      </Typography>
      {escalations.length === 0 ? (
        <Typography color="text.secondary">No escalation or expiry has been recorded.</Typography>
      ) : (
        <Stack spacing={1}>
          {escalations.map((entry) => (
            <Stack key={entry.id} direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
              {entry.decision ? <StatusChip status={entry.decision} /> : null}
              <Typography>
                {stageLabel(entry.stage)} · {formatWhen(entry.occurredAt)} · {textOr(entry.reason)}
              </Typography>
            </Stack>
          ))}
        </Stack>
      )}
    </ApprovalSection>
  )
}
