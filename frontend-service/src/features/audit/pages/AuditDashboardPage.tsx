import { Alert, Button, Stack } from '@mui/material'
import { useQuery } from '@tanstack/react-query'
import type { GridColDef } from '@mui/x-data-grid'
import { Link as RouterLink } from 'react-router'
import { PageHeader } from '../../../components/navigation/PageHeader'
import { DataTable } from '../../../components/tables/DataTable'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { formErrorMessage } from '../../../utils/forms'
import { formatWhen, textOr } from '../../loan-servicing/display'
import { auditEventPath, auditHome } from '../access'
import { FactList } from '../components/FactList'
import { QueryState } from '../components/QueryState'
import { labelOf } from '../labels'
import { listAuditEvents } from '../services/auditApi'
import type { AuditEvent } from '../types'

const LINKS = [
  { to: `${auditHome()}/events`, label: 'All events' },
  { to: `${auditHome()}/users`, label: 'User activity' },
  { to: `${auditHome()}/financial`, label: 'Financial actions' },
  { to: `${auditHome()}/approvals`, label: 'Approval history' },
  { to: `${auditHome()}/configuration`, label: 'Configuration changes' },
]

export function AuditDashboardPage() {
  useDocumentTitle('Audit')
  const events = useQuery({ queryKey: ['audit-events', 'dashboard'], queryFn: () => listAuditEvents({ page: 0, size: 10 }) })
  const rows = events.data?.items ?? []
  const columns: GridColDef<AuditEvent>[] = [
    {
      field: 'action',
      headerName: 'Event',
      flex: 1,
      minWidth: 180,
      renderCell: (cell) => <RouterLink to={auditEventPath(cell.row.id)}>{labelOf(cell.row.action)}</RouterLink>,
    },
    { field: 'module', headerName: 'Module', width: 180, valueGetter: (_value, row) => labelOf(row.module) },
    { field: 'actor', headerName: 'Actor', width: 180, valueGetter: (_value, row) => textOr(row.actor) },
    { field: 'outcome', headerName: 'Outcome', width: 140, valueGetter: (_value, row) => labelOf(row.outcome) },
    { field: 'occurredAt', headerName: 'When', width: 190, valueGetter: (_value, row) => formatWhen(row.occurredAt) },
  ]

  return (
    <>
      <PageHeader
        title="Audit"
        description="Audit records are append-only. This screen does not edit or delete them. The hash-chain result is the value returned by the audit service."
        actions={
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} useFlexGap sx={{ flexWrap: 'wrap' }}>
            {LINKS.map((item) => (
              <Button key={item.to} component={RouterLink} to={item.to} variant="outlined">
                {item.label}
              </Button>
            ))}
          </Stack>
        }
      />
      <Stack spacing={2}>
        <QueryState
          isLoading={events.isLoading}
          error={events.error}
          onRetry={() => void events.refetch()}
          loadingLabel="Loading the audit log"
          title="The audit log could not be loaded"
        >
          {events.data?.chainIntact === false ? (
            <Alert severity="warning">The audit service reported that the hash chain is not intact.</Alert>
          ) : null}
          <FactList
            group="audit-dashboard"
            figures={[
              { label: 'Audit events', value: events.data ? new Intl.NumberFormat('en-NG').format(events.data.total) : 'Not supplied' },
              { label: 'Hash chain', value: events.data?.chainIntact == null ? 'Not supplied' : events.data.chainIntact ? 'Intact' : 'Not intact' },
            ]}
          />
        </QueryState>
        <DataTable
          label="Recent audit events"
          rows={rows}
          columns={columns}
          rowCount={events.data?.total ?? 0}
          page={0}
          pageSize={10}
          onPageChange={() => undefined}
          loading={events.isLoading}
          error={events.error ? formErrorMessage(events.error, 'The audit events could not be loaded') : null}
          onRetry={() => void events.refetch()}
        />
      </Stack>
    </>
  )
}
