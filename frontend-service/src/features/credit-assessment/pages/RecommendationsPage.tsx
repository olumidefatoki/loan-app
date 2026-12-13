import { Button, Card, CardContent, Stack, Typography } from '@mui/material'
import { Link as RouterLink } from 'react-router'
import { StatusChip } from '../../../components/feedback/StatusChip'
import { AssessmentSection } from '../components/AssessmentSection'
import { BackendResultNotice } from '../components/BackendResultNotice'
import { MetricList } from '../components/MetricList'
import { SourceBadge } from '../components/SourceBadge'
import { formatWhen, textOr } from '../display'
import { useAssessmentWorkspace } from '../hooks/assessment-context'

export function RecommendationsPage() {
  const { assessment, report, canRun } = useAssessmentWorkspace()
  const exceptions = report.exceptions ?? []
  return (
    <AssessmentSection
      title="Assessment recommendations"
      description="The service decision and the analyst recommendation are kept apart."
    >
      <BackendResultNotice />
      <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
        <Card sx={{ flex: 1 }}>
          <CardContent>
            <Stack spacing={1.5}>
              <Stack direction="row" spacing={1} sx={{ justifyContent: 'space-between' }}>
                <Typography variant="h3" component="h2">
                  Automated recommendation
                </Typography>
                <SourceBadge source="automated" />
              </Stack>
              {assessment.decision ? <StatusChip status={assessment.decision} /> : <Typography>Not scored</Typography>}
              {(assessment.reasons ?? []).map((reason, index) => (
                <Typography key={reason.code ?? `auto-reason-${index}`}>{textOr(reason.message)}</Typography>
              ))}
            </Stack>
          </CardContent>
        </Card>
        <Card sx={{ flex: 1 }}>
          <CardContent>
            <Stack spacing={1.5}>
              <Stack direction="row" spacing={1} sx={{ justifyContent: 'space-between' }}>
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
      {exceptions.length === 0 ? (
        <Typography color="text.secondary">No policy exceptions have been opened.</Typography>
      ) : (
        exceptions.map((item, index) => (
          <MetricList
            key={item.id ?? `exception-${index}`}
            group={`exception-${index}`}
            figures={[
              { label: 'Rule', value: textOr(item.ruleCode) },
              { label: 'Status', value: textOr(item.status) },
              { label: 'Justification', value: textOr(item.justification) },
              { label: 'Requested', value: formatWhen(item.requestedAt) },
              { label: 'Decision note', value: textOr(item.decisionNote, 'Not decided') },
            ]}
          />
        ))
      )}
      {canRun && assessment.id ? (
        <Button component={RouterLink} to={`/staff/credit/assessments/${assessment.id}/decision`} variant="contained">
          Record a decision
        </Button>
      ) : null}
    </AssessmentSection>
  )
}
