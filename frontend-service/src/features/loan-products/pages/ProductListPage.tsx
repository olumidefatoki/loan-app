import { Button, MenuItem, Stack, TextField } from '@mui/material'
import { useQuery } from '@tanstack/react-query'
import type { GridColDef, GridPaginationModel } from '@mui/x-data-grid'
import { useState } from 'react'
import { Link as RouterLink, useSearchParams } from 'react-router'
import { StatusChip } from '../../../components/feedback/StatusChip'
import { FilterPanel } from '../../../components/forms/FilterPanel'
import { PageHeader } from '../../../components/navigation/PageHeader'
import { DataTable } from '../../../components/tables/DataTable'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { formErrorMessage } from '../../../utils/forms'
import { hasPermission } from '../../../utils/permissions'
import { useAuth } from '../../authentication/hooks/useAuth'
import { moneyLabel, rateLabel, textOr } from '../display'
import { CATEGORIES, PRODUCT_STATUSES, SEGMENTS, optionLabel } from '../labels'
import { listLoanProducts } from '../services'
import type { LoanProductSummary } from '../types'

type ProductRow = LoanProductSummary & { id: string }

const columns: GridColDef<ProductRow>[] = [
  {
    field: 'productCode',
    headerName: 'Code',
    flex: 1,
    minWidth: 150,
    renderCell: (params) => <RouterLink to={`/staff/loan-products/${params.row.id}`}>{textOr(params.row.productCode, 'Open')}</RouterLink>,
  },
  { field: 'productName', headerName: 'Name', flex: 1.2, minWidth: 180, valueGetter: (_value, row) => textOr(row.productName) },
  { field: 'category', headerName: 'Classification', flex: 1, minWidth: 160, valueGetter: (_value, row) => optionLabel(CATEGORIES, row.category) },
  {
    field: 'status',
    headerName: 'Status',
    width: 170,
    renderCell: (params) => (params.row.status ? <StatusChip status={params.row.status} /> : 'Not supplied'),
  },
  { field: 'customerSegment', headerName: 'Segment', width: 170, valueGetter: (_value, row) => optionLabel(SEGMENTS, row.customerSegment) },
  {
    field: 'minimumAmount',
    headerName: 'Minimum',
    width: 160,
    valueGetter: (_value, row) => moneyLabel(row.minimumAmount, row.currencyCode || 'NGN'),
  },
  {
    field: 'maximumAmount',
    headerName: 'Maximum',
    width: 160,
    valueGetter: (_value, row) => moneyLabel(row.maximumAmount, row.currencyCode || 'NGN'),
  },
  { field: 'interestRate', headerName: 'Interest', width: 120, valueGetter: (_value, row) => rateLabel(row.interestRate) },
  { field: 'versionNumber', headerName: 'Version', width: 100, valueGetter: (_value, row) => textOr(row.versionNumber) },
]

export function ProductListPage() {
  useDocumentTitle('Loan product listing')
  const { user } = useAuth()
  const canManage = hasPermission(user?.permissions, 'LOAN_PRODUCT_MANAGE')
  const [searchParams] = useSearchParams()
  const [status, setStatus] = useState(searchParams.get('status') ?? '')
  const [category, setCategory] = useState('')
  const [customerSegment, setCustomerSegment] = useState('')
  const [page, setPage] = useState(0)
  const [pageSize, setPageSize] = useState(20)
  const productsQuery = useQuery({
    queryKey: ['loan-products', 'list', status, category, customerSegment, page, pageSize],
    queryFn: () =>
      listLoanProducts({
        status: status || undefined,
        category: category || undefined,
        customerSegment: customerSegment || undefined,
        page,
        size: pageSize,
      }),
  })
  const rows: ProductRow[] = (productsQuery.data?.items ?? []).flatMap((item) => (item.id ? [{ ...item, id: item.id }] : []))

  function onPageChange(model: GridPaginationModel) {
    setPage(model.page)
    setPageSize(model.pageSize)
  }

  return (
    <>
      <PageHeader
        title="Loan product listing"
        description="Every status is listed here for product officers. New applications can use active products only."
        breadcrumbs={[{ label: 'Loan products', to: '/staff/loan-products' }, { label: 'Listing' }]}
        actions={
          canManage ? (
            <Button component={RouterLink} to="/staff/loan-products/new" variant="contained">
              Create product
            </Button>
          ) : null
        }
      />
      <Stack spacing={2}>
        <FilterPanel
          onReset={() => {
            setStatus('')
            setCategory('')
            setCustomerSegment('')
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
              sx={{ minWidth: 180 }}
            >
              <MenuItem value="">All</MenuItem>
              {PRODUCT_STATUSES.map((item) => (
                <MenuItem key={item} value={item}>
                  {item.replaceAll('_', ' ')}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              select
              label="Classification"
              value={category}
              onChange={(event) => {
                setCategory(event.target.value)
                setPage(0)
              }}
              sx={{ minWidth: 200 }}
            >
              <MenuItem value="">All</MenuItem>
              {CATEGORIES.map((item) => (
                <MenuItem key={item.value} value={item.value}>
                  {item.label}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              select
              label="Segment"
              value={customerSegment}
              onChange={(event) => {
                setCustomerSegment(event.target.value)
                setPage(0)
              }}
              sx={{ minWidth: 200 }}
            >
              <MenuItem value="">All</MenuItem>
              {SEGMENTS.map((item) => (
                <MenuItem key={item.value} value={item.value}>
                  {item.label}
                </MenuItem>
              ))}
            </TextField>
          </Stack>
        </FilterPanel>
        <DataTable
          rows={rows}
          columns={columns}
          rowCount={productsQuery.data?.total ?? 0}
          page={page}
          pageSize={pageSize}
          onPageChange={onPageChange}
          loading={productsQuery.isLoading}
          error={productsQuery.error ? formErrorMessage(productsQuery.error, 'The product list could not be loaded') : null}
          onRetry={() => {
            void productsQuery.refetch()
          }}
          label="Loan products"
        />
      </Stack>
    </>
  )
}
