import { Alert, Button, Typography } from '@mui/material'
import { Link as RouterLink } from 'react-router'
import { StatusChip } from '../../../components/feedback/StatusChip'
import { restructuringPath } from '../access'
import { FactList } from '../components/FactList'
import { QueryState } from '../components/QueryState'
import { RestructuringSection } from '../components/RestructuringSection'
import { restructuringFigures } from '../display'
import { useRestructuringWorkspace } from '../hooks/restructuring-context'
import { pendingRestructuring } from '../workflow'

export function RestructuringAssessmentPage() {
  const { loanId, account, history, historyLoading, historyError, refresh } = useRestructuringWorkspace()
  const pending = pendingRestructuring(history)
  const latest = pending ?? history[history.length - 1] ?? null
  const currency = account?.currencyCode ?? null

  return (
    <RestructuringSection
      title="Restructuring assessment"
      description="The outcome is the delinquency position and terms the bank stored with the request. This screen does not recalculate days past due or change the loan."
    >
      <QueryState
        isLoading={historyLoading}
        error={historyError}
        onRetry={refresh}
        loadingLabel="Loading the assessment"
        title="The restructuring assessment could not be loaded"
      >
        {latest == null ? <Typography>No restructuring request was returned for this loan.</Typography> : null}
        {latest ? (
          <>
            {latest.status ? <StatusChip status={latest.status} /> : null}
            {latest.status === 'REQUESTED' ? (
              <Alert severity="info">
                This request has been submitted for approval. A different officer with restructuring approval decides it. The officer who submitted it cannot approve it.
              </Alert>
            ) : (
              <Alert severity="info">This request already has a decision. The final status is the one stored below.</Alert>
            )}
            <FactList group={`assessment-${latest.id ?? 'latest'}`} figures={restructuringFigures(latest, currency)} />
            <Button component={RouterLink} to={restructuringPath(loanId, '/approval')} variant="contained" sx={{ alignSelf: 'flex-start' }}>
              Open approval
            </Button>
          </>
        ) : null}
      </QueryState>
    </RestructuringSection>
  )
}
