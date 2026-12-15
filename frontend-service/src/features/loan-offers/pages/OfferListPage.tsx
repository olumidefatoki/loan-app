import { Button, Card, CardContent, Stack, TextField, Typography } from '@mui/material'
import { useQuery } from '@tanstack/react-query'
import type { GridColDef, GridPaginationModel } from '@mui/x-data-grid'
import { useState } from 'react'
import { Link as RouterLink, useNavigate } from 'react-router'
import { StatusChip } from '../../../components/feedback/StatusChip'
import { PageHeader } from '../../../components/navigation/PageHeader'
import { DataTable } from '../../../components/tables/DataTable'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { formErrorMessage } from '../../../utils/forms'
import { isUuid } from '../../../utils/ids'
import { hasPermission } from '../../../utils/permissions'
import { useAuth } from '../../authentication/hooks/useAuth'
import { offersHome } from '../access'
import { formatWhen, moneyText, textOr } from '../display'
import { labelOf } from '../labels'
import { listMyOffers, listOfferAudit } from '../services/offerApi'
import type { LoanOfferSummary, OfferAuditRecord, OfferPortal } from '../types'

type OfferListPageProps = {
  portal: OfferPortal
}

type OfferRow = LoanOfferSummary & { id: string }
type AuditRow = OfferAuditRecord & { id: string }

export function OfferListPage({ portal }: OfferListPageProps) {
  useDocumentTitle('Offer listing')
  const { user } = useAuth()
  const navigate = useNavigate()
  const canAudit = hasPermission(user?.permissions, 'AUDIT_VIEW')
  const home = offersHome(portal)
  const [page, setPage] = useState(0)
  const [pageSize, setPageSize] = useState(25)
  const [offerId, setOfferId] = useState('')
  const [lookupError, setLookupError] = useState<string | null>(null)

  const mine = useQuery({
    queryKey: ['loan-offers-mine', page, pageSize],
    queryFn: () => listMyOffers(page, pageSize),
    enabled: portal === 'CUSTOMER',
  })
  const audit = useQuery({
    queryKey: ['loan-offer-audit', page, pageSize],
    queryFn: () => listOfferAudit(page, pageSize),
    enabled: portal === 'STAFF' && canAudit,
  })

  const offerColumns: GridColDef<OfferRow>[] = [
    {
      field: 'reference',
      headerName: 'Reference',
      flex: 1,
      minWidth: 160,
      renderCell: (params) => <RouterLink to={`${home}/${params.row.id}`}>{textOr(params.row.reference, 'Open')}</RouterLink>,
    },
    { field: 'productName', headerName: 'Product', flex: 1, minWidth: 160, valueGetter: (_value, row) => textOr(row.productName) },
    {
      field: 'status',
      headerName: 'Status',
      width: 140,
      renderCell: (params) => (params.row.status ? <StatusChip status={params.row.status} /> : 'Not supplied'),
    },
    {
      field: 'principal',
      headerName: 'Principal',
      flex: 1,
      minWidth: 140,
      valueGetter: (_value, row) => moneyText(row.principal, row.currencyCode ?? 'NGN'),
    },
    {
      field: 'instalmentAmount',
      headerName: 'Instalment',
      flex: 1,
      minWidth: 140,
      valueGetter: (_value, row) => moneyText(row.instalmentAmount, row.currencyCode ?? 'NGN'),
    },
    {
      field: 'expiresAt',
      headerName: 'Expires',
      flex: 1,
      minWidth: 180,
      valueGetter: (_value, row) => formatWhen(row.expiresAt),
    },
  ]

  const auditColumns: GridColDef<AuditRow>[] = [
    {
      field: 'action',
      headerName: 'Event',
      flex: 1,
      minWidth: 180,
      renderCell: (params) =>
        params.row.entityId && isUuid(params.row.entityId) ? (
          <RouterLink to={`${home}/${params.row.entityId}`}>{labelOf(params.row.action)}</RouterLink>
        ) : (
          labelOf(params.row.action)
        ),
    },
    { field: 'occurredAt', headerName: 'When', flex: 1, minWidth: 180, valueGetter: (_value, row) => formatWhen(row.occurredAt) },
    { field: 'actor', headerName: 'Actor', flex: 1, minWidth: 160, valueGetter: (_value, row) => textOr(row.actor) },
    { field: 'outcome', headerName: 'Outcome', width: 140, valueGetter: (_value, row) => textOr(row.outcome) },
  ]

  function onPageChange(model: GridPaginationModel) {
    setPage(model.page)
    setPageSize(model.pageSize)
  }

  const offerRows = (mine.data?.items ?? []).filter((item): item is OfferRow => Boolean(item.id))
  const auditRows = (audit.data?.items ?? []).filter((item): item is AuditRow => Boolean(item.id))

  return (
    <>
      <PageHeader
        title="Offer listing"
        description={
          portal === 'CUSTOMER'
            ? 'These are the offers the bank has issued to you.'
            : 'Staff open an offer by id. Offer events are listed from the audit log when you can view it.'
        }
        breadcrumbs={[{ label: 'Offers', to: home }, { label: 'Listing' }]}
      />
      <Stack spacing={2}>
        {portal === 'CUSTOMER' ? (
          <DataTable
            rows={offerRows}
            columns={offerColumns}
            rowCount={mine.data?.total ?? 0}
            page={page}
            pageSize={pageSize}
            onPageChange={onPageChange}
            loading={mine.isLoading}
            error={mine.error ? formErrorMessage(mine.error, 'Your offers could not be loaded.') : null}
            onRetry={() => void mine.refetch()}
            label="Your loan offers"
          />
        ) : null}
        {portal === 'STAFF' && canAudit ? (
          <DataTable
            rows={auditRows}
            columns={auditColumns}
            rowCount={audit.data?.total ?? 0}
            page={page}
            pageSize={pageSize}
            onPageChange={onPageChange}
            loading={audit.isLoading}
            error={audit.error ? formErrorMessage(audit.error, 'Offer events could not be loaded.') : null}
            onRetry={() => void audit.refetch()}
            label="Loan offer events"
          />
        ) : null}
        {portal === 'STAFF' && !canAudit ? (
          <Card>
            <CardContent>
              <Typography>
                The offer service does not publish a staff catalogue. Open an offer with the id returned when it was generated.
              </Typography>
            </CardContent>
          </Card>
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
