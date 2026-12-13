import { Alert, Button, Stack } from '@mui/material'
import { useState } from 'react'
import { AuditTimeline } from '../../../components/common/AuditTimeline'
import { ErrorState } from '../../../components/feedback/ErrorState'
import { LoadingState } from '../../../components/feedback/LoadingState'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { formErrorMessage } from '../../../utils/forms'
import { useCustomerBundle } from '../hooks/useCustomerBundle'
import { labelOf } from '../labels'

export function CustomerActivityPage() {
  useDocumentTitle('Customer activity')
  const [page, setPage] = useState(0)
  const bundle = useCustomerBundle({ audit: true, auditPage: page })

  if (!bundle.canAudit) {
    return (
      <ErrorState
        title="You do not have access"
        message="Customer activity is read from the audit log, which requires audit permission."
      />
    )
  }
  if (bundle.auditQuery.isLoading) {
    return <LoadingState label="Loading customer activity" />
  }
  if (bundle.auditQuery.isError) {
    return (
      <ErrorState
        title="Activity could not be loaded"
        message={formErrorMessage(bundle.auditQuery.error, 'Try again in a moment.')}
        onRetry={() => void bundle.auditQuery.refetch()}
      />
    )
  }

  const audit = bundle.auditQuery.data
  const events = (audit?.items ?? []).map((record) => ({
    id: record.id,
    title: labelOf(record.action),
    at: record.occurredAt,
    actor: [record.actor, record.actorRole].filter((part) => part && part.length > 0).join(' · '),
    detail: record.outcome ? `Outcome ${record.outcome}` : null,
  }))

  return (
    <Stack spacing={2}>
      {audit && !audit.chainIntact ? (
        <Alert severity="warning">The audit service reported that the hash chain is not intact.</Alert>
      ) : null}
      <AuditTimeline events={events} />
      <Stack direction="row" spacing={1} sx={{ justifyContent: 'flex-end' }}>
        <Button type="button" disabled={page === 0} onClick={() => setPage((current) => current - 1)}>
          Previous
        </Button>
        <Button
          type="button"
          disabled={!audit || (page + 1) * audit.size >= audit.total}
          onClick={() => setPage((current) => current + 1)}
        >
          Next
        </Button>
      </Stack>
    </Stack>
  )
}
