import { Alert } from '@mui/material'
import { LoadingState } from '../../../components/feedback/LoadingState'
import { ApprovalSection } from '../components/ApprovalSection'
import { DecisionForm } from '../components/DecisionForm'
import { useApprovalDecision } from '../hooks/useApprovalDecision'
import { useDecisionAvailability } from '../hooks/useDecisionAvailability'
import type { DecisionFormValues } from '../schemas'
import { isDecisionAction } from '../workflow'

export function ApprovalReferPage() {
  const gate = useDecisionAvailability()
  const decision = useApprovalDecision()
  const canRefer = gate.availability.actions.includes('delegate')

  async function onSubmit(values: DecisionFormValues) {
    if (!isDecisionAction(values.action)) {
      return
    }
    await decision.submit({
      action: 'delegate',
      reason: values.reason,
      delegateUserId: values.delegateUserId,
    })
  }

  return (
    <ApprovalSection
      title="Approval delegation"
      description="Assigns this open stage to another user who holds the stage role in the branch. The delegate's limit for this request is capped at your current limit."
    >
      {decision.error ? <Alert severity="error">{decision.error}</Alert> : null}
      {decision.success ? <Alert severity="success">{decision.success}</Alert> : null}
      {gate.waiting ? <LoadingState label="Checking your approval authority" /> : null}
      {!gate.waiting ? (
        <DecisionForm
          actions={canRefer ? ['delegate'] : []}
          blockedReason={gate.availability.blockedReason ?? 'Your role does not include referral.'}
          submitting={decision.submitting}
          error={null}
          success={null}
          onSubmit={onSubmit}
        />
      ) : null}
    </ApprovalSection>
  )
}
