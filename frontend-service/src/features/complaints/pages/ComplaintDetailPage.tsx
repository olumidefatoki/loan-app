import { Alert, MenuItem, Stack, TextField, Typography } from '@mui/material'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { useParams } from 'react-router'
import { FactList } from '../../../components/data/FactList'
import { QueryState } from '../../../components/feedback/QueryState'
import { StatusChip } from '../../../components/feedback/StatusChip'
import { FormActions } from '../../../components/forms/FormActions'
import { PageHeader } from '../../../components/navigation/PageHeader'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { applyApiFieldErrors, formErrorMessage } from '../../../utils/forms'
import { redactLongNumbers } from '../../../utils/sensitive'
import { formatWhen, textOr } from '../../loan-servicing/display'
import { useAuth } from '../../authentication/hooks/useAuth'
import { canManageComplaints, complaintsHome, OPEN_COMPLAINT_STATUSES } from '../access'
import { labelOf } from '../labels'
import { complaintActivitySchema, type ComplaintActivityValues } from '../schemas'
import { addComplaintActivity, getComplaint } from '../services/complaintApi'

const STAFF_DEFAULT: ComplaintActivityValues = { activityType: 'COMMENT', note: '', assigneeId: '' }

function isOpen(status: string | null): boolean {
  return OPEN_COMPLAINT_STATUSES.some((item) => item === status)
}

function shown(value: string | null | undefined): string {
  return redactLongNumbers(textOr(value))
}

