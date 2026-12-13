import { Alert, Card, CardContent, Stack, Typography } from '@mui/material'
import { AssessmentSection } from '../components/AssessmentSection'
import { BackendResultNotice } from '../components/BackendResultNotice'
import { CalculationDetail } from '../components/CalculationDetail'
import { MetricList } from '../components/MetricList'
import { SourceBadge } from '../components/SourceBadge'
import { individualFigures, moneyText, textOr } from '../display'
import { useAssessmentWorkspace } from '../hooks/assessment-context'

export function DebtToIncomePage() {
  const { assessment, application, applicationError } = useAssessmentWorkspace()
  const obligations = application?.obligations ?? []
  return (
    <AssessmentSection
      title="Debt-to-income analysis"
      description="The ratio, disposable income, and affordability text are the credit service results."
    >
      <BackendResultNotice />
      {applicationError ? <Alert severity="warning">{applicationError}</Alert> : null}
      <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
        <SourceBadge source="automated" />
        <Typography>Service decision {textOr(assessment.decision, 'not scored')}</Typography>
      </Stack>
      <MetricList group="dti-summary" figures={individualFigures(assessment)} />
      <CalculationDetail title="Debt-to-income calculation" line={assessment.calculations?.dti} kind="ratio" />
      <CalculationDetail title="Disposable income calculation" line={assessment.calculations?.disposableIncome} kind="money" />
      <Card>
        <CardContent>
          <Stack spacing={2}>
            <Typography variant="h3" component="h2">
              Obligations on the application
            </Typography>
            <Typography color="text.secondary">
              These rows are the submitted obligations. They are not added to the existing debt already stored on the assessment.
            </Typography>
            {obligations.length === 0 ? (
              <Typography>No obligations were returned on the application.</Typography>
            ) : (
              obligations.map((item, index) => (
                <MetricList
                  key={`${item.lender ?? 'lender'}-${index}`}
                  group={`obligation-${index}`}
                  figures={[
                    { label: 'Lender', value: textOr(item.lender) },
                    { label: 'Outstanding balance', value: moneyText(item.outstandingBalance, application?.currencyCode ?? 'NGN') },
                    { label: 'Monthly repayment', value: moneyText(item.monthlyRepayment, application?.currencyCode ?? 'NGN') },
                  ]}
                />
              ))
            )}
          </Stack>
        </CardContent>
      </Card>
    </AssessmentSection>
  )
}
