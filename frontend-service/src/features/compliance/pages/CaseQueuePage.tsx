import { MenuItem, Stack, TextField } from '@mui/material'
import { useQuery } from '@tanstack/react-query'
import type { GridColDef, GridPaginationModel } from '@mui/x-data-grid'
import { useState } from 'react'
import { Link as RouterLink } from 'react-router'
import { StatusChip } from '../../../components/feedback/StatusChip'
import { PageHeader } from '../../../components/navigation/PageHeader'
import { DataTable } from '../../../components/tables/DataTable'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { formErrorMessage } from '../../../utils/forms'
import { casePath, complianceHome } from '../access'
import { formatWhen, textOr } from '../display'
import { labelOf } from '../labels'
import { listCases } from '../services/complianceApi'
import { CASE_STATUSES, type CaseType, type ComplianceCase } from '../types'

type CaseQueuePageProps = {
  title: string
  description: string
  caseType: CaseType
}

export function CaseQueuePage({ title, description, caseType }: CaseQueuePageProps) {
  useDocumentTitle(title)
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(0)
  const [pageSize, setPageSize] = useState(25)
  const cases = useQuery({
    queryKey: ['compliance-cases', caseType, status, page, pageSize],
    queryFn: () => listCases({ page, size: pageSize, caseType, status: status || undefined }),
  })
  const rows = cases.data?.items ?? []
  const columns: GridColDef<ComplianceCase>[] = [
    {
      field: 'reference',
      headerName: 'Case',
      flex: 1,
      minWidth: 150,
      renderCell: (cell) => <RouterLink to={casePath(cell.row.id)}>{textOr(cell.row.reference, 'Open')}</RouterLink>,
    },
    {
      field: 'status',
      headerName: 'Status',
      width: 150,
      renderCell: (cell) => (cell.row.status ? <StatusChip status={cell.row.status} /> : 'Not supplied'),
    },
    { field: 'riskClassification', headerName: 'Risk', width: 160, valueGetter: (_value, row) => labelOf(row.riskClassification) },
    { field: 'assigneeId', headerName: 'Assignee', flex: 1, minWidth: 220, valueGetter: (_value, row) => textOr(row.assigneeId) },
    { field: 'customerId', headerName: 'Customer id', flex: 1, minWidth: 220, valueGetter: (_value, row) => textOr(row.customerId) },
    { field: 'openedAt', headerName: 'Opened', width: 180, valueGetter: (_value, row) => formatWhen(row.openedAt) },
  ]

  return (
    <>
      <PageHeader
        title={title}
        description={description}
        breadcrumbs={[{ label: 'Compliance', to: complianceHome() }, { label: title }]}
      />
      <Stack spacing={2}>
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
          <MenuItem value="">All statuses</MenuItem>
          {CASE_STATUSES.map((item) => (
            <MenuItem key={item} value={item}>
              {labelOf(item)}
            </MenuItem>
          ))}
        </TextField>
        <DataTable
          label={title}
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
          error={cases.error ? formErrorMessage(cases.error, 'The cases could not be loaded') : null}
          onRetry={() => void cases.refetch()}
        />
      </Stack>
    </>
  )
}

export function PepCasesPage() {
  return (
    <CaseQueuePage
      title="PEP screening cases"
      description="PEP cases are those returned for case type PEP. Screening names and identity numbers stay masked."
      caseType="PEP"
    />
  )
}

export function SanctionsCasesPage() {
  return (
    <CaseQueuePage
      title="Sanctions screening cases"
      description="Sanctions cases stay open until an investigation note is recorded and a different officer decides."
      caseType="SANCTIONS"
    />
  )
}

export function SuspiciousActivityPage() {
  return (
    <CaseQueuePage
      title="Suspicious activity cases"
      description="Suspicious activity cases are the AML cases returned by the compliance service."
      caseType="AML"
    />
  )
}
