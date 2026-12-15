import { MenuItem, Stack, TextField } from '@mui/material'
import { useQuery } from '@tanstack/react-query'
import type { GridColDef, GridPaginationModel } from '@mui/x-data-grid'
import { useState } from 'react'
import { Link as RouterLink } from 'react-router'
import { ErrorState } from '../../../components/feedback/ErrorState'
import { StatusChip } from '../../../components/feedback/StatusChip'
import { PageHeader } from '../../../components/navigation/PageHeader'
import { DataTable } from '../../../components/tables/DataTable'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { formErrorMessage } from '../../../utils/forms'
import { useAuth } from '../../authentication/hooks/useAuth'
import { canViewCases, casePath, collectionsHome } from '../access'
import { formatDate, plainAmount, textOr } from '../display'
import { labelOf } from '../labels'
import { listCases } from '../services/collectionsApi'
import { CASE_STATUSES, type CollectionCase } from '../types'
import { countFigure } from '../workflow'

type CaseRow = CollectionCase & { id: string }

type CaseListPageProps = {
  title: string
  description: string
  fixedStatus?: string
  crumb: string
}

export function CaseListPage({ title, description, fixedStatus, crumb }: CaseListPageProps) {
  useDocumentTitle(title)
  const { user } = useAuth()
  const [status, setStatus] = useState(fixedStatus ?? '')
  const [page, setPage] = useState(0)
  const [pageSize, setPageSize] = useState(25)
  const cases = useQuery({
    queryKey: ['collection-cases', fixedStatus ?? status, page, pageSize],
    queryFn: () => listCases({ page, size: pageSize, status: fixedStatus ?? status }),
    enabled: canViewCases(user?.permissions),
  })

  if (!canViewCases(user?.permissions)) {
    return (
      <ErrorState
        title="You do not have access"
        message="Your role does not include collection cases. The bank API still decides which cases you can open."
      />
    )
  }

  const rows: CaseRow[] = (cases.data?.items ?? []).map((item) => ({ ...item, id: item.id }))
  const columns: GridColDef<CaseRow>[] = [
    {
      field: 'reference',
      headerName: 'Case',
      flex: 1,
      minWidth: 140,
      renderCell: (cell) => <RouterLink to={casePath(cell.row.id)}>{textOr(cell.row.reference, 'Open')}</RouterLink>,
    },
    {
      field: 'status',
      headerName: 'Status',
      width: 150,
      renderCell: (cell) => (cell.row.status ? <StatusChip status={cell.row.status} /> : 'Not supplied'),
    },
    { field: 'bucket', headerName: 'Bucket', width: 140, valueGetter: (_value, row) => textOr(row.bucket) },
    { field: 'daysPastDue', headerName: 'Days past due', width: 140, valueGetter: (_value, row) => countFigure(row.daysPastDue) },
    { field: 'overdueAmount', headerName: 'Overdue', flex: 1, minWidth: 140, valueGetter: (_value, row) => plainAmount(row.overdueAmount) },
    { field: 'loanAccountId', headerName: 'Loan account', flex: 1, minWidth: 220, valueGetter: (_value, row) => textOr(row.loanAccountId) },
    { field: 'openedOn', headerName: 'Opened', width: 150, valueGetter: (_value, row) => formatDate(row.openedOn) },
  ]

  return (
    <>
      <PageHeader
        title={title}
        description={description}
        breadcrumbs={[{ label: 'Collections', to: collectionsHome() }, { label: crumb }]}
      />
      <Stack spacing={2}>
        {fixedStatus ? null : (
          <TextField
            select
            label="Status"
            value={status}
            onChange={(event) => {
              setStatus(event.target.value)
              setPage(0)
            }}
            sx={{ maxWidth: 280 }}
          >
            <MenuItem value="">All visible cases</MenuItem>
            {CASE_STATUSES.map((item) => (
              <MenuItem key={item} value={item}>
                {labelOf(item)}
              </MenuItem>
            ))}
          </TextField>
        )}
        <DataTable
          rows={rows}
          columns={columns}
          rowCount={cases.data?.total ?? 0}
          page={page}
          pageSize={pageSize}
          onPageChange={(model: GridPaginationModel) => {
            setPage(model.page)
            setPageSize(model.pageSize)
          }}
          loading={cases.isLoading}
          error={cases.error ? formErrorMessage(cases.error, 'The collection cases could not be loaded.') : null}
          onRetry={() => void cases.refetch()}
          label={title}
        />
      </Stack>
    </>
  )
}

export function CollectionCasesPage() {
  return (
    <CaseListPage
      title="Collection cases"
      crumb="Cases"
      description="The list is the cases the bank returned for your branches. A case outside that assignment is not shown here."
    />
  )
}

export function EscalationQueuePage() {
  return (
    <CaseListPage
      title="Escalation queue"
      crumb="Escalations"
      fixedStatus="ESCALATED"
      description="These are the cases the bank returned with status Escalated. Opening one does not change the escalation."
    />
  )
}