export function ComplaintDetailPage({ portal }: { portal: 'STAFF' | 'CUSTOMER' }) {
  const { complaintId = '' } = useParams()
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const manage = portal === 'STAFF' && canManageComplaints(user?.permissions)
  const [notice, setNotice] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const detail = useQuery({
    queryKey: ['complaint', complaintId],
    queryFn: () => getComplaint(complaintId),
    enabled: complaintId.length > 0,
  })
  const complaint = detail.data?.complaint
  useDocumentTitle(complaint?.reference ? `Complaint ${complaint.reference}` : 'Complaint')
  const form = useForm<ComplaintActivityValues>({
    resolver: zodResolver(complaintActivitySchema),
    defaultValues: portal === 'CUSTOMER' ? { activityType: 'COMMENT', note: '', assigneeId: '' } : STAFF_DEFAULT,
  })
  const [activityType, setActivityType] = useState<ComplaintActivityValues['activityType']>('COMMENT')
  const mutation = useMutation({
    mutationFn: (values: ComplaintActivityValues) => {
      if (portal === 'CUSTOMER') {
        return addComplaintActivity(complaintId, { note: values.note.trim(), activityType: 'CUSTOMER_RESPONSE' })
      }
      return addComplaintActivity(complaintId, {
        activityType: values.activityType,
        note: values.note.trim(),
        assigneeId: values.activityType === 'ASSIGNMENT' ? values.assigneeId.trim() : undefined,
      })
    },
    onSuccess: async () => {
      setError(null)
      setNotice('The complaint was updated.')
      setActivityType('COMMENT')
      form.reset(STAFF_DEFAULT)
      await queryClient.invalidateQueries({ queryKey: ['complaint', complaintId] })
      await queryClient.invalidateQueries({ queryKey: ['complaints'] })
    },
    onError: (submitError) => {
      setNotice(null)
      if (!applyApiFieldErrors(submitError, form.setError)) {
        setError(formErrorMessage(submitError, 'The complaint update could not be saved'))
      }
    },
  })
  const open = isOpen(complaint?.status ?? null)
  const canRespond = Boolean(complaint) && open && (portal === 'CUSTOMER' || manage)

  return (
    <QueryState
      isLoading={detail.isLoading}
      error={detail.error}
      onRetry={() => {
        void detail.refetch()
      }}
      loadingLabel="Loading the complaint"
      title="The complaint could not be loaded"
    >
      {complaint ? (
        <>
          <PageHeader
            title={textOr(complaint.reference, 'Complaint')}
            description={shown(complaint.subject)}
            breadcrumbs={[{ label: 'Complaints', to: complaintsHome(portal) }, { label: textOr(complaint.reference, 'Complaint') }]}
            actions={complaint.status ? <StatusChip status={complaint.status} /> : null}
          />
          <Stack spacing={3}>
            <FactList
              group="complaint"
              figures={[
                { label: 'Category', value: labelOf(complaint.category) },
                { label: 'Status', value: labelOf(complaint.status) },
                { label: 'Opened', value: formatWhen(complaint.createdAt) },
                { label: 'SLA due', value: formatWhen(complaint.slaDueAt) },
                { label: 'Escalated', value: formatWhen(complaint.escalatedAt) },
                { label: 'Resolved', value: formatWhen(complaint.resolvedAt) },
                { label: 'Resolution', value: shown(complaint.resolution) },
                { label: 'Assignee', value: textOr(complaint.assigneeId) },
              ]}
            />
            <Stack spacing={1}>
              <Typography variant="h3" component="h2">
                History
              </Typography>
              {(detail.data?.activities ?? []).length === 0 ? <Typography>No responses have been recorded.</Typography> : null}
              {(detail.data?.activities ?? []).map((activity) => (
                <Stack key={activity.id} spacing={0.5}>
                  <Typography sx={{ fontWeight: 600 }}>
                    {labelOf(activity.activityType)} · {textOr(activity.actorName)} · {formatWhen(activity.createdAt)}
                  </Typography>
                  <Typography sx={{ overflowWrap: 'anywhere' }}>{shown(activity.note)}</Typography>
                </Stack>
              ))}
            </Stack>
            {canRespond ? (
              <Stack
                component="form"
                spacing={2}
                sx={{ maxWidth: 720 }}
                onSubmit={form.handleSubmit((values) => {
                  setError(null)
                  mutation.mutate(values)
                })}
              >
                <Typography variant="h3" component="h2">
                  {portal === 'CUSTOMER' ? 'Add a response' : 'Update the complaint'}
                </Typography>
                {notice ? <Alert severity="success">{notice}</Alert> : null}
                {error ? <Alert severity="error">{error}</Alert> : null}
                {portal === 'STAFF' ? (
                  <Controller
                    name="activityType"
                    control={form.control}
                    render={({ field }) => (
                      <TextField
                        {...field}
                        select
                        label="Update"
                        onChange={(event) => {
                          const next = event.target.value as ComplaintActivityValues['activityType']
                          field.onChange(next)
                          setActivityType(next)
                        }}
                      >
                        <MenuItem value="COMMENT">Comment</MenuItem>
                        <MenuItem value="ASSIGNMENT">Assign</MenuItem>
                        <MenuItem value="ESCALATION">Escalate</MenuItem>
                        <MenuItem value="RESOLUTION">Resolve</MenuItem>
                      </TextField>
                    )}
                  />
                ) : null}
                {portal === 'STAFF' && activityType === 'ASSIGNMENT' ? (
                  <Controller
                    name="assigneeId"
                    control={form.control}
                    render={({ field, fieldState }) => (
                      <TextField
                        {...field}
                        label="Assignee user id"
                        error={Boolean(fieldState.error)}
                        helperText={fieldState.error?.message ?? 'An active staff user with complaint management.'}
                      />
                    )}
                  />
                ) : null}
                <Controller
                  name="note"
                  control={form.control}
                  render={({ field, fieldState }) => (
                    <TextField
                      {...field}
                      label="Note"
                      multiline
                      minRows={3}
                      error={Boolean(fieldState.error)}
                      helperText={fieldState.error?.message}
                    />
                  )}
                />
                <FormActions
                  submitLabel={portal === 'CUSTOMER' ? 'Send response' : 'Save update'}
                  loading={mutation.isPending}
                />
              </Stack>
            ) : (
              <Alert severity="info">
                {open
                  ? 'Complaint management is required before this complaint can be changed.'
                  : 'This complaint is already resolved, so further updates are refused.'}
              </Alert>
            )}
          </Stack>
        </>
      ) : null}
    </QueryState>
  )
}
