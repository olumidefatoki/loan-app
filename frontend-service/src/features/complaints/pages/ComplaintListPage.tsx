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
import { complaintPath, complaintsHome, COMPLAINT_STATUSES } from '../access'
import { labelOf } from '../labels'
import { listComplaints } from '../services/complaintApi'
import type { Complaint } from '../types'

export function ComplaintListPage({ portal }: { portal: 'STAFF' | 'CUSTOMER' }) {
  useDocumentTitle('Complaints')
  const [status, setStatus] = useState('')
  const [applied, setApplied] = useState('')
  const [page, setPage] = useState(0)
  const [pageSize, setPageSize] = useState(25)
  const complaints = useQuery({
    queryKey: ['complaints', portal, applied, page, pageSize],
    queryFn: () => listComplaints(page, pageSize, applied || undefined),
  })
  const rows = complaints.data?.items ?? []
  const columns: GridColDef<Complaint>[] = [
    {
      field: 'reference',
      headerName: 'Reference',
      width: 160,
      renderCell: (cell) => (
        <RouterLink to={complaintPath(portal, cell.row.id)}>{textOr(cell.row.reference, cell.row.id)}</RouterLink>
      ),
    },
    { field: 'subject', headerName: 'Subject', flex: 1, minWidth: 180, valueGetter: (_value, row) => textOr(row.subject) },
    { field: 'category', headerName: 'Category', width: 140, valueGetter: (_value, row) => labelOf(row.category) },
    {
      field: 'status',
      headerName: 'Status',
      width: 150,
      renderCell: (cell) => (cell.row.status ? <StatusChip status={cell.row.status} /> : textOr(null)),
    },
    { field: 'slaDueAt', headerName: 'SLA due', width: 180, valueGetter: (_value, row) => formatWhen(row.slaDueAt) },
    { field: 'createdAt', headerName: 'Opened', width: 180, valueGetter: (_value, row) => formatWhen(row.createdAt) },
  ]

  return (
    <>
      <PageHeader
        title="Complaints"
        description={
          portal === 'CUSTOMER'
            ? 'These are complaints on your own customer record. Other customers are not listed.'
            : 'The list is limited to complaints your branches allow. Customer isolation is enforced by the complaints service.'
        }
        breadcrumbs={[{ label: 'Complaints' }]}
        actions={
          portal === 'CUSTOMER' ? (
            <Button component={RouterLink} to={`${complaintsHome('CUSTOMER')}/new`} variant="contained">
              New complaint
            </Button>
          ) : null
        }
      />
      <Stack spacing={2}>
        <Alert severity="info">
          {portal === 'CUSTOMER'
            ? 'Submit a complaint from your account. Staff outside your branch cannot be chosen from this screen.'
            : 'Assignment, escalation, and resolution require complaint management. Viewing does not change a complaint.'}
        </Alert>
        <Stack
          component="form"
          direction={{ xs: 'column', sm: 'row' }}
          spacing={1.5}
          onSubmit={(event) => {
            event.preventDefault()
            setPage(0)
            setApplied(status)
          }}
        >
          <TextField select label="Status" value={status} onChange={(event) => setStatus(event.target.value)} sx={{ minWidth: 220 }}>
            <MenuItem value="">Any status</MenuItem>
            {COMPLAINT_STATUSES.map((item) => (
              <MenuItem key={item} value={item}>
                {labelOf(item)}
              </MenuItem>
            ))}
          </TextField>
          <Button type="submit" variant="outlined" sx={{ alignSelf: { sm: 'center' } }}>
            Apply filter
          </Button>
        </Stack>
        <DataTable
          rows={rows}
          columns={columns}
          rowCount={complaints.data?.total ?? 0}
          page={page}
          pageSize={pageSize}
          onPageChange={(model: GridPaginationModel) => {
            setPage(model.page)
            setPageSize(model.pageSize)
          }}
          loading={complaints.isLoading}
          error={complaints.error ? formErrorMessage(complaints.error, 'Complaints could not be loaded') : null}
          onRetry={() => {
            void complaints.refetch()
          }}
          label="Complaints"
        />
      </Stack>
    </>
  )
}
