import { Alert, Button, Card, CardContent, List, ListItem, ListItemText, Stack, Typography } from '@mui/material'
import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import { Link as RouterLink } from 'react-router'
import { CustomerSummaryCard } from '../../../components/common/CustomerSummaryCard'
import { LoanSummaryCard } from '../../../components/common/LoanSummaryCard'
import { ConfirmDialog } from '../../../components/feedback/ConfirmDialog'
import { StatusChip } from '../../../components/feedback/StatusChip'
import { BackendResultNotice } from '../components/BackendResultNotice'
import { AssessmentSection } from '../components/AssessmentSection'
import { MetricList } from '../components/MetricList'
import { SourceBadge } from '../components/SourceBadge'
import { moneyText, scoreText, textOr, workflowSteps, yesNo } from '../display'
import { useAssessmentWorkspace } from '../hooks/assessment-context'
import { evaluateAssessment, requestBureauCheck } from '../services/creditApi'
import { formErrorMessage } from '../../../utils/forms'

export function AssessmentOverviewPage() {
  const workspace = useAssessmentWorkspace()
  const { assessment, report, application, applicationError, customer, canRun, refresh } = workspace
  const [pendingAction, setPendingAction] = useState<'evaluate' | 'bureau' | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const currency = application?.currencyCode ?? 'NGN'
  const manualReview =
    assessment.analystRecommendation === 'REFER' ||
    (report.exceptions ?? []).some((item) => item.status === 'PENDING')
  const steps = assessment.id
    ? workflowSteps({
        assessmentId: assessment.id,
        applicationLoaded: application != null,
        customerLoaded: customer != null,
        kycLoaded: workspace.kyc != null,
        facts: assessment.inputs,
        bureauCount: report.bureauChecks?.length ?? 0,
        score: assessment.score,
        calculations: assessment.calculations,
        commentCount: report.comments?.length ?? 0,
        analystRecommendation: assessment.analystRecommendation,
        manualReview,
      })
    : []

  const evaluateMutation = useMutation({
    mutationFn: () => evaluateAssessment(assessment.id ?? ''),
    onSuccess: () => {
      setPendingAction(null)
      refresh()
    },
    onError: (error) => {
      setPendingAction(null)
      setActionError(formErrorMessage(error, 'The assessment could not be evaluated'))
    },
  })
  const bureauMutation = useMutation({
    mutationFn: () => requestBureauCheck(assessment.id ?? ''),
    onSuccess: () => {
      setPendingAction(null)
      refresh()
    },
    onError: (error) => {
      setPendingAction(null)
      setActionError(formErrorMessage(error, 'The bureau check could not be requested'))
    },
  })

  return (
    <AssessmentSection
      title="Application assessment"
      description="Review the submitted application, the service result, and the analyst record. Stored scores stay with the credit service."
    >
      <BackendResultNotice />
      {actionError ? <Alert severity="error">{actionError}</Alert> : null}
      {applicationError ? <Alert severity="warning">{applicationError}</Alert> : null}
      <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
        <Card sx={{ flex: 1 }}>
          <CardContent>
            <Stack spacing={1.5}>
              <Stack direction="row" spacing={1} sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
                <Typography variant="h3" component="h2">
                  Service decision
                </Typography>
                <SourceBadge source="automated" />
              </Stack>
              {assessment.decision ? <StatusChip status={assessment.decision} /> : <Typography>Not scored</Typography>}
              <MetricList
                group="service-decision"
                figures={[
                  { label: 'Credit score', value: scoreText(assessment.score) },
                  { label: 'Risk category', value: textOr(assessment.riskCategory, 'Not classified') },
                  { label: 'Policy version', value: textOr(assessment.policyVersion) },
                  { label: 'Assessment status', value: textOr(assessment.status) },
                ]}
              />
            </Stack>
          </CardContent>
        </Card>
        <Card sx={{ flex: 1 }}>
          <CardContent>
            <Stack spacing={1.5}>
              <Stack direction="row" spacing={1} sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
                <Typography variant="h3" component="h2">
                  Analyst recommendation
                </Typography>
                <SourceBadge source="analyst" />
              </Stack>
              {assessment.analystRecommendation ? (
                <StatusChip status={assessment.analystRecommendation} />
              ) : (
                <Typography>No analyst decision recorded</Typography>
              )}
              <Typography sx={{ whiteSpace: 'pre-wrap' }}>{textOr(assessment.analystJustification, 'No justification recorded')}</Typography>
            </Stack>
          </CardContent>
        </Card>
      </Stack>
      {application ? (
        <LoanSummaryCard
          loan={{
            productName: textOr(application.productName, 'Loan application'),
            amount: textOr(application.amount, '0'),
            currency,
            status: application.status,
            reference: application.reference,
          }}
        />
      ) : null}
      {customer ? (
        <CustomerSummaryCard
          customer={{
            name: textOr(customer.displayName, 'Customer'),
            customerType: customer.customerType,
            status: customer.status,
            reference: customer.customerReference,
          }}
        />
      ) : null}
      <Card>
        <CardContent>
          <Stack spacing={1}>
            <Typography variant="h3" component="h2">
              Assessment workflow
            </Typography>
            <List>
              {steps.map((step) => (
                <ListItem key={step.label} disablePadding sx={{ py: 0.5 }}>
                  <ListItemText
                    primary={
                      <RouterLink to={step.to}>
                        {step.label}
                      </RouterLink>
                    }
                    secondary={step.complete ? 'Recorded' : 'Not recorded yet'}
                  />
                </ListItem>
              ))}
            </List>
          </Stack>
        </CardContent>
      </Card>
      <MetricList
        group="application-facts"
        figures={[
          { label: 'Segment', value: textOr(assessment.segment) },
          { label: 'Proposed instalment', value: moneyText(assessment.inputs?.proposedMonthlyInstalment) },
          { label: 'Statements available', value: yesNo(assessment.inputs?.financialStatementsAvailable) },
          { label: 'Statements audited', value: yesNo(assessment.inputs?.financialStatementsAudited) },
        ]}
      />
      {canRun && assessment.id ? (
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
          <Button variant="contained" onClick={() => setPendingAction('evaluate')}>
            Run scoring
          </Button>
          <Button variant="outlined" onClick={() => setPendingAction('bureau')}>
            Request bureau check
          </Button>
          <Button component={RouterLink} to={`/staff/credit/assessments/${assessment.id}/decision`} variant="outlined">
            Record a decision
          </Button>
        </Stack>
      ) : null}
      <ConfirmDialog
        open={pendingAction === 'evaluate'}
        title="Run scoring"
        description="The credit service will score this assessment and store the result. Earlier results stay on the history. This screen will show the score the service returns."
        confirmLabel="Run scoring"
        loading={evaluateMutation.isPending}
        onConfirm={() => evaluateMutation.mutate()}
        onClose={() => setPendingAction(null)}
      />
      <ConfirmDialog
        open={pendingAction === 'bureau'}
        title="Request a bureau check"
        description="The credit service will record the bureau enquiry. The bureau score on the next screen is the value the service stores."
        confirmLabel="Request bureau check"
        loading={bureauMutation.isPending}
        onConfirm={() => bureauMutation.mutate()}
        onClose={() => setPendingAction(null)}
      />
    </AssessmentSection>
  )
}
