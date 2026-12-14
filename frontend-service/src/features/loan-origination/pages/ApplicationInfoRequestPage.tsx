import { zodResolver } from '@hookform/resolvers/zod'
import { Alert, Stack, TextField, Typography } from '@mui/material'
import { useQuery } from '@tanstack/react-query'
import { useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link as RouterLink } from 'react-router'
import { FormActions } from '../../../components/forms/FormActions'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { whenLabel } from '../../loan-products/display'
import { useAuth } from '../../authentication/hooks/useAuth'
import { applicationErrorText } from '../formErrors'
import { useApplicationWorkspace } from '../hooks'
import { informationRequestSchema, type InformationRequestFormValues } from '../schemas'
import { getApplicationHistory, requestAdditionalInformation } from '../services'
import { applicationPath, canRequestInformation, createSubmissionGuard } from '../workflow'

export function ApplicationInfoRequestPage() {
  useDocumentTitle('Additional information request')
  const { user } = useAuth()
  const { portal, application, editable, refresh } = useApplicationWorkspace()
  const [banner, setBanner] = useState<string | null>(null)
  const [done, setDone] = useState(false)
  const guard = useRef(createSubmissionGuard())
  const historyQuery = useQuery({
    queryKey: ['loan-application-history', application.id],
    queryFn: () => getApplicationHistory(application.id ?? ''),
    enabled: Boolean(application.id),
  })
  const requests = (historyQuery.data?.statuses ?? []).filter((change) => change.toStatus === 'DOCUMENTS_PENDING')
  const form = useForm<InformationRequestFormValues>({
    resolver: zodResolver(informationRequestSchema),
    defaultValues: { reason: '' },
  })
  const staffCanAsk = portal === 'STAFF' && canRequestInformation(user?.permissions)

  async function onSubmit(values: InformationRequestFormValues) {
    if (!application.id || !guard.current.tryBegin()) {
      return
    }
    setBanner(null)
    try {
      await requestAdditionalInformation(application.id, values.reason)
      setDone(true)
      refresh()
    } catch (error) {
      guard.current.release()
      setBanner(applicationErrorText(error, 'The bank did not accept this request.'))
    }
  }

  return (
    <Stack spacing={2}>
      <Typography color="text.secondary">
        Asking for more information returns the application only when the bank allows that step. The reason is stored with the application.
      </Typography>
      {application.correctionOpen ? (
        <Alert severity="info">
          More information has been requested. {application.decisionReason}{' '}
          {editable ? <RouterLink to={applicationPath(portal, application.id ?? '', 'edit')}>Update the application</RouterLink> : null}
        </Alert>
      ) : (
        <Alert severity="info">There is no open request for more information.</Alert>
      )}
      {requests.length > 0 ? (
        <Stack component="ul" spacing={1} sx={{ m: 0, pl: 2.5 }}>
          {requests.map((request, index) => (
            <Typography component="li" key={request.id ?? `${request.occurredAt ?? 'request'}-${index}`}>
              {request.reason || 'Documents requested'} · {whenLabel(request.occurredAt)}
            </Typography>
          ))}
        </Stack>
      ) : null}
      {banner ? <Alert severity="error">{banner}</Alert> : null}
      {done ? <Alert severity="success">The request was sent. The application status is now the status returned by the bank.</Alert> : null}
      {staffCanAsk && !done ? (
        <Stack component="form" spacing={2} onSubmit={form.handleSubmit(onSubmit)} noValidate>
          <TextField
            label="What is needed"
            multiline
            minRows={3}
            {...form.register('reason')}
            error={Boolean(form.formState.errors.reason)}
            helperText={form.formState.errors.reason?.message ?? 'Up to 500 characters.'}
          />
          <FormActions submitLabel="Request information" loading={form.formState.isSubmitting} />
        </Stack>
      ) : null}
    </Stack>
  )
}
