import { Alert, Button, Card, CardContent, Stack, TextField, Typography } from '@mui/material'
import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Link as RouterLink, useNavigate } from 'react-router'
import { PageHeader } from '../../../components/navigation/PageHeader'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { isUuid } from '../../../utils/ids'
import { hasPermission } from '../../../utils/permissions'
import { useAuth } from '../../authentication/hooks/useAuth'
import { offersHome } from '../access'
import { FactList } from '../components/FactList'
import { QueryState } from '../components/QueryState'
import { formatWhen, moneyText, textOr } from '../display'
import { OFFER_STATUSES, labelOf } from '../labels'
import { listMyOffers, listOfferAudit } from '../services/offerApi'
import type { OfferPortal } from '../types'
import { countByStatus } from '../workflow'

type OfferDashboardPageProps = {
  portal: OfferPortal
}

export function OfferDashboardPage({ portal }: OfferDashboardPageProps) {
  useDocumentTitle('Loan offers')
  const { user } = useAuth()
  const navigate = useNavigate()
  const canManage = hasPermission(user?.permissions, 'LOAN_OFFER_MANAGE')
  const canAudit = hasPermission(user?.permissions, 'AUDIT_VIEW')
  const [offerId, setOfferId] = useState('')
  const [lookupError, setLookupError] = useState<string | null>(null)
  const home = offersHome(portal)

  const mine = useQuery({
    queryKey: ['loan-offers-mine', 0, 100],
    queryFn: () => listMyOffers(0, 100),
    enabled: portal === 'CUSTOMER',
  })
  const audit = useQuery({
    queryKey: ['loan-offer-audit', 'recent'],
    queryFn: () => listOfferAudit(0, 5),
    enabled: portal === 'STAFF' && canAudit,
  })

  const counts = countByStatus(mine.data?.items ?? [])
  const truncated = Boolean(mine.data && mine.data.total > mine.data.items.length)

  return (
    <>
      <PageHeader
        title="Loan offers"
        description={
          portal === 'CUSTOMER'
            ? 'Offers issued to you. Acceptance is recorded by the offer service after you review the agreement.'
            : 'Open an offer by the id returned when it was generated. Customers see only their own offers.'
        }
        actions={
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
            <Button component={RouterLink} to={`${home}/list`} variant="contained">
              Offer listing
            </Button>
            {portal === 'STAFF' && canManage ? (
              <Button component={RouterLink} to={`${home}/generate`} variant="outlined">
                Generate offer
              </Button>
            ) : null}
          </Stack>
        }
      />
      <Stack spacing={2}>
        {portal === 'CUSTOMER' ? (
          <QueryState
            isLoading={mine.isLoading}
            error={mine.error}
            onRetry={() => void mine.refetch()}
            loadingLabel="Loading your offers"
          >
            <Card>
              <CardContent>
                <Stack spacing={2}>
                  <Typography variant="h3" component="h2">
                    Your offers
                  </Typography>
                  {truncated ? (
                    <Alert severity="info">
                      Status counts use the latest {mine.data?.items.length} of {mine.data?.total} offers.
                    </Alert>
                  ) : null}
                  <FactList
                    group="offer-dashboard"
                    figures={[
                      { label: 'Offers', value: textOr(mine.data?.total, '0') },
                      ...OFFER_STATUSES.map((status) => ({ label: labelOf(status), value: String(counts[status] ?? 0) })),
                    ]}
                  />
                  {(mine.data?.items ?? []).slice(0, 5).map((item) => (
                    <Button key={item.id} component={RouterLink} to={`${home}/${item.id}`} sx={{ justifyContent: 'flex-start' }}>
                      {textOr(item.reference, 'Open offer')} · {textOr(item.productName)} · {moneyText(item.principal, item.currencyCode ?? 'NGN')} · {labelOf(item.status)}
                    </Button>
                  ))}
                  {(mine.data?.items ?? []).length === 0 ? <Typography>No offers have been issued to you.</Typography> : null}
                </Stack>
              </CardContent>
            </Card>
          </QueryState>
        ) : null}
        {portal === 'STAFF' && canAudit ? (
          <QueryState isLoading={audit.isLoading} error={audit.error} onRetry={() => void audit.refetch()} loadingLabel="Loading recent offer events">
            <Card>
              <CardContent>
                <Stack spacing={1.5}>
                  <Typography variant="h3" component="h2">
                    Recent offer events
                  </Typography>
                  <Typography color="text.secondary">These rows come from the audit log for loan offers.</Typography>
                  {(audit.data?.items ?? []).length === 0 ? <Typography>No offer events have been recorded.</Typography> : null}
                  {(audit.data?.items ?? []).map((record) =>
                    record.entityId && isUuid(record.entityId) ? (
                      <Button key={record.id} component={RouterLink} to={`${home}/${record.entityId}`} sx={{ justifyContent: 'flex-start' }}>
                        {labelOf(record.action)} · {formatWhen(record.occurredAt)}
                      </Button>
                    ) : (
                      <Typography key={record.id}>
                        {labelOf(record.action)} · {formatWhen(record.occurredAt)}
                      </Typography>
                    ),
                  )}
                </Stack>
              </CardContent>
            </Card>
          </QueryState>
        ) : null}
        <Card>
          <CardContent>
            <Stack
              component="form"
              spacing={1.5}
              onSubmit={(event) => {
                event.preventDefault()
                const id = offerId.trim()
                if (!isUuid(id)) {
                  setLookupError('Enter the offer id.')
                  return
                }
                setLookupError(null)
                void navigate(`${home}/${id}`)
              }}
            >
              <Typography variant="h3" component="h2">
                Open an offer
              </Typography>
              <TextField
                label="Offer id"
                value={offerId}
                onChange={(event) => setOfferId(event.target.value)}
                error={Boolean(lookupError)}
                helperText={lookupError}
              />
              <Button type="submit" variant="contained">
                Open offer
              </Button>
            </Stack>
          </CardContent>
        </Card>
      </Stack>
    </>
  )
}
