import { Link as RouterLink } from 'react-router'
import type { GridColDef, GridPaginationModel } from '@mui/x-data-grid'
import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { DataTable } from '../../../components/tables/DataTable'
import { StatusChip } from '../../../components/feedback/StatusChip'
import { PageHeader } from '../../../components/navigation/PageHeader'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { formErrorMessage } from '../../../utils/forms'
import { formatWhen, moneyText, stageLabel, textOr, yesNo } from '../display'
import { listMyApprovalQueue } from '../services/approvalApi'
import type { Approval } from '../types'

type ApprovalRow = Approval

const columns: GridColDef<ApprovalRow>[] = [
  {
    field: 'reference',
    headerName: 'Reference',
    flex: 1,
    minWidth: 150,
    renderCell: (params) => (
      <RouterLink to={`/staff/approvals/${params.row.id}`}>{textOr(params.row.reference, 'Open')}</RouterLink>
    ),
  },
  { field: 'amount', headerName: 'Amount', width: 160, valueGetter: (_value, row) => moneyText(row.amount, row.currencyCode ?? 'NGN') },
  { field: 'stage', headerName: 'Stage', width: 180, valueGetter: (_value, row) => stageLabel(row.stage) },
  {
    field: 'status',
    headerName: 'Status',
    width: 180,
    renderCell: (params) => (params.row.status ? <StatusChip status={params.row.status} /> : 'Not supplied'),
  },
  { field: 'automated', headerName: 'Automated', width: 130, valueGetter: (_value, row) => yesNo(row.automated) },
  { field: 'expiresAt', headerName: 'Expires', width: 190, valueGetter: (_value, row) => formatWhen(row.expiresAt) },
]

type ApprovalWorkTableProps = {
  title: string
  description: string
}

export function ApprovalWorkTable({ title, description }: ApprovalWorkTableProps) {
  useDocumentTitle(title)
  const [page, setPage] = useState(0)
  const [pageSize, setPageSize] = useState(25)
  const queueQuery = useQuery({
    queryKey: ['approval-queue', page, pageSize],
    queryFn: () => listMyApprovalQueue(page, pageSize),
  })
  const rows = (queueQuery.data?.items ?? []).filter((item) => item.id)

  function onPageChange(model: GridPaginationModel) {
    setPage(model.page)
    setPageSize(model.pageSize)
  }

  return (
    <>
      <PageHeader
        title={title}
        description={description}
        breadcrumbs={[{ label: 'Approvals', to: '/staff/approvals' }, { label: title }]}
      />
      <DataTable
        rows={rows}
        columns={columns}
        rowCount={queueQuery.data?.total ?? 0}
        page={page}
        pageSize={pageSize}
        onPageChange={onPageChange}
        loading={queueQuery.isLoading}
        error={queueQuery.error ? formErrorMessage(queueQuery.error, 'The approval queue could not be loaded') : null}
        onRetry={() => {
          void queueQuery.refetch()
        }}
        label={title}
      />
    </>
  )
}
