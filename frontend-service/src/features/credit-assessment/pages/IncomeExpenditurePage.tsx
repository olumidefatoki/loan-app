import { Alert, Card, CardContent, Stack, Typography } from '@mui/material'
import { AssessmentSection } from '../components/AssessmentSection'
import { BackendResultNotice } from '../components/BackendResultNotice'
import { MetricList } from '../components/MetricList'
import { applicationIncomeFigures, individualFigures, textOr } from '../display'
import { useAssessmentWorkspace } from '../hooks/assessment-context'

export function IncomeExpenditurePage() {
  const { assessment, application, applicationError } = useAssessmentWorkspace()
  const submitted = applicationIncomeFigures(application)
  return (
    <AssessmentSection
      title="Income and expenditure"
      description="The first group is the snapshot the credit service stored. Application figures are shown separately and are not added to it."
    >
      <BackendResultNotice />
      {assessment.segment && assessment.segment !== 'INDIVIDUAL' ? (
        <Alert severity="info">This assessment segment is {assessment.segment}. Individual fields appear when the service stored them.</Alert>
      ) : null}
      {applicationError ? <Alert severity="warning">{applicationError}</Alert> : null}
      <Card>
        <CardContent>
          <Stack spacing={2}>
            <Typography variant="h3" component="h2">
              Assessment snapshot
            </Typography>
            <MetricList group="income-snapshot" figures={individualFigures(assessment)} />
            <Typography color="text.secondary">Employment status: {textOr(assessment.inputs?.employmentStatus)}</Typography>
            <Typography color="text.secondary">Employment months: {textOr(assessment.inputs?.employmentMonths)}</Typography>
          </Stack>
        </CardContent>
      </Card>
      {submitted.length > 0 ? (
        <Card>
          <CardContent>
            <Stack spacing={2}>
              <Typography variant="h3" component="h2">
                Submitted on the application
              </Typography>
              <MetricList group="income-application" figures={submitted} />
            </Stack>
          </CardContent>
        </Card>
      ) : null}
    </AssessmentSection>
  )
}
