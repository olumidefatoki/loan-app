import { Alert, Button, Card, CardContent, Stack, Typography } from '@mui/material'
import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import { ConfirmDialog } from '../../../components/feedback/ConfirmDialog'
import { EmptyState } from '../../../components/feedback/EmptyState'
import { StatusChip } from '../../../components/feedback/StatusChip'
import { formErrorMessage } from '../../../utils/forms'
import { AssessmentSection } from '../components/AssessmentSection'
import { BackendResultNotice } from '../components/BackendResultNotice'
import { MetricList } from '../components/MetricList'
import { SourceBadge } from '../components/SourceBadge'
import { formatWhen, moneyText, scoreText, textOr, yesNo } from '../display'
import { useAssessmentWorkspace } from '../hooks/assessment-context'
import { requestBureauCheck } from '../services/creditApi'

export function BureauResultsPage() {
  const { assessment, report, canRun, refresh } = useAssessmentWorkspace()
  const [open, setOpen] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)
  const checks = report.bureauChecks ?? []
  const mutation = useMutation({
    mutationFn: () => requestBureauCheck(assessment.id ?? ''),
    onSuccess: () => {
      setOpen(false)
      refresh()
    },
    onError: (error) => {
      setOpen(false)
      setActionError(formErrorMessage(error, 'The bureau check could not be requested'))
    },
  })

  return (
    <AssessmentSection title="Credit bureau results" description="Bureau score and exposure are the values recorded by the credit service.">
      <BackendResultNotice />
      <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
        <SourceBadge source="automated" />
        <Typography>Credit score on the assessment: {scoreText(assessment.score)}</Typography>
      </Stack>
      {actionError ? <Alert severity="error">{actionError}</Alert> : null}
      {canRun ? (
        <Button variant="contained" onClick={() => setOpen(true)}>
          Request bureau check
        </Button>
      ) : null}
      {checks.length === 0 ? (
        <EmptyState title="No bureau checks" description="A bureau enquiry will appear here after the credit service records one." />
      ) : (
        checks.map((check, index) => (
          <Card key={check.id ?? `bureau-${index}`}>
            <CardContent>
              <Stack spacing={1.5}>
                <Stack direction="row" spacing={1} sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
                  <Typography variant="h3" component="h2">
                    {textOr(check.providerCode, 'Bureau provider')}
                  </Typography>
                  {check.status ? <StatusChip status={check.status} /> : null}
                </Stack>
                <MetricList
                  group={`bureau-${index}`}
                  figures={[
                    { label: 'Bureau score', value: textOr(check.bureauScore, 'Not supplied') },
                    { label: 'Identification matched', value: yesNo(check.identificationMatched) },
                    { label: 'Existing exposure', value: moneyText(check.existingExposure) },
                    { label: 'Failure reason', value: textOr(check.failureReason, 'None returned') },
                    { label: 'Requested', value: formatWhen(check.requestedAt) },
                    { label: 'Completed', value: formatWhen(check.completedAt) },
                  ]}
                />
              </Stack>
            </CardContent>
          </Card>
        ))
      )}
      <ConfirmDialog
        open={open}
        title="Request a bureau check"
        description="The credit service records the enquiry and the mapped bureau report."
        confirmLabel="Request bureau check"
        loading={mutation.isPending}
        onConfirm={() => mutation.mutate()}
        onClose={() => setOpen(false)}
      />
    </AssessmentSection>
  )
}
