import { zodResolver } from '@hookform/resolvers/zod'
import { Alert, Stack, TextField, Typography } from '@mui/material'
import { useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link as RouterLink } from 'react-router'
import { StatusChip } from '../../../components/feedback/StatusChip'
import { FormActions } from '../../../components/forms/FormActions'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { textOr } from '../../loan-products/display'
import { applicationErrorText } from '../formErrors'
import { useApplicationWorkspace } from '../hooks'
import { withdrawSchema, type WithdrawFormValues } from '../schemas'
import { withdrawApplication } from '../services'
import type { LoanApplication } from '../types'
import { applicationPath, createSubmissionGuard } from '../workflow'

export function ApplicationWithdrawPage() {
  useDocumentTitle('Withdraw application')
  const { portal, application, refresh } = useApplicationWorkspace()
  const [result, setResult] = useState<LoanApplication | null>(null)
  const [banner, setBanner] = useState<string | null>(null)
  const guard = useRef(createSubmissionGuard())
  const form = useForm<WithdrawFormValues>({
    resolver: zodResolver(withdrawSchema),
    defaultValues: { reason: '' },
  })
  const current = result ?? application
  const alreadyWithdrawn = current.status === 'WITHDRAWN'

  async function onSubmit(values: WithdrawFormValues) {
    if (!application.id || !guard.current.tryBegin()) {
      return
    }
    setBanner(null)
    try {
      const saved = await withdrawApplication(application.id, values.reason)
      setResult(saved)
      refresh()
    } catch (error) {
      guard.current.release()
      setBanner(applicationErrorText(error, 'The bank did not accept this withdrawal.'))
    }
  }

  return (
    <Stack spacing={2}>
      <Typography color="text.secondary">
        Only the customer can withdraw an application, and only while the bank still permits it. The request is declined when withdrawal is no longer allowed.
      </Typography>
      {current.status ? <StatusChip status={current.status} /> : null}
      {alreadyWithdrawn ? (
        <Alert severity="info">
          This application was withdrawn. {textOr(current.decisionReason, 'No reason was recorded.')}{' '}
          <RouterLink to={applicationPath(portal, application.id ?? '')}>Back to the application</RouterLink>
        </Alert>
      ) : (
        <Stack component="form" spacing={2} onSubmit={form.handleSubmit(onSubmit)} noValidate>
          {banner ? <Alert severity="error">{banner}</Alert> : null}
          <TextField
            label="Reason for withdrawal"
            multiline
            minRows={3}
            {...form.register('reason')}
            error={Boolean(form.formState.errors.reason)}
            helperText={form.formState.errors.reason?.message ?? 'Up to 500 characters.'}
          />
          <FormActions submitLabel="Withdraw application" loading={form.formState.isSubmitting} />
        </Stack>
      )}
    </Stack>
  )
}
