import { Alert, MenuItem, Stack, TextField } from '@mui/material'
import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { FormActions } from '../../../components/forms/FormActions'
import { FormSection } from '../../../components/forms/FormSection'
import { RhfTextField } from '../../../components/forms/RhfTextField'
import { DECISION_LABELS } from '../display'
import { decisionSchema, type DecisionFormValues } from '../schemas'
import type { DecisionAction } from '../workflow'

type DecisionFormProps = {
  actions: DecisionAction[]
  blockedReason: string | null
  notice?: string | null
  submitting: boolean
  error: string | null
  success: string | null
  onSubmit: (values: DecisionFormValues) => Promise<void>
}

export function DecisionForm({ actions, blockedReason, notice, submitting, error, success, onSubmit }: DecisionFormProps) {
  const form = useForm<DecisionFormValues>({
    resolver: zodResolver(decisionSchema),
    defaultValues: { action: actions[0] ?? '', reason: '', delegateUserId: '' },
  })
  const action = form.watch('action')

  useEffect(() => {
    const current = form.getValues('action')
    if (actions.length > 0 && !actions.some((item) => item === current)) {
      form.setValue('action', actions[0] ?? '')
    }
  }, [actions, form])

  if (actions.length === 0) {
    return <Alert severity="info">{blockedReason ?? 'No approval action is available.'}</Alert>
  }

  return (
    <FormSection
      title="Decision"
      description="A comment is required. The approval service stores it with the decision and rejects the request when this record has changed."
    >
      <Stack component="form" spacing={2} onSubmit={form.handleSubmit(onSubmit)} noValidate>
        {notice ? <Alert severity="info">{notice}</Alert> : null}
        {error ? <Alert severity="error">{error}</Alert> : null}
        {success ? <Alert severity="success">{success}</Alert> : null}
        <Controller
          name="action"
          control={form.control}
          render={({ field, fieldState }) => (
            <TextField
              {...field}
              select
              label="Decision"
              error={Boolean(fieldState.error)}
              helperText={fieldState.error?.message}
            >
              {actions.map((item) => (
                <MenuItem key={item} value={item}>
                  {DECISION_LABELS[item]}
                </MenuItem>
              ))}
            </TextField>
          )}
        />
        {action === 'delegate' ? <RhfTextField name="delegateUserId" control={form.control} label="Approver user id" /> : null}
        <RhfTextField name="reason" control={form.control} label="Comment" />
        <FormActions submitLabel="Submit decision" loading={submitting} />
      </Stack>
    </FormSection>
  )
}
