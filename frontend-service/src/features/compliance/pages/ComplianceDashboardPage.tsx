import { Button, Stack } from '@mui/material'
import { useQuery } from '@tanstack/react-query'
import type { GridColDef } from '@mui/x-data-grid'
import { Link as RouterLink } from 'react-router'
import { StatusChip } from '../../../components/feedback/StatusChip'
import { PageHeader } from '../../../components/navigation/PageHeader'
import { DataTable } from '../../../components/tables/DataTable'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { formErrorMessage } from '../../../utils/forms'
import { casePath, complianceHome } from '../access'
import { FactList } from '../components/FactList'
import { QueryState } from '../components/QueryState'
import { countText, formatWhen, safeText, textOr } from '../display'
import { labelOf } from '../labels'
import { listAlerts, listCases } from '../services/complianceApi'
import type { ComplianceAlert, ComplianceCase } from '../types'

const QUEUE = [
  { to: `${complianceHome()}/aml`, label: 'AML monitoring' },
  { to: `${complianceHome()}/pep`, label: 'PEP screening' },
  { to: `${complianceHome()}/sanctions`, label: 'Sanctions screening' },
  { to: `${complianceHome()}/suspicious-activity`, label: 'Suspicious activity' },
]

export function ComplianceDashboardPage() {
  useDocumentTitle('Compliance')
  const alerts = useQuery({ queryKey: ['compliance-alerts', 'dashboard'], queryFn: () => listAlerts({ page: 0, size: 10 }) })
  const cases = useQuery({ queryKey: ['compliance-cases', 'dashboard'], queryFn: () => listCases({ page: 0, size: 10 }) })
  const alertRows = alerts.data?.items ?? []
  const caseRows = cases.data?.items ?? []
  const alertColumns: GridColDef<ComplianceAlert>[] = [
    { field: 'alertType', headerName: 'Type', width: 140, valueGetter: (_value, row) => labelOf(row.alertType) },
    {
      field: 'status',
      headerName: 'Status',
      width: 140,
      renderCell: (cell) => (cell.row.status ? <StatusChip status={cell.row.status} /> : 'Not supplied'),
    },
    { field: 'severity', headerName: 'Severity', width: 130, valueGetter: (_value, row) => labelOf(row.severity) },
    { field: 'summary', headerName: 'Summary', flex: 1, minWidth: 220, valueGetter: (_value, row) => safeText(row.summary) },
    { field: 'openedAt', headerName: 'Opened', width: 180, valueGetter: (_value, row) => formatWhen(row.openedAt) },
  ]
  const caseColumns: GridColDef<ComplianceCase>[] = [
    {
      field: 'reference',
      headerName: 'Case',
      flex: 1,
      minWidth: 140,
      renderCell: (cell) => <RouterLink to={casePath(cell.row.id)}>{textOr(cell.row.reference, 'Open')}</RouterLink>,
    },
    { field: 'caseType', headerName: 'Type', width: 140, valueGetter: (_value, row) => labelOf(row.caseType) },
    {
      field: 'status',
      headerName: 'Status',
      width: 150,
      renderCell: (cell) => (cell.row.status ? <StatusChip status={cell.row.status} /> : 'Not supplied'),
    },
    { field: 'riskClassification', headerName: 'Risk', width: 150, valueGetter: (_value, row) => labelOf(row.riskClassification) },
    { field: 'openedAt', headerName: 'Opened', width: 180, valueGetter: (_value, row) => formatWhen(row.openedAt) },
  ]

  return (
    <>
      <PageHeader
        title="Compliance"
        description="Alerts and cases are the records returned by the compliance service. Counts are those list totals. This screen does not add them up."
        actions={
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
            {QUEUE.map((item) => (
              <Button key={item.to} component={RouterLink} to={item.to} variant="outlined">
                {item.label}
              </Button>
            ))}
          </Stack>
        }
      />
      <Stack spacing={3}>
        <QueryState
          isLoading={alerts.isLoading || cases.isLoading}
          error={alerts.error ?? cases.error}
          onRetry={() => {
            void alerts.refetch()
            void cases.refetch()
          }}
          loadingLabel="Loading the compliance dashboard"
          title="The compliance dashboard could not be loaded"
        >
          <FactList
            group="compliance-dashboard"
            figures={[
              { label: 'Alerts', value: countText(alerts.data?.total) },
              { label: 'Cases', value: countText(cases.data?.total) },
            ]}
          />
        </QueryState>
        <DataTable
          label="Recent compliance alerts"
          rows={alertRows}
          columns={alertColumns}
          rowCount={alerts.data?.total ?? 0}
          page={0}
          pageSize={10}
          onPageChange={() => undefined}
          loading={alerts.isLoading}
          error={alerts.error ? formErrorMessage(alerts.error, 'The alerts could not be loaded') : null}
          onRetry={() => void alerts.refetch()}
        />
        <DataTable
          label="Recent compliance cases"
          rows={caseRows}
          columns={caseColumns}
          rowCount={cases.data?.total ?? 0}
          page={0}
          pageSize={10}
          onPageChange={() => undefined}
          loading={cases.isLoading}
          error={cases.error ? formErrorMessage(cases.error, 'The cases could not be loaded') : null}
          onRetry={() => void cases.refetch()}
        />
      </Stack>
    </>
  )
}
