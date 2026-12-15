import { Alert, Button, Stack, Typography } from '@mui/material'
import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { AuditTimeline } from '../../../components/common/AuditTimeline'
import { ErrorState } from '../../../components/feedback/ErrorState'
import { QueryState } from '../components/QueryState'
import { ServicingSection } from '../components/ServicingSection'
import { labelOf } from '../labels'
import { getLoanStatement, listLoanAudit } from '../services/servicingApi'
import { useLoanWorkspace } from '../hooks/loan-context'

export function AuditPage() {
  const { loanId, canAudit } = useLoanWorkspace()
  const [page, setPage] = useState(0)
  const auditQuery = useQuery({
    queryKey: ['loan-audit', loanId, page],
    queryFn: () => listLoanAudit(loanId, page, 20),
    enabled: canAudit,
  })
  const statementQuery = useQuery({
    queryKey: ['loan-statement', loanId, '', ''],
    queryFn: () => getLoanStatement(loanId),
    enabled: canAudit,
  })

  if (!canAudit) {
    return (
      <ErrorState
        title="You do not have access"
        message="The loan account audit timeline is read from the audit log, which requires audit permission."
      />
    )
  }

  const audit = auditQuery.data
  const events = (audit?.items ?? []).map((record) => ({
    id: record.id,
    title: labelOf(record.action),
    at: record.occurredAt,
    actor: [record.actor, record.actorRole].filter((part) => part && part.length > 0).join(' · '),
    detail: record.outcome ? `Outcome ${record.outcome}` : null,
  }))
  const accountEvents = (statementQuery.data?.events ?? []).map((event, index) => ({
    id: `${event.eventType ?? 'event'}-${event.occurredAt ?? index}`,
    title: labelOf(event.eventType),
    at: event.occurredAt,
    detail: event.payload,
  }))

  return (
    <ServicingSection
      title="Audit timeline"
      description="Audit rows are those stored against this loan account. Account events from the statement are listed separately, including adjustments, postings, reversals, and closure."
    >
      <QueryState
        isLoading={auditQuery.isLoading}
        error={auditQuery.error}
        onRetry={() => void auditQuery.refetch()}
        loadingLabel="Loading the audit timeline"
        title="The audit timeline could not be loaded"
      >
        {audit && audit.chainIntact === false ? <Alert severity="warning">The audit service reported that the hash chain is not intact.</Alert> : null}
        <Typography variant="h3" component="h2">
          Audit log
        </Typography>
        <AuditTimeline events={events} />
        <Stack direction="row" spacing={1} sx={{ justifyContent: 'flex-end' }}>
          <Button type="button" disabled={page === 0} onClick={() => setPage((current) => current - 1)}>
            Previous
          </Button>
          <Button type="button" disabled={!audit || (page + 1) * audit.size >= audit.total} onClick={() => setPage((current) => current + 1)}>
            Next
          </Button>
        </Stack>
      </QueryState>
      <QueryState
        isLoading={statementQuery.isLoading}
        error={statementQuery.error}
        onRetry={() => void statementQuery.refetch()}
        loadingLabel="Loading account events"
        title="Account events could not be loaded"
      >
        <Typography variant="h3" component="h2">
          Account events
        </Typography>
        <AuditTimeline events={accountEvents} />
      </QueryState>
    </ServicingSection>
  )
}
