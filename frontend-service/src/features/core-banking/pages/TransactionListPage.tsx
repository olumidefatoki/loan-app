import { Alert, Button, MenuItem, Stack, TextField } from '@mui/material'
import { useQuery } from '@tanstack/react-query'
import type { GridColDef, GridPaginationModel } from '@mui/x-data-grid'
import { useState } from 'react'
import { Link as RouterLink } from 'react-router'
import { StatusChip } from '../../../components/feedback/StatusChip'
import { PageHeader } from '../../../components/navigation/PageHeader'
import { DataTable } from '../../../components/tables/DataTable'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { formErrorMessage } from '../../../utils/forms'
import { formatWhen, textOr } from '../../loan-servicing/display'
import { TRANSACTION_KINDS, TRANSACTION_STATES, coreHome, transactionPath } from '../access'
import { labelOf, moneyText } from '../labels'
import { listTransactions } from '../services/coreBankingApi'
import type { CoreTransaction } from '../types'

type Filters = { state: string; kind: string }

export function TransactionListPage() {
  useDocumentTitle('Core banking transactions')
  const [draft, setDraft] = useState<Filters>({ state: '', kind: '' })
  const [applied, setApplied] = useState<Filters>({ state: '', kind: '' })
  const [page, setPage] = useState(0)
  const [pageSize, setPageSize] = useState(25)
  const transactions = useQuery({
    queryKey: ['core-transactions', applied, page, pageSize],
    queryFn: () =>
      listTransactions({
        page,
        size: pageSize,
        state: applied.state || undefined,
        kind: applied.kind || undefined,
      }),
  })
  const rows = transactions.data?.items ?? []
  const columns: GridColDef<CoreTransaction>[] = [
    {
      field: 'reference',
      headerName: 'Reference',
      width: 180,
      renderCell: (cell) => <RouterLink to={transactionPath(cell.row.id)}>{textOr(cell.row.reference, cell.row.id)}</RouterLink>,
    },
    { field: 'kind', headerName: 'Kind', width: 150, valueGetter: (_value, row) => labelOf(row.kind) },
    {
      field: 'state',
      headerName: 'State',
      width: 200,
      renderCell: (cell) => (cell.row.state ? <StatusChip status={cell.row.state} /> : textOr(null)),
    },
    { field: 'amount', headerName: 'Amount', width: 160, valueGetter: (_value, row) => moneyText(row.amount, row.currencyCode) },
    { field: 'createdAt', headerName: 'Created', width: 180, valueGetter: (_value, row) => formatWhen(row.createdAt) },
  ]

  return (
    <>
      <PageHeader
        title="Transactions"
        description="Local financial instructions. Filter by the state and kind the adapter stored."
        breadcrumbs={[{ label: 'Core banking', to: coreHome() }, { label: 'Transactions' }]}
      />
      <Stack spacing={2}>
        <Alert severity="info">An unknown instruction stays unknown until enquiry resolves it. Filtering does not submit a posting.</Alert>
        <Stack
          component="form"
          direction={{ xs: 'column', md: 'row' }}
          spacing={1.5}
          onSubmit={(event) => {
            event.preventDefault()
            setPage(0)
            setApplied(draft)
          }}
        >
          <TextField
            select
            label="State"
            value={draft.state}
            onChange={(event) => setDraft((current) => ({ ...current, state: event.target.value }))}
            sx={{ minWidth: 220 }}
          >
            <MenuItem value="">Any state</MenuItem>
            {TRANSACTION_STATES.map((item) => (
              <MenuItem key={item} value={item}>
                {labelOf(item)}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            select
            label="Kind"
            value={draft.kind}
            onChange={(event) => setDraft((current) => ({ ...current, kind: event.target.value }))}
            sx={{ minWidth: 220 }}
          >
            <MenuItem value="">Any kind</MenuItem>
            {TRANSACTION_KINDS.map((item) => (
              <MenuItem key={item} value={item}>
                {labelOf(item)}
              </MenuItem>
            ))}
          </TextField>
          <Button type="submit" variant="outlined" sx={{ alignSelf: { md: 'center' } }}>
            Apply filter
          </Button>
        </Stack>
        <DataTable
          rows={rows}
          columns={columns}
          rowCount={transactions.data?.total ?? 0}
          page={page}
          pageSize={pageSize}
          onPageChange={(model: GridPaginationModel) => {
            setPage(model.page)
            setPageSize(model.pageSize)
          }}
          loading={transactions.isLoading}
          error={transactions.error ? formErrorMessage(transactions.error, 'Core banking transactions could not be loaded') : null}
          onRetry={() => {
            void transactions.refetch()
          }}
          label="Core banking transactions"
        />
      </Stack>
    </>
  )
}
