import { Alert, Button, Stack } from '@mui/material'
import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { AuditTimeline } from '../../../components/common/AuditTimeline'
import { ErrorState } from '../../../components/feedback/ErrorState'
import { LoadingState } from '../../../components/feedback/LoadingState'
import { hasPermission } from '../../../utils/permissions'
import { useAuth } from '../../authentication/hooks/useAuth'
import { collateralErrorText } from '../formErrors'
import { labelOf } from '../labels'
import { listEntityAudit } from '../services/collateralApi'

type AuditHistoryProps = {
  entityType: 'collateral' | 'guarantor'
  entityId: string
}

export function AuditHistory({ entityType, entityId }: AuditHistoryProps) {
  const { user } = useAuth()
  const canAudit = hasPermission(user?.permissions, 'AUDIT_VIEW')
  const [page, setPage] = useState(0)
  const auditQuery = useQuery({
    queryKey: ['collateral-audit', entityType, entityId, page],
    queryFn: () => listEntityAudit(entityType, entityId, page, 20),
    enabled: canAudit,
  })

  if (!canAudit) {
    return (
      <ErrorState
        title="You do not have access"
        message="Collateral history is read from the audit log, which requires audit permission."
      />
    )
  }
  if (auditQuery.isLoading) {
    return <LoadingState label="Loading audit history" />
  }
  if (auditQuery.isError) {
    return (
      <ErrorState
        title="History could not be loaded"
        message={collateralErrorText(auditQuery.error, 'Try again in a moment.')}
        onRetry={() => void auditQuery.refetch()}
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

  return (
    <Stack spacing={2}>
      {audit && !audit.chainIntact ? <Alert severity="warning">The audit service reported that the hash chain is not intact.</Alert> : null}
      <AuditTimeline events={events} />
      <Stack direction="row" spacing={1} sx={{ justifyContent: 'flex-end' }}>
        <Button type="button" disabled={page === 0} onClick={() => setPage((current) => current - 1)}>
          Previous
        </Button>
        <Button type="button" disabled={!audit || (page + 1) * audit.size >= audit.total} onClick={() => setPage((current) => current + 1)}>
          Next
        </Button>
      </Stack>
    </Stack>
  )
}
