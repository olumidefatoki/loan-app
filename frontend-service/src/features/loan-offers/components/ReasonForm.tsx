import { TextField } from '@mui/material'
import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm } from 'react-hook-form'
import { FormActions } from '../../../components/forms/FormActions'
import { reasonSchema, type ReasonValues } from '../schemas'

type ReasonFormProps = {
  submitLabel: string
  submitting: boolean
  onSubmit: (reason: string) => Promise<void>
}

export function ReasonForm({ submitLabel, submitting, onSubmit }: ReasonFormProps) {
  const form = useForm<ReasonValues>({
    resolver: zodResolver(reasonSchema),
    defaultValues: { reason: '' },
  })

  return (
    <form
      onSubmit={(event) => {
        void form.handleSubmit(async (values) => {
          await onSubmit(values.reason)
        })(event)
      }}
    >
      <Controller
        name="reason"
        control={form.control}
        render={({ field, fieldState }) => (
          <TextField
            {...field}
            label="Reason"
            multiline
            minRows={3}
            fullWidth
            error={Boolean(fieldState.error)}
            helperText={fieldState.error?.message}
            sx={{ mb: 2 }}
          />
        )}
      />
      <FormActions submitLabel={submitLabel} loading={submitting} />
    </form>
  )
}
