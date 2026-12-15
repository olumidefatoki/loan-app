import { Alert, Stack, Typography } from '@mui/material'
import { useQuery } from '@tanstack/react-query'
import { CaseSection } from '../components/CaseSection'
import { FactList } from '../components/FactList'
import { QueryState } from '../components/QueryState'
import { formatWhen, promiseFigures, textOr } from '../display'
import { useCaseWorkspace } from '../hooks/case-context'
import { labelOf } from '../labels'
import { listCaseAudit } from '../services/collectionsApi'
import { promiseAuditAction } from '../workflow'

export function PromiseTrackingPage() {
  const { detail, caseId, canAudit, loan } = useCaseWorkspace()
  const currency = loan?.currencyCode ?? null
  const audit = useQuery({
    queryKey: ['collection-audit', caseId],
    queryFn: () => listCaseAudit(caseId, 0, 50),
    enabled: canAudit,
  })
  const promiseAudit = (audit.data?.items ?? []).filter((item) => promiseAuditAction(item.action))

  return (
    <CaseSection
      title="Promise tracking"
      description="Each promise is shown as the bank stored it, including when it was recorded and how it was resolved. This screen does not mark a promise kept or broken, and it does not edit the record."
    >
      <Alert severity="info">Fulfilment is updated by the bank from posted repayments. A promise cannot be changed after it is recorded.</Alert>
      {detail.promises.length === 0 ? <Typography>No promises to pay were returned.</Typography> : null}
      {detail.promises.map((promise, index) => (
        <FactList key={promise.id ?? `promise-${index}`} group={`promise-${promise.id ?? index}`} figures={promiseFigures(promise, currency)} />
      ))}
      {canAudit ? (
        <QueryState
          isLoading={audit.isLoading}
          error={audit.error}
          onRetry={() => void audit.refetch()}
          loadingLabel="Loading the promise audit"
          title="The promise audit could not be loaded"
        >
          <Typography variant="h3" component="h2">
            Audit
          </Typography>
          {promiseAudit.length === 0 ? <Typography>No promise audit records were returned.</Typography> : null}
          {promiseAudit.map((item) => (
            <Stack key={item.id} spacing={0.5}>
              <Typography sx={{ fontWeight: 600 }}>{labelOf(item.action)}</Typography>
              <Typography color="text.secondary">
                {textOr(item.actor)} · {textOr(item.outcome)} · {formatWhen(item.occurredAt)}
              </Typography>
            </Stack>
          ))}
          {audit.data && audit.data.total > audit.data.items.length ? (
            <Alert severity="info">
              The latest {audit.data.items.length} of {audit.data.total} case audit records were checked for promises.
            </Alert>
          ) : null}
        </QueryState>
      ) : (
        <Alert severity="info">The promise rows above are the auditable record. Opening the audit log needs audit access.</Alert>
      )}
    </CaseSection>
  )
}
