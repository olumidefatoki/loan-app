import { Alert, Button, Stack, Typography } from '@mui/material'
import { Link as RouterLink } from 'react-router'
import { StatusChip } from '../../../components/feedback/StatusChip'
import { hasPermission } from '../../../utils/permissions'
import { useAuth } from '../../authentication/hooks/useAuth'
import { moneyText as creditMoney, scoreText, textOr as creditText } from '../../credit-assessment/display'
import { ApprovalSection } from '../components/ApprovalSection'
import { FactList } from '../components/FactList'
import { asDecimal } from '../decimals'
import { textOr, yesNo } from '../display'
import { useApprovalWorkspace } from '../hooks/approval-context'

export function CreditSummaryPage() {
  const { approval, assessment, assessmentError, assessmentLoading, canReadCredit } = useApprovalWorkspace()
  const { user } = useAuth()
  const calculations = assessment?.calculations
  const canOpen = hasPermission(user?.permissions, 'CREDIT_ASSESSMENT_VIEW') || hasPermission(user?.permissions, 'CREDIT_ASSESSMENT_RUN')

  return (
    <ApprovalSection
      title="Credit assessment"
      description="The credit result this approval was opened against. Scores and ratios are shown as the credit service returned them."
    >
      {!canReadCredit ? (
        <Alert severity="info">
          Reading the credit assessment requires credit assessment permission. This approval records assessment {textOr(approval.creditAssessmentId)}.
        </Alert>
      ) : null}
      {assessmentLoading ? <Alert severity="info">Loading the credit assessment.</Alert> : null}
      {assessmentError ? <Alert severity="warning">{assessmentError}</Alert> : null}
      {canReadCredit && !approval.creditAssessmentId ? (
        <Alert severity="info">This approval does not name a credit assessment.</Alert>
      ) : null}
      {assessment ? (
        <Stack spacing={2}>
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
            {assessment.decision ? <StatusChip status={assessment.decision} /> : null}
            {assessment.riskCategory ? <StatusChip status={assessment.riskCategory} /> : null}
          </Stack>
          <FactList
            group="approval-credit"
            figures={[
              { label: 'Assessment reference', value: textOr(assessment.reference) },
              { label: 'Credit decision', value: textOr(assessment.decision) },
              { label: 'Score', value: scoreText(assessment.score) },
              { label: 'Risk classification', value: textOr(assessment.riskCategory, 'Not classified') },
              { label: 'Policy version', value: textOr(assessment.policyVersion) },
              { label: 'Analyst recommendation', value: textOr(assessment.analystRecommendation, 'None recorded') },
              { label: 'Analyst justification', value: textOr(assessment.analystJustification, 'None recorded') },
            ]}
          />
          <Typography variant="h3" component="h2">
            Affordability
          </Typography>
          <FactList
            group="approval-affordability"
            figures={[
              { label: 'Disposable income', value: lineText(calculations?.disposableIncome, 'money') },
              { label: 'Debt-to-income', value: lineText(calculations?.dti, 'ratio') },
              { label: 'DSCR', value: lineText(calculations?.dscr, 'ratio') },
              { label: 'Collateral coverage', value: lineText(calculations?.collateralCoverage, 'ratio') },
              { label: 'Disposable income formula', value: creditText(calculations?.disposableIncome?.formula, 'Not returned') },
              { label: 'Debt-to-income formula', value: creditText(calculations?.dti?.formula, 'Not returned') },
            ]}
          />
          <Typography variant="h3" component="h2">
            Risk reasons
          </Typography>
          {(assessment.reasons ?? []).length === 0 ? (
            <Typography color="text.secondary">The credit service did not return risk reasons.</Typography>
          ) : (
            (assessment.reasons ?? []).map((reason) => (
              <FactList
                key={`${reason.code}-${reason.message}`}
                group={`reason-${reason.code ?? 'item'}`}
                figures={[
                  { label: 'Code', value: textOr(reason.code) },
                  { label: 'Severity', value: textOr(reason.severity) },
                  { label: 'Message', value: textOr(reason.message) },
                  { label: 'Blocks approval', value: yesNo(reason.blocksApproval) },
                ]}
              />
            ))
          )}
          {canOpen && assessment.id ? (
            <Button component={RouterLink} to={`/staff/credit/assessments/${assessment.id}`} variant="outlined">
              Open credit assessment
            </Button>
          ) : null}
        </Stack>
      ) : null}
    </ApprovalSection>
  )
}

function lineText(
  line: { output: string | number | null; unavailableReason: string | null } | null | undefined,
  kind: 'money' | 'ratio',
): string {
  if (!line) {
    return 'Not returned'
  }
  if (line.unavailableReason) {
    return `Not calculated (${line.unavailableReason})`
  }
  if (line.output == null) {
    return 'Not calculated'
  }
  return kind === 'money' ? creditMoney(line.output) : (asDecimal(line.output) ?? 'Not calculated')
}
