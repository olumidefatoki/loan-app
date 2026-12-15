import { Alert, Stack, TextField } from '@mui/material'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { useNavigate } from 'react-router'
import { ConfirmDialog } from '../../../components/feedback/ConfirmDialog'
import { ErrorState } from '../../../components/feedback/ErrorState'
import { FormActions } from '../../../components/forms/FormActions'
import { PageHeader } from '../../../components/navigation/PageHeader'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { applyApiFieldErrors, formErrorMessage } from '../../../utils/forms'
import { useAuth } from '../../authentication/hooks/useAuth'
import { canDisburse, coreHome, transactionPath } from '../access'
import { disbursementSchema, type DisbursementValues } from '../schemas'
import { submitDisbursement } from '../services/coreBankingApi'

const EMPTY: DisbursementValues = { applicationId: '', amount: '', accountId: '' }

export function DisbursementPage() {
  useDocumentTitle('Disburse')
  const { user } = useAuth()
  const navigate = useNavigate()
  const allowed = canDisburse(user?.permissions)
  const [idempotencyKey] = useState(() => crypto.randomUUID())
  const [pending, setPending] = useState<DisbursementValues | null>(null)
  const [error, setError] = useState<string | null>(null)
  const form = useForm<DisbursementValues>({ resolver: zodResolver(disbursementSchema), defaultValues: EMPTY })
  const mutation = useMutation({
    mutationFn: submitDisbursement,
    onSuccess: (transaction) => {
      navigate(transactionPath(transaction.id))
    },
    onError: (submitError) => {
      setPending(null)
      if (!applyApiFieldErrors(submitError, form.setError)) {
        setError(formErrorMessage(submitError, 'The disbursement could not be submitted'))
      }
    },
  })

  if (!allowed) {
    return (
      <ErrorState
        title="You do not have access"
        message="Disbursement needs loan disburse or integration operation. The bank API still refuses an unauthorised instruction."
      />
    )
  }

  return (
    <>
      <PageHeader
        title="Disburse"
        description="Submits one authorised disbursement. The same idempotency key is kept if this attempt fails, so a retry does not create a second instruction."
        breadcrumbs={[{ label: 'Core banking', to: coreHome() }, { label: 'Disburse' }]}
      />
      <Stack
        component="form"
        spacing={2}
        sx={{ maxWidth: 720 }}
        onSubmit={form.handleSubmit((values) => {
          setError(null)
          setPending(values)
        })}
      >
        <Alert severity="warning">
          The loan becomes disbursed only after the adapter confirms the posting. Do not change the idempotency key and submit the same application again.
        </Alert>
        {error ? <Alert severity="error">{error}</Alert> : null}
        <TextField label="Idempotency key" value={idempotencyKey} slotProps={{ htmlInput: { readOnly: true } }} />
        <Controller
          name="applicationId"
          control={form.control}
          render={({ field, fieldState }) => (
            <TextField
              {...field}
              label="Application id"
              error={Boolean(fieldState.error)}
              helperText={fieldState.error?.message ?? 'The loan application waiting for disbursement.'}
            />
          )}
        />
        <Controller
          name="amount"
          control={form.control}
          render={({ field, fieldState }) => (
            <TextField
              {...field}
              label="Amount"
              error={Boolean(fieldState.error)}
              helperText={fieldState.error?.message ?? 'Optional. Leave blank to use the amount on the application.'}
            />
          )}
        />
        <Controller
          name="accountId"
          control={form.control}
          render={({ field, fieldState }) => (
            <TextField
              {...field}
              label="Account id"
              error={Boolean(fieldState.error)}
              helperText={fieldState.error?.message ?? 'Optional. Leave blank to use the verified account on the application.'}
            />
          )}
        />
        <FormActions submitLabel="Review disbursement" loading={mutation.isPending} />
      </Stack>
      <ConfirmDialog
        open={pending != null}
        title="Submit this disbursement"
        description="This records one local instruction and submits it once. A timeout stays unknown until enquiry. It is not retried as a new posting."
        confirmLabel="Submit disbursement"
        loading={mutation.isPending}
        onClose={() => setPending(null)}
        onConfirm={() => {
          if (!pending) {
            return
          }
          const body: { applicationId: string; idempotencyKey: string; amount?: string; accountId?: string } = {
            applicationId: pending.applicationId.trim(),
            idempotencyKey,
          }
          if (pending.amount.trim()) {
            body.amount = pending.amount.trim()
          }
          if (pending.accountId.trim()) {
            body.accountId = pending.accountId.trim()
          }
          mutation.mutate(body)
        }}
      />
    </>
  )
}
