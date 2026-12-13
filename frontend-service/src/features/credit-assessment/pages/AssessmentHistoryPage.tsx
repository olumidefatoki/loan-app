import { Card, CardContent, Stack, Typography } from '@mui/material'
import { EmptyState } from '../../../components/feedback/EmptyState'
import { StatusChip } from '../../../components/feedback/StatusChip'
import { AssessmentSection } from '../components/AssessmentSection'
import { BackendResultNotice } from '../components/BackendResultNotice'
import { CommentsList } from '../components/CommentsList'
import { MetricList } from '../components/MetricList'
import { SourceBadge } from '../components/SourceBadge'
import { formatWhen, scoreText, textOr } from '../display'
import { useAssessmentWorkspace } from '../hooks/assessment-context'

export function AssessmentHistoryPage() {
  const { report } = useAssessmentWorkspace()
  const results = report.results ?? []
  return (
    <AssessmentSection
      title="Assessment history"
      description="Each evaluation and comment stays on the report. A later score does not erase an earlier one."
    >
      <BackendResultNotice />
      <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
        <SourceBadge source="automated" />
        <Typography>Evaluation rows are service results.</Typography>
      </Stack>
      {results.length === 0 ? (
        <EmptyState title="No evaluations" description="Scoring results will accumulate here." />
      ) : (
        results.map((result, index) => (
          <Card key={result.id ?? `history-${index}`}>
            <CardContent>
              <Stack spacing={1.5}>
                <Stack direction="row" spacing={1} sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
                  <Typography variant="h3" component="h2">
                    {formatWhen(result.evaluatedAt)}
                  </Typography>
                  {result.decision ? <StatusChip status={result.decision} /> : null}
                </Stack>
                <MetricList
                  group={`history-${index}`}
                  figures={[
                    { label: 'Credit score', value: scoreText(result.score) },
                    { label: 'Risk category', value: textOr(result.riskCategory, 'Not classified') },
                    { label: 'Service decision', value: textOr(result.decision, 'Not scored') },
                    { label: 'Policy version', value: textOr(result.policyVersion) },
                    { label: 'Model version', value: textOr(result.modelVersionId) },
                    { label: 'Explanation', value: textOr(result.explanation) },
                  ]}
                />
              </Stack>
            </CardContent>
          </Card>
        ))
      )}
      <Typography variant="h3" component="h2">
        Comments
      </Typography>
      <CommentsList comments={report.comments} />
    </AssessmentSection>
  )
}
