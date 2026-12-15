import { MenuItem, Stack, TextField } from '@mui/material'
import { useQuery } from '@tanstack/react-query'
import type { GridColDef, GridPaginationModel } from '@mui/x-data-grid'
import { useState } from 'react'
import { StatusChip } from '../../../components/feedback/StatusChip'
import { PageHeader } from '../../../components/navigation/PageHeader'
import { DataTable } from '../../../components/tables/DataTable'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { formErrorMessage } from '../../../utils/forms'
import { complianceHome } from '../access'
import { FactList } from '../components/FactList'
import { countText, formatWhen, safeText } from '../display'
import { labelOf } from '../labels'
import { listAlerts } from '../services/complianceApi'
import { CASE_STATUSES, type ComplianceAlert } from '../types'

export function AmlMonitoringPage() {
  useDocumentTitle('AML monitoring')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(0)
  const [pageSize, setPageSize] = useState(25)
  const alerts = useQuery({
    queryKey: ['compliance-alerts', 'AML', status, page, pageSize],
    queryFn: () => listAlerts({ page, size: pageSize, alertType: 'AML', status: status || undefined }),
  })
  const rows = alerts.data?.items ?? []
  const columns: GridColDef<ComplianceAlert>[] = [
    { field: 'summary', headerName: 'Alert', flex: 1, minWidth: 240, valueGetter: (_value, row) => safeText(row.summary) },
    {
      field: 'status',
      headerName: 'Status',
      width: 150,
      renderCell: (cell) => (cell.row.status ? <StatusChip status={cell.row.status} /> : 'Not supplied'),
    },
    { field: 'severity', headerName: 'Severity', width: 130, valueGetter: (_value, row) => labelOf(row.severity) },
    { field: 'customerId', headerName: 'Customer id', flex: 1, minWidth: 220, valueGetter: (_value, row) => row.customerId ?? 'Not supplied' },
    { field: 'openedAt', headerName: 'Opened', width: 180, valueGetter: (_value, row) => formatWhen(row.openedAt) },
  ]

  return (
    <>
      <PageHeader
        title="AML monitoring"
        description="AML alerts are those returned for alert type AML. Suspicious activity cases are the matching AML cases."
        breadcrumbs={[{ label: 'Compliance', to: complianceHome() }, { label: 'AML monitoring' }]}
      />
      <Stack spacing={2}>
        <FactList group="aml-monitoring" figures={[{ label: 'AML alerts', value: countText(alerts.data?.total) }]} />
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
          label="AML alerts"
          rows={rows}
          columns={columns}
          rowCount={alerts.data?.total ?? 0}
          page={page}
          pageSize={pageSize}
          onPageChange={(model: GridPaginationModel) => {
            setPage(model.page)
            setPageSize(model.pageSize)
          }}
          loading={alerts.isLoading}
          error={alerts.error ? formErrorMessage(alerts.error, 'The AML alerts could not be loaded') : null}
          onRetry={() => void alerts.refetch()}
        />
      </Stack>
    </>
  )
}
