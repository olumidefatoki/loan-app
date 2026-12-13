import { Alert, Checkbox, FormControlLabel, MenuItem, Stack, TextField } from '@mui/material'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery } from '@tanstack/react-query'
import type { GridColDef, GridPaginationModel } from '@mui/x-data-grid'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link as RouterLink, useNavigate } from 'react-router'
import { DataTable } from '../../../components/tables/DataTable'
import { FilterPanel } from '../../../components/forms/FilterPanel'
import { FormActions } from '../../../components/forms/FormActions'
import { FormSection } from '../../../components/forms/FormSection'
import { RhfTextField } from '../../../components/forms/RhfTextField'
import { StatusChip } from '../../../components/feedback/StatusChip'
import { PageHeader } from '../../../components/navigation/PageHeader'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { applyApiFieldErrors, formErrorMessage } from '../../../utils/forms'
import { useAuth } from '../../authentication/hooks/useAuth'
import { hasPermission } from '../../../utils/permissions'
import { formatWhen, scoreText, textOr } from '../display'
import { openAssessmentSchema, type OpenAssessmentValues } from '../schemas'
import { listAssessmentQueue, openAssessment } from '../services/creditApi'
import type { CreditQueueItem } from '../types'

const DECISIONS = ['AUTO_APPROVE', 'REFER', 'AUTO_REJECT', 'PENDING_DATA', 'COMPLIANCE_HOLD'] as const

type QueueRow = CreditQueueItem & { id: string }

const columns: GridColDef<QueueRow>[] = [
  {
    field: 'reference',
    headerName: 'Reference',
    flex: 1,
    minWidth: 150,
    renderCell: (params) => (
      <RouterLink to={`/staff/credit/assessments/${params.row.id}`}>{textOr(params.row.reference, 'Open')}</RouterLink>
    ),
  },
  { field: 'customerName', headerName: 'Customer', flex: 1, minWidth: 160, valueGetter: (_value, row) => textOr(row.customerName) },
  { field: 'segment', headerName: 'Segment', width: 130, valueGetter: (_value, row) => textOr(row.segment) },
  {
    field: 'status',
    headerName: 'Status',
    width: 160,
    renderCell: (params) => (params.row.status ? <StatusChip status={params.row.status} /> : 'Not supplied'),
  },
  {
    field: 'decision',
    headerName: 'Service decision',
    width: 170,
    renderCell: (params) => (params.row.decision ? <StatusChip status={params.row.decision} /> : 'Not scored'),
  },
  { field: 'score', headerName: 'Score', width: 110, valueGetter: (_value, row) => scoreText(row.score) },
  { field: 'riskCategory', headerName: 'Risk', width: 130, valueGetter: (_value, row) => textOr(row.riskCategory, 'Not classified') },
  { field: 'updatedAt', headerName: 'Updated', width: 190, valueGetter: (_value, row) => formatWhen(row.updatedAt) },
]

export function AssessmentQueuePage() {
  useDocumentTitle('Pending assessments')
  const navigate = useNavigate()
  const { user } = useAuth()
  const canRun = hasPermission(user?.permissions, 'CREDIT_ASSESSMENT_RUN')
  const [decision, setDecision] = useState('')
  const [draftDecision, setDraftDecision] = useState('')
  const [includeUnassigned, setIncludeUnassigned] = useState(true)
  const [draftUnassigned, setDraftUnassigned] = useState(true)
  const [page, setPage] = useState(0)
  const [pageSize, setPageSize] = useState(20)
  const [openError, setOpenError] = useState<string | null>(null)
  const form = useForm<OpenAssessmentValues>({
    resolver: zodResolver(openAssessmentSchema),
    defaultValues: { applicationId: '' },
  })

  const queueQuery = useQuery({
    queryKey: ['credit-queue', decision, includeUnassigned, page, pageSize],
    queryFn: () =>
      listAssessmentQueue({
        decision: decision || undefined,
        includeUnassigned,
        page,
        size: pageSize,
      }),
  })

  const openMutation = useMutation({
    mutationFn: (applicationId: string) => openAssessment(applicationId),
    onSuccess: (assessment) => {
      if (assessment.id) {
        navigate(`/staff/credit/assessments/${assessment.id}`)
      }
    },
  })

  const rows: QueueRow[] = (queueQuery.data?.items ?? []).flatMap((item) => (item.id ? [{ ...item, id: item.id }] : []))

  function onPageChange(model: GridPaginationModel) {
    setPage(model.page)
    setPageSize(model.pageSize)
  }

  async function onOpen(values: OpenAssessmentValues) {
    setOpenError(null)
    try {
      await openMutation.mutateAsync(values.applicationId)
    } catch (error) {
      applyApiFieldErrors(error, form.setError)
      setOpenError(formErrorMessage(error, 'The assessment could not be opened'))
    }
  }

  return (
    <>
      <PageHeader
        title="Pending assessments"
        description="Applications assigned to you, and unassigned work in your branches. The service decision is the automated outcome."
        breadcrumbs={[{ label: 'Credit', to: '/staff/credit' }, { label: 'Pending assessments' }]}
      />
      <Stack spacing={2}>
        <FilterPanel
          onApply={() => {
            setDecision(draftDecision)
            setIncludeUnassigned(draftUnassigned)
            setPage(0)
          }}
          onReset={() => {
            setDraftDecision('')
            setDraftUnassigned(true)
            setDecision('')
            setIncludeUnassigned(true)
            setPage(0)
          }}
        >
          <TextField select label="Service decision" value={draftDecision} onChange={(event) => setDraftDecision(event.target.value)}>
            <MenuItem value="">All decisions</MenuItem>
            {DECISIONS.map((item) => (
              <MenuItem key={item} value={item}>
                {item}
              </MenuItem>
            ))}
          </TextField>
          <FormControlLabel
            control={<Checkbox checked={draftUnassigned} onChange={(event) => setDraftUnassigned(event.target.checked)} />}
            label="Include unassigned assessments"
          />
        </FilterPanel>
        {canRun ? (
          <FormSection title="Open an assessment" description="The credit service snapshots the submitted application. A second open assessment for the same application is rejected.">
            <Stack component="form" spacing={2} onSubmit={form.handleSubmit(onOpen)} noValidate>
              {openError ? <Alert severity="error">{openError}</Alert> : null}
              <RhfTextField name="applicationId" control={form.control} label="Application id" />
              <FormActions submitLabel="Open assessment" loading={form.formState.isSubmitting} />
            </Stack>
          </FormSection>
        ) : null}
        <DataTable
          rows={rows}
          columns={columns}
          rowCount={queueQuery.data?.total ?? 0}
          page={page}
          pageSize={pageSize}
          onPageChange={onPageChange}
          loading={queueQuery.isLoading}
          error={queueQuery.error ? formErrorMessage(queueQuery.error, 'The queue could not be loaded') : null}
          onRetry={() => {
            void queueQuery.refetch()
          }}
          label="Pending credit assessments"
        />
      </Stack>
    </>
  )
}
