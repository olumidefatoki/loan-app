import { Alert, Button, MenuItem, Stack, TextField } from '@mui/material'
import { useQuery } from '@tanstack/react-query'
import type { GridColDef, GridPaginationModel } from '@mui/x-data-grid'
import { useState } from 'react'
import { Link as RouterLink, useSearchParams } from 'react-router'
import { StatusChip } from '../../../components/feedback/StatusChip'
import { SearchInput } from '../../../components/forms/SearchInput'
import { PageHeader } from '../../../components/navigation/PageHeader'
import { DataTable } from '../../../components/tables/DataTable'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { formErrorMessage } from '../../../utils/forms'
import { isUuid } from '../../../utils/ids'
import { loanPath, loansHome } from '../access'
import { formatDate, moneyText, textOr } from '../display'
import { LOAN_LIST_FILTERS, labelOf } from '../labels'
import { listLoanAccounts } from '../services/servicingApi'
import type { LoanAccount, LoanListFilter, ServicingPortal } from '../types'
import { matchesAccountQuery, parseLoanFilter, statusQuery } from '../workflow'

type LoanListPageProps = {
  portal: ServicingPortal
}

type LoanRow = LoanAccount & { id: string }

export function LoanListPage({ portal }: LoanListPageProps) {
  useDocumentTitle('Loan accounts')
  const home = loansHome(portal)
  const [params, setParams] = useSearchParams()
  const filter = parseLoanFilter(params.get('status'))
  const [draftQuery, setDraftQuery] = useState('')
  const [appliedQuery, setAppliedQuery] = useState('')
  const [page, setPage] = useState(0)
  const [pageSize, setPageSize] = useState(25)
  const searching = appliedQuery.trim().length > 0

  const accounts = useQuery({
    queryKey: ['loan-accounts', filter, searching ? appliedQuery : '', searching ? 0 : page, searching ? 100 : pageSize],
    queryFn: () =>
      listLoanAccounts({
        page: searching ? 0 : page,
        size: searching ? 100 : pageSize,
        status: statusQuery(filter),
      }),
  })

  const matched = (accounts.data?.items ?? []).filter((account) => matchesAccountQuery(account, searching ? appliedQuery : ''))
  const truncated = Boolean(searching && accounts.data && accounts.data.total > accounts.data.items.length)

  function setFilter(next: LoanListFilter) {
    setPage(0)
    const updated = new URLSearchParams(params)
    updated.set('status', next)
    setParams(updated)
  }

  const columns: GridColDef<LoanRow>[] = [
    {
      field: 'reference',
      headerName: 'Account number',
      flex: 1,
      minWidth: 160,
      renderCell: (cell) => <RouterLink to={loanPath(portal, cell.row.id)}>{textOr(cell.row.reference, 'Open')}</RouterLink>,
    },
    {
      field: 'status',
      headerName: 'Status',
      width: 170,
      renderCell: (cell) => (cell.row.status ? <StatusChip status={cell.row.status} /> : 'Not supplied'),
    },
    {
      field: 'customerId',
      headerName: 'Customer',
      flex: 1,
      minWidth: 220,
      valueGetter: (_value, row) => textOr(row.customerId),
    },
    {
      field: 'totalOutstanding',
      headerName: 'Total outstanding',
      flex: 1,
      minWidth: 160,
      valueGetter: (_value, row) => moneyText(row.totalOutstanding, row.currencyCode),
    },
    {
      field: 'maturityDate',
      headerName: 'Maturity',
      width: 150,
      valueGetter: (_value, row) => formatDate(row.maturityDate),
    },
  ]

  return (
    <>
      <PageHeader
        title="Loan accounts"
        description="Active accounts are listed first. Filter closed and other statuses recorded by the bank. Search matches account number, customer id, or account id in the loaded page."
        breadcrumbs={[
          { label: 'Loan servicing', to: home },
          { label: 'Loan accounts' },
        ]}
      />
      <Stack spacing={2}>
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.5} sx={{ alignItems: { md: 'flex-start' } }}>
          <SearchInput
            label="Search loan accounts"
            placeholder="Account number or id"
            value={draftQuery}
            onChange={setDraftQuery}
            onSearch={() => {
              setPage(0)
              setAppliedQuery(draftQuery.trim())
            }}
          />
          <Button
            type="button"
            variant="contained"
            onClick={() => {
              setPage(0)
              setAppliedQuery(draftQuery.trim())
            }}
          >
            Search
          </Button>
          <TextField
            select
            label="Status"
            value={filter}
            onChange={(event) => setFilter(parseLoanFilter(event.target.value))}
            sx={{ minWidth: 220 }}
          >
            {LOAN_LIST_FILTERS.map((option) => (
              <MenuItem key={option.value} value={option.value}>
                {option.label}
              </MenuItem>
            ))}
          </TextField>
        </Stack>
        {truncated ? (
          <Alert severity="info">
            Search covers the latest {accounts.data?.items.length} of {accounts.data?.total}{' '}
            {filter === 'ALL' ? '' : `${labelOf(filter).toLowerCase()} `}accounts.
            Open an account directly when you have its id.
          </Alert>
        ) : null}
        {searching && isUuid(appliedQuery) ? (
          <Button component={RouterLink} to={loanPath(portal, appliedQuery)} variant="outlined" sx={{ alignSelf: 'flex-start' }}>
            Open this account
          </Button>
        ) : null}
        <DataTable
          rows={matched}
          columns={columns}
          rowCount={searching ? matched.length : (accounts.data?.total ?? 0)}
          page={searching ? 0 : page}
          pageSize={searching ? 100 : pageSize}
          onPageChange={(model: GridPaginationModel) => {
            if (searching) {
              return
            }
            setPage(model.page)
            setPageSize(model.pageSize)
          }}
          loading={accounts.isLoading}
          error={accounts.error ? formErrorMessage(accounts.error, 'The loan accounts could not be loaded.') : null}
          onRetry={() => void accounts.refetch()}
          label="Loan accounts"
        />
      </Stack>
    </>
  )
}
