import { Card, CardContent, Stack, Typography } from '@mui/material'
import { EmptyState } from '../../../components/feedback/EmptyState'
import { StatusChip } from '../../../components/feedback/StatusChip'
import { AssessmentSection } from '../components/AssessmentSection'
import { BackendResultNotice } from '../components/BackendResultNotice'
import { MetricList } from '../components/MetricList'
import { SourceBadge } from '../components/SourceBadge'
import { formatWhen, scoreText, textOr, yesNo } from '../display'
import { useAssessmentWorkspace } from '../hooks/assessment-context'

export function RiskClassificationPage() {
  const { assessment, report } = useAssessmentWorkspace()
  const reasons = assessment.reasons ?? []
  const results = report.results ?? []
  return (
    <AssessmentSection
      title="Risk classification"
      description="The risk category is the classification stored with the credit decision."
    >
      <BackendResultNotice />
      <Card>
        <CardContent>
          <Stack spacing={2}>
            <Stack direction="row" spacing={1} sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
              <Typography variant="h3" component="h2">
                Current classification
              </Typography>
              <SourceBadge source="automated" />
            </Stack>
            {assessment.riskCategory ? <StatusChip status={assessment.riskCategory} /> : <Typography>Not classified</Typography>}
            <MetricList
              group="risk-current"
              figures={[
                { label: 'Risk category', value: textOr(assessment.riskCategory, 'Not classified') },
                { label: 'Credit score', value: scoreText(assessment.score) },
                { label: 'Service decision', value: textOr(assessment.decision, 'Not scored') },
              ]}
            />
          </Stack>
        </CardContent>
      </Card>
      {reasons.length === 0 ? (
        <EmptyState title="No decision reasons" description="Reasons appear after the credit service evaluates the assessment." />
      ) : (
        reasons.map((reason, index) => (
          <Card key={reason.code ?? `reason-${index}`}>
            <CardContent>
              <MetricList
                group={`reason-${index}`}
                figures={[
                  { label: 'Reason', value: textOr(reason.code) },
                  { label: 'Severity', value: textOr(reason.severity) },
                  { label: 'Message', value: textOr(reason.message) },
                  { label: 'Blocks approval', value: yesNo(reason.blocksApproval) },
                ]}
              />
            </CardContent>
          </Card>
        ))
      )}
      <Typography variant="h3" component="h2">
        Classification history
      </Typography>
      {results.length === 0 ? (
        <EmptyState title="No earlier classifications" description="Each evaluation keeps its own risk category." />
      ) : (
        results.map((result, index) => (
          <MetricList
            key={result.id ?? `risk-history-${index}`}
            group={`risk-history-${index}`}
            figures={[
              { label: 'Evaluated', value: formatWhen(result.evaluatedAt) },
              { label: 'Risk category', value: textOr(result.riskCategory, 'Not classified') },
              { label: 'Score', value: scoreText(result.score) },
              { label: 'Service decision', value: textOr(result.decision, 'Not scored') },
            ]}
          />
        ))
      )}
    </AssessmentSection>
  )
}
