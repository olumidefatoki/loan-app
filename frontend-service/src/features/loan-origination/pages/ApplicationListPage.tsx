import { Button, MenuItem, Stack, TextField } from '@mui/material'
import { useQuery } from '@tanstack/react-query'
import type { GridColDef, GridPaginationModel, GridSortModel } from '@mui/x-data-grid'
import { useState } from 'react'
import { Link as RouterLink, useSearchParams } from 'react-router'
import { StatusChip } from '../../../components/feedback/StatusChip'
import { FilterPanel } from '../../../components/forms/FilterPanel'
import { SearchInput } from '../../../components/forms/SearchInput'
import { PageHeader } from '../../../components/navigation/PageHeader'
import { DataTable } from '../../../components/tables/DataTable'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { useAuth } from '../../authentication/hooks/useAuth'
import { moneyLabel, textOr, whenLabel } from '../../loan-products/display'
import { optionLabel, SEGMENTS } from '../../loan-products/labels'
import { APPLICATION_STATUSES, statusLabel } from '../labels'
import { listApplications, listMyApplications } from '../services'
import type { ApplicationPortal, LoanApplicationSummary } from '../types'
import { applicationErrorText } from '../formErrors'
import { applicationIsEditable, applicationPath, canOriginateApplication } from '../workflow'

type ApplicationListPageProps = {
  portal: ApplicationPortal
}

type ApplicationRow = LoanApplicationSummary & { id: string }

const SORTABLE = new Set(['reference', 'amount', 'submittedAt', 'updatedAt'])

