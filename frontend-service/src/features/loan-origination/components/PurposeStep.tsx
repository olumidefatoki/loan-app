import { TextField } from '@mui/material'
import { Controller, useFormContext } from 'react-hook-form'
import type { ApplicationFormValues } from '../types'

export function PurposeStep() {
  const { control } = useFormContext<ApplicationFormValues>()
  return (
    <Controller
      name="purpose"
      control={control}
      render={({ field, fieldState }) => (
        <TextField
          {...field}
          label="Loan purpose"
          multiline
          minRows={4}
          fullWidth
          error={Boolean(fieldState.error)}
          helperText={fieldState.error?.message ?? 'Up to 500 characters.'}
        />
      )}
    />
  )
}
