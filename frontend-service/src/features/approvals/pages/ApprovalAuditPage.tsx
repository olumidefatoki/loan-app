import { Alert } from '@mui/material'
import { ApprovalTimeline, type ApprovalStep } from '../../../components/common/ApprovalTimeline'
import { ApprovalSection } from '../components/ApprovalSection'
import { stageLabel, textOr } from '../display'
import { useApprovalWorkspace } from '../hooks/approval-context'

export function ApprovalAuditPage() {
  const { history, historyError } = useApprovalWorkspace()
  const steps: ApprovalStep[] = history.map((entry) => ({
    id: entry.id,
    label: `${stageLabel(entry.stage)} · ${textOr(entry.decision, 'Recorded')}`,
    status: entry.decision ?? entry.stage ?? 'OPEN',
    actor: [entry.actorId, entry.role].filter((part) => part && part.trim().length > 0).join(' · '),
    at: entry.occurredAt,
    comment: [entry.reason, entry.correlationId ? `Correlation ${entry.correlationId}` : null].filter(Boolean).join(' '),
  }))

  return (
    <ApprovalSection
      title="Approval audit timeline"
      description="The append-only approval history, including the correlation id stored with each action."
    >
      {historyError ? <Alert severity="warning">{historyError}</Alert> : null}
      <ApprovalTimeline steps={steps} />
    </ApprovalSection>
  )
}