export function ApplicationListPage({ portal }: ApplicationListPageProps) {
  useDocumentTitle('Loan application listing')
  const { user } = useAuth()
  const canStart = canOriginateApplication(portal, user?.permissions)
  const [searchParams] = useSearchParams()
  const [status, setStatus] = useState(searchParams.get('status') ?? '')
  const [customerSegment, setCustomerSegment] = useState('')
  const [query, setQuery] = useState('')
  const [appliedQuery, setAppliedQuery] = useState('')
  const [page, setPage] = useState(0)
  const [pageSize, setPageSize] = useState(25)
  const [sortModel, setSortModel] = useState<GridSortModel>([{ field: 'updatedAt', sort: 'desc' }])
  const sort = sortModel[0]
  const sortField = sort && SORTABLE.has(sort.field) ? sort.field : 'updatedAt'
  const direction = sort?.sort === 'asc' ? 'asc' : 'desc'
  const applicationsQuery = useQuery({
    queryKey: ['loan-applications', 'list', portal, status, customerSegment, appliedQuery, page, pageSize, sortField, direction],
    queryFn: () =>
      portal === 'STAFF'
        ? listApplications({
            status: status || undefined,
            customerSegment: customerSegment || undefined,
            q: appliedQuery || undefined,
            page,
            size: pageSize,
            sort: sortField,
            direction,
          })
        : listMyApplications({
            status: status || undefined,
            page,
            size: pageSize,
            sort: sortField,
            direction,
          }),
  })
  const rows: ApplicationRow[] = (applicationsQuery.data?.items ?? []).flatMap((item) => (item.id ? [{ ...item, id: item.id }] : []))
  const columns: GridColDef<ApplicationRow>[] = [
    {
      field: 'reference',
      headerName: 'Reference',
      flex: 1,
      minWidth: 160,
      renderCell: (params) => <RouterLink to={applicationPath(portal, params.row.id)}>{textOr(params.row.reference, 'Open')}</RouterLink>,
    },
    ...(portal === 'STAFF'
      ? [
          {
            field: 'customerName',
            headerName: 'Customer',
            flex: 1,
            minWidth: 160,
            sortable: false,
            valueGetter: (_value, row) => textOr(row.customerName),
          } satisfies GridColDef<ApplicationRow>,
        ]
      : []),
    {
      field: 'customerSegment',
      headerName: 'Segment',
      width: 140,
      sortable: false,
      valueGetter: (_value, row) => optionLabel(SEGMENTS, row.customerSegment),
    },
    {
      field: 'productName',
      headerName: 'Product',
      flex: 1,
      minWidth: 160,
      sortable: false,
      valueGetter: (_value, row) => textOr(row.productName, textOr(row.productCode)),
    },
    {
      field: 'amount',
      headerName: 'Amount',
      width: 160,
      valueGetter: (_value, row) => moneyLabel(row.amount, row.currencyCode || 'NGN'),
    },
    {
      field: 'status',
      headerName: 'Status',
      width: 180,
      sortable: false,
      renderCell: (params) => (params.row.status ? <StatusChip status={params.row.status} /> : 'Not supplied'),
    },
    {
      field: 'updatedAt',
      headerName: 'Updated',
      width: 180,
      valueGetter: (_value, row) => whenLabel(row.updatedAt),
    },
    {
      field: 'actions',
      headerName: 'Draft',
      width: 120,
      sortable: false,
      renderCell: (params) =>
        applicationIsEditable(params.row.status, params.row.correctionOpen) ? (
          <RouterLink to={applicationPath(portal, params.row.id, 'edit')}>Resume</RouterLink>
        ) : null,
    },
  ]

  function onPageChange(model: GridPaginationModel) {
    setPage(model.page)
    setPageSize(model.pageSize)
  }

  return (
    <>
      <PageHeader
        title="Loan application listing"
        description="Each row shows the reference and the status returned for that application."
        breadcrumbs={[{ label: 'Applications', to: applicationPath(portal) }, { label: 'Listing' }]}
        actions={
          canStart ? (
            <Button component={RouterLink} to={applicationPath(portal, 'new')} variant="contained">
              Start application
            </Button>
          ) : null
        }
      />
      <Stack spacing={2}>
        <FilterPanel
          onReset={() => {
            setStatus('')
            setCustomerSegment('')
            setQuery('')
            setAppliedQuery('')
            setPage(0)
          }}
        >
          <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
            <TextField
              select
              label="Status"
              value={status}
              onChange={(event) => {
                setStatus(event.target.value)
                setPage(0)
              }}
              sx={{ minWidth: 220 }}
            >
              <MenuItem value="">All</MenuItem>
              {APPLICATION_STATUSES.map((item) => (
                <MenuItem key={item} value={item}>
                  {statusLabel(item)}
                </MenuItem>
              ))}
            </TextField>
            {portal === 'STAFF' ? (
              <TextField
                select
                label="Segment"
                value={customerSegment}
                onChange={(event) => {
                  setCustomerSegment(event.target.value)
                  setPage(0)
                }}
                sx={{ minWidth: 180 }}
              >
                <MenuItem value="">All</MenuItem>
                {SEGMENTS.filter((item) => item.value !== 'BOTH').map((item) => (
                  <MenuItem key={item.value} value={item.value}>
                    {item.label}
                  </MenuItem>
                ))}
              </TextField>
            ) : null}
            {portal === 'STAFF' ? (
              <SearchInput
                value={query}
                onChange={setQuery}
                onSearch={() => {
                  setAppliedQuery(query.trim())
                  setPage(0)
                }}
                label="Search"
                placeholder="Reference or customer"
              />
            ) : null}
          </Stack>
        </FilterPanel>
        <DataTable
          rows={rows}
          columns={columns}
          rowCount={applicationsQuery.data?.total ?? 0}
          page={page}
          pageSize={pageSize}
          onPageChange={onPageChange}
          loading={applicationsQuery.isLoading}
          error={applicationsQuery.error ? applicationErrorText(applicationsQuery.error, 'The application list could not be loaded') : null}
          onRetry={() => void applicationsQuery.refetch()}
          sortModel={sortModel}
          onSortModelChange={(model) => {
            setSortModel(model)
            setPage(0)
          }}
          label="Loan applications"
        />
      </Stack>
    </>
  )
}
