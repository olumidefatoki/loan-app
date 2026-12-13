import { Alert, Stack, Typography } from '@mui/material'
import { AssessmentSection } from '../components/AssessmentSection'
import { BackendResultNotice } from '../components/BackendResultNotice'
import { CalculationDetail } from '../components/CalculationDetail'
import { MetricList } from '../components/MetricList'
import { SourceBadge } from '../components/SourceBadge'
import { smeFigures } from '../display'
import { useAssessmentWorkspace } from '../hooks/assessment-context'

export function DscrPage() {
  const { assessment, application, applicationError, customer } = useAssessmentWorkspace()
  return (
    <AssessmentSection
      title="DSCR analysis"
      description="The debt service coverage ratio is the result stored by the credit service."
    >
      <BackendResultNotice />
      {applicationError ? <Alert severity="warning">{applicationError}</Alert> : null}
      <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
        <SourceBadge source="automated" />
        <Typography>Credit risk classification comes from the service decision.</Typography>
      </Stack>
      <CalculationDetail title="Debt service coverage" line={assessment.calculations?.dscr} kind="ratio" />
      <MetricList group="dscr-sme" figures={smeFigures(assessment, application, customer)} />
    </AssessmentSection>
  )
}
