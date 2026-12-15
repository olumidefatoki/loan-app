import { Alert } from '@mui/material'
import { useQuery } from '@tanstack/react-query'
import { useParams } from 'react-router'
import { ErrorState } from '../../../components/feedback/ErrorState'
import { PageHeader } from '../../../components/navigation/PageHeader'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { isUuid } from '../../../utils/ids'
import { formatWhen, textOr } from '../../loan-servicing/display'
import { auditHome } from '../access'
import { FactList } from '../components/FactList'
import { QueryState } from '../components/QueryState'
import { labelOf } from '../labels'
import { getAuditEvent } from '../services/auditApi'

export function AuditEventPage() {
  const { eventId } = useParams()
  const id = eventId && isUuid(eventId) ? eventId : null
  useDocumentTitle('Audit event')
  const event = useQuery({
    queryKey: ['audit-event', id],
    queryFn: () => getAuditEvent(id ?? ''),
    enabled: id != null,
  })

  if (!id) {
    return <ErrorState title="Audit event not found" message="The audit event id is not valid." />
  }

  const record = event.data

  return (
    <>
      <PageHeader
        title="Audit event"
        description="This record cannot be edited or deleted. The audit service keeps the hash chain."
        breadcrumbs={[{ label: 'Audit', to: auditHome() }, { label: 'Events', to: `${auditHome()}/events` }, { label: 'Event' }]}
      />
      <QueryState
        isLoading={event.isLoading}
        error={event.error}
        onRetry={() => void event.refetch()}
        loadingLabel="Loading the audit event"
        title="The audit event could not be loaded"
      >
        <Alert severity="info">Audit records are read-only.</Alert>
        {record ? (
          <FactList
            group="audit-event"
            figures={[
              { label: 'Action', value: labelOf(record.action) },
              { label: 'Module', value: labelOf(record.module) },
              { label: 'Outcome', value: labelOf(record.outcome) },
              { label: 'Actor', value: textOr(record.actor) },
              { label: 'Actor role', value: textOr(record.actorRole) },
              { label: 'Actor id', value: textOr(record.actorUserId) },
              { label: 'Record type', value: textOr(record.entityType) },
              { label: 'Record id', value: textOr(record.entityId) },
              { label: 'When', value: formatWhen(record.occurredAt) },
              { label: 'Correlation id', value: textOr(record.correlationId) },
              { label: 'Chain sequence', value: record.chainSeq == null ? 'Not supplied' : String(record.chainSeq) },
              { label: 'Previous hash', value: textOr(record.previousHash) },
              { label: 'Record hash', value: textOr(record.recordHash) },
              { label: 'IP address', value: textOr(record.ipAddress) },
              { label: 'User agent', value: textOr(record.userAgent) },
            ]}
          />
        ) : null}
      </QueryState>
    </>
  )
}
