import { Alert, Button, MenuItem, Stack, TextField } from '@mui/material'
import { useQuery } from '@tanstack/react-query'
import type { GridColDef, GridPaginationModel } from '@mui/x-data-grid'
import { useState } from 'react'
import { Link as RouterLink } from 'react-router'
import { PageHeader } from '../../../components/navigation/PageHeader'
import { DataTable } from '../../../components/tables/DataTable'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { formErrorMessage } from '../../../utils/forms'
import { formatWhen, textOr } from '../../loan-servicing/display'
import { auditEventPath, auditHome } from '../access'
import { labelOf } from '../labels'
import { listAuditEvents } from '../services/auditApi'
import type { AuditEvent } from '../types'

export type AuditPreset = {
  title: string
  description: string
  module?: string
  entityType?: string
  moduleOptions?: readonly string[]
  entityOptions?: readonly string[]
}

type AppliedFilters = {
  module: string
  action: string
  entityType: string
  entityId: string
}

export function AuditBrowserPage({ preset }: { preset: AuditPreset }) {
  useDocumentTitle(preset.title)
  const initial: AppliedFilters = {
    module: preset.module ?? '',
    action: '',
    entityType: preset.entityType ?? '',
    entityId: '',
  }
  const [draft, setDraft] = useState(initial)
  const [applied, setApplied] = useState(initial)
  const [page, setPage] = useState(0)
  const [pageSize, setPageSize] = useState(25)
  const events = useQuery({
    queryKey: ['audit-events', preset.title, applied, page, pageSize],
    queryFn: () =>
      listAuditEvents({
        page,
        size: pageSize,
        module: applied.module || undefined,
        action: applied.action || undefined,
        entityType: applied.entityType || undefined,
        entityId: applied.entityId || undefined,
      }),
  })
  const rows = events.data?.items ?? []
  const columns: GridColDef<AuditEvent>[] = [
    {
      field: 'action',
      headerName: 'Event',
      flex: 1,
      minWidth: 180,
      renderCell: (cell) => <RouterLink to={auditEventPath(cell.row.id)}>{labelOf(cell.row.action)}</RouterLink>,
    },
    { field: 'module', headerName: 'Module', width: 170, valueGetter: (_value, row) => labelOf(row.module) },
    { field: 'entityType', headerName: 'Record', width: 170, valueGetter: (_value, row) => textOr(row.entityType) },
    { field: 'entityId', headerName: 'Record id', flex: 1, minWidth: 220, valueGetter: (_value, row) => textOr(row.entityId) },
    { field: 'actor', headerName: 'Actor', width: 160, valueGetter: (_value, row) => textOr(row.actor) },
    { field: 'outcome', headerName: 'Outcome', width: 130, valueGetter: (_value, row) => labelOf(row.outcome) },
    { field: 'occurredAt', headerName: 'When', width: 180, valueGetter: (_value, row) => formatWhen(row.occurredAt) },
  ]

  return (
    <>
      <PageHeader
        title={preset.title}
        description={preset.description}
        breadcrumbs={[{ label: 'Audit', to: auditHome() }, { label: preset.title }]}
      />
      <Stack spacing={2}>
        <Alert severity="info">Audit records are read-only. This list cannot edit or delete them.</Alert>
        {events.data?.chainIntact === false ? (
          <Alert severity="warning">The audit service reported that the hash chain is not intact.</Alert>
        ) : null}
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
          {preset.moduleOptions ? (
            <TextField
              select
              label="Module"
              value={draft.module}
              onChange={(event) => setDraft((current) => ({ ...current, module: event.target.value }))}
              sx={{ minWidth: 200 }}
            >
              {preset.moduleOptions.map((item) => (
                <MenuItem key={item} value={item}>
                  {labelOf(item)}
                </MenuItem>
              ))}
            </TextField>
          ) : (
            <TextField
              label="Module"
              value={draft.module}
              onChange={(event) => setDraft((current) => ({ ...current, module: event.target.value }))}
            />
          )}
          <TextField label="Action" value={draft.action} onChange={(event) => setDraft((current) => ({ ...current, action: event.target.value }))} />
          {preset.entityOptions ? (
            <TextField
              select
              label="Record type"
              value={draft.entityType}
              onChange={(event) => setDraft((current) => ({ ...current, entityType: event.target.value }))}
              sx={{ minWidth: 200 }}
            >
              {preset.entityOptions.map((item) => (
                <MenuItem key={item} value={item}>
                  {labelOf(item)}
                </MenuItem>
              ))}
            </TextField>
          ) : (
            <TextField
              label="Record type"
              value={draft.entityType}
              onChange={(event) => setDraft((current) => ({ ...current, entityType: event.target.value }))}
            />
          )}
          <TextField
            label="Record id"
            value={draft.entityId}
            onChange={(event) => setDraft((current) => ({ ...current, entityId: event.target.value }))}
          />
          <Button type="submit" variant="contained" sx={{ alignSelf: 'flex-start' }}>
            Search
          </Button>
        </Stack>
        <DataTable
          label={preset.title}
          rows={rows}
          columns={columns}
          rowCount={events.data?.total ?? 0}
          page={page}
          pageSize={pageSize}
          onPageChange={(model: GridPaginationModel) => {
            setPage(model.page)
            setPageSize(model.pageSize)
          }}
          loading={events.isLoading}
          error={events.error ? formErrorMessage(events.error, 'The audit events could not be loaded') : null}
          onRetry={() => void events.refetch()}
        />
      </Stack>
    </>
  )
}

export function AuditEventsPage() {
  return (
    <AuditBrowserPage
      preset={{
        title: 'Audit events',
        description: 'Search uses the module, action, record type, and record id filters the audit service accepts.',
      }}
    />
  )
}

export function UserActivityPage() {
  return (
    <AuditBrowserPage
      preset={{
        title: 'User activity history',
        description:
          'User activity is the audit trail stored against user, session, role, and permission records. Narrow it with the record id. The audit service does not filter by the person who performed the action.',
        entityType: 'system_user',
        entityOptions: ['system_user', 'user_session', 'role', 'permission'],
      }}
    />
  )
}

export function FinancialHistoryPage() {
  return (
    <AuditBrowserPage
      preset={{
        title: 'Financial action history',
        description: 'Financial actions are audit records in the loan account, disbursement, and loan offer modules.',
        module: 'LOAN_ACCOUNT',
        moduleOptions: ['LOAN_ACCOUNT', 'DISBURSEMENT', 'LOAN_OFFER'],
      }}
    />
  )
}

export function ApprovalHistoryPage() {
  return (
    <AuditBrowserPage
      preset={{
        title: 'Approval history',
        description: 'Approval history is the audit trail for the approval module. Records stay read-only.',
        module: 'APPROVAL',
      }}
    />
  )
}

export function ConfigurationHistoryPage() {
  return (
    <AuditBrowserPage
      preset={{
        title: 'Configuration change history',
        description:
          'Configuration change history is the audit trail for system configuration. Approving a pending change is done in administration, by a different administrator.',
        module: 'SYSTEM_CONFIGURATION',
      }}
    />
  )
}
