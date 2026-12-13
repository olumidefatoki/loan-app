import { Card, CardContent, Stack, Typography } from '@mui/material'
import { EmptyState } from '../../../components/feedback/EmptyState'
import { AssessmentSection } from '../components/AssessmentSection'
import { BackendResultNotice } from '../components/BackendResultNotice'
import { MetricList } from '../components/MetricList'
import { SourceBadge } from '../components/SourceBadge'
import { latestResult, ratioText, scoreText, textOr } from '../display'
import { useAssessmentWorkspace } from '../hooks/assessment-context'

export function ScoringResultsPage() {
  const { assessment, report } = useAssessmentWorkspace()
  const components = report.components ?? []
  const latest = latestResult(report.results)
  return (
    <AssessmentSection
      title="Credit scoring results"
      description="The current score is the one stored on the assessment. Component rows are the latest evaluation returned on the report."
    >
      <BackendResultNotice />
      <Card>
        <CardContent>
          <Stack spacing={2}>
            <Stack direction="row" spacing={1} sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
              <Typography variant="h3" component="h2">
                Current score
              </Typography>
              <SourceBadge source="automated" />
            </Stack>
            <MetricList
              group="current-score"
              figures={[
                { label: 'Credit score', value: scoreText(assessment.score) },
                { label: 'Risk category', value: textOr(assessment.riskCategory, 'Not classified') },
                { label: 'Service decision', value: textOr(assessment.decision, 'Not scored') },
                { label: 'Scoring model', value: textOr(assessment.scoringModelId) },
                { label: 'Model version', value: textOr(assessment.scoringModelVersionId) },
                { label: 'Policy version', value: textOr(assessment.policyVersion) },
                { label: 'Latest evaluation score', value: scoreText(latest?.score) },
                { label: 'Latest evaluation explanation', value: textOr(latest?.explanation, 'Not returned') },
              ]}
            />
          </Stack>
        </CardContent>
      </Card>
      {components.length === 0 ? (
        <EmptyState title="No score components" description="Components appear after the credit service evaluates the assessment." />
      ) : (
        components.map((component, index) => (
          <Card key={component.code ?? `component-${index}`}>
            <CardContent>
              <MetricList
                group={`component-${index}`}
                figures={[
                  { label: 'Component', value: textOr(component.code) },
                  { label: 'Metric', value: textOr(component.metric) },
                  { label: 'Raw value', value: ratioText(component.rawValue) },
                  { label: 'Raw score', value: ratioText(component.rawScore) },
                  { label: 'Weight', value: ratioText(component.weight) },
                  { label: 'Weighted score', value: ratioText(component.weightedScore) },
                  { label: 'Explanation', value: textOr(component.explanation) },
                ]}
              />
            </CardContent>
          </Card>
        ))
      )}
    </AssessmentSection>
  )
}
