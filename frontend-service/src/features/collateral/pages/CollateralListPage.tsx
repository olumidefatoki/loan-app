import { Button, MenuItem, Stack, TextField } from '@mui/material'
import { useQuery } from '@tanstack/react-query'
import type { GridColDef, GridPaginationModel } from '@mui/x-data-grid'
import { useState } from 'react'
import { Link as RouterLink } from 'react-router'
import { StatusChip } from '../../../components/feedback/StatusChip'
import { FilterPanel } from '../../../components/forms/FilterPanel'
import { PageHeader } from '../../../components/navigation/PageHeader'
import { DataTable } from '../../../components/tables/DataTable'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { formErrorMessage } from '../../../utils/forms'
import { hasPermission } from '../../../utils/permissions'
import { isUuid } from '../../../utils/ids'
import { useAuth } from '../../authentication/hooks/useAuth'
import { moneyText, textOr } from '../display'
import { COLLATERAL_TYPES, optionLabel, VERIFICATION_STATUSES } from '../labels'
import { listCollaterals } from '../services/collateralApi'
import type { CollateralSummary } from '../types'

type CollateralRow = CollateralSummary & { id: string }

const columns: GridColDef<CollateralRow>[] = [
  {
    field: 'reference',
    headerName: 'Reference',
    flex: 1,
    minWidth: 160,
    renderCell: (params) => <RouterLink to={`/staff/collateral/${params.row.id}`}>{textOr(params.row.reference, 'Open')}</RouterLink>,
  },
  {
    field: 'collateralType',
    headerName: 'Category',
    flex: 1,
    minWidth: 160,
    valueGetter: (_value, row) => optionLabel(COLLATERAL_TYPES, row.collateralType),
  },
  { field: 'ownerName', headerName: 'Owner', flex: 1, minWidth: 160, valueGetter: (_value, row) => textOr(row.ownerName) },
  {
    field: 'verificationStatus',
    headerName: 'Verification',
    width: 160,
    renderCell: (params) => (params.row.verificationStatus ? <StatusChip status={params.row.verificationStatus} /> : 'Not supplied'),
  },
  {
    field: 'eligibleLendingValue',
    headerName: 'Eligible value',
    flex: 1,
    minWidth: 150,
    valueGetter: (_value, row) => moneyText(row.eligibleLendingValue, row.currencyCode ?? undefined),
  },
  {
    field: 'allocatedAmount',
    headerName: 'Allocated',
    flex: 1,
    minWidth: 140,
    valueGetter: (_value, row) => moneyText(row.allocatedAmount, row.currencyCode ?? undefined),
  },
  {
    field: 'availableAmount',
    headerName: 'Available',
    flex: 1,
    minWidth: 140,
    valueGetter: (_value, row) => moneyText(row.availableAmount, row.currencyCode ?? undefined),
  },
]

export function CollateralListPage() {
  useDocumentTitle('Collateral listing')
  const { user } = useAuth()
  const canManage = hasPermission(user?.permissions, 'COLLATERAL_MANAGE')
  const [page, setPage] = useState(0)
  const [pageSize, setPageSize] = useState(20)
  const [q, setQ] = useState('')
  const [type, setType] = useState('')
  const [status, setStatus] = useState('')
  const [customerId, setCustomerId] = useState('')
  const customerReady = customerId.trim().length === 0 || isUuid(customerId.trim())
  const query = useQuery({
    queryKey: ['collaterals', q, type, status, customerId, page, pageSize],
    queryFn: () =>
      listCollaterals({
        q: q.trim() || undefined,
        type: type || undefined,
        status: status || undefined,
        customerId: customerId.trim() || undefined,
        page,
        size: pageSize,
      }),
    enabled: customerReady,
  })

  function resetPage() {
    setPage(0)
  }

  const rows = (query.data?.items ?? []).filter((item): item is CollateralRow => Boolean(item.id))

  return (
    <>
      <PageHeader
        title="Collateral listing"
        description="Every row is returned by the collateral service. Allocation limits are not calculated in the browser."
        breadcrumbs={[{ label: 'Collateral', to: '/staff/collateral' }, { label: 'Listing' }]}
        actions={
          canManage ? (
            <Button component={RouterLink} to="/staff/collateral/register" variant="contained">
              Register collateral
            </Button>
          ) : null
        }
      />
      <Stack spacing={2}>
        <FilterPanel
          onReset={() => {
            setQ('')
            setType('')
            setStatus('')
            setCustomerId('')
            resetPage()
          }}
        >
          <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
            <TextField
              label="Search"
              value={q}
              onChange={(event) => {
                setQ(event.target.value)
                resetPage()
              }}
              sx={{ flex: 1 }}
            />
            <TextField
              select
              label="Category"
              value={type}
              onChange={(event) => {
                setType(event.target.value)
                resetPage()
              }}
              sx={{ minWidth: 200 }}
            >
              <MenuItem value="">Any</MenuItem>
              {COLLATERAL_TYPES.map((option) => (
                <MenuItem key={option.value} value={option.value}>
                  {option.label}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              select
              label="Verification"
              value={status}
              onChange={(event) => {
                setStatus(event.target.value)
                resetPage()
              }}
              sx={{ minWidth: 180 }}
            >
              <MenuItem value="">Any</MenuItem>
              {VERIFICATION_STATUSES.map((option) => (
                <MenuItem key={option.value} value={option.value}>
                  {option.label}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              label="Customer id"
              value={customerId}
              onChange={(event) => {
                setCustomerId(event.target.value)
                resetPage()
              }}
              error={!customerReady}
              helperText={customerReady ? undefined : 'Enter a customer id'}
              sx={{ minWidth: 280 }}
            />
          </Stack>
        </FilterPanel>
        <DataTable
          rows={rows}
          columns={columns}
          rowCount={query.data?.total ?? 0}
          page={page}
          pageSize={pageSize}
          onPageChange={(model: GridPaginationModel) => {
            setPage(model.page)
            setPageSize(model.pageSize)
          }}
          loading={query.isLoading}
          error={query.isError ? formErrorMessage(query.error, 'The collateral listing could not be loaded.') : null}
          onRetry={() => void query.refetch()}
          label="Collateral listing"
        />
      </Stack>
    </>
  )
}
