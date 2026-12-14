import { Alert, Button } from '@mui/material'
import { Link as RouterLink } from 'react-router'
import { LoadingState } from '../../../components/feedback/LoadingState'
import { ApprovalSection } from '../components/ApprovalSection'
import { DecisionForm } from '../components/DecisionForm'
import { FactList } from '../components/FactList'
import { textOr } from '../display'
import { useApprovalWorkspace } from '../hooks/approval-context'
import { useApprovalDecision } from '../hooks/useApprovalDecision'
import { useDecisionAvailability } from '../hooks/useDecisionAvailability'
import type { DecisionFormValues } from '../schemas'
import { isDecisionAction } from '../workflow'

const MAKER_NOTICE =
  'The approval service also refuses a decision from the officer who originated the application and from the analyst who recommended the credit result.'

export function ApprovalDecisionPage() {
  const { approval } = useApprovalWorkspace()
  const gate = useDecisionAvailability()
  const decision = useApprovalDecision()

  async function onSubmit(values: DecisionFormValues) {
    if (!isDecisionAction(values.action)) {
      return
    }
    await decision.submit({
      action: values.action,
      reason: values.reason,
      delegateUserId: values.delegateUserId,
    })
  }

  return (
    <ApprovalSection
      title="Approval decision"
      description="Approve, reject, return the application, request more information, or refer it. Escalation is applied by the service when the stage expires."
    >
      <FactList group="decision-record" figures={[{ label: 'Service version', value: textOr(approval.version) }]} />
      {decision.error ? <Alert severity="error">{decision.error}</Alert> : null}
      {decision.success ? <Alert severity="success">{decision.success}</Alert> : null}
      {gate.waiting ? <LoadingState label="Checking your approval authority" /> : null}
      {!gate.waiting ? (
        <DecisionForm
          actions={gate.availability.actions}
          blockedReason={gate.availability.blockedReason}
          notice={MAKER_NOTICE}
          submitting={decision.submitting}
          error={null}
          success={null}
          onSubmit={onSubmit}
        />
      ) : null}
      <Alert severity="info">
        Escalation is not submitted from this screen. The approval service escalates a stage when that level is configured to escalate on expiry.
      </Alert>
      <Button component={RouterLink} to={`/staff/approvals/${approval.id}/escalation`} variant="outlined">
        View escalation
      </Button>
    </ApprovalSection>
  )
}
