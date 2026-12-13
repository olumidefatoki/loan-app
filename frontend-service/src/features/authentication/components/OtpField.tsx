import { TextField } from '@mui/material'
import { Controller, type Control, type FieldValues, type Path } from 'react-hook-form'

type OtpFieldProps<T extends FieldValues> = {
  name: Path<T>
  control: Control<T>
  label: string
  maxLength: number
}

export function OtpField<T extends FieldValues>({ name, control, label, maxLength }: OtpFieldProps<T>) {
  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState }) => (
        <TextField
          {...field}
          label={label}
          autoComplete="one-time-code"
          error={Boolean(fieldState.error)}
          helperText={fieldState.error?.message}
          slotProps={{
            htmlInput: {
              inputMode: 'numeric',
              maxLength,
              pattern: '[0-9]*',
              style: { letterSpacing: '0.3em', fontVariantNumeric: 'tabular-nums' },
            },
          }}
        />
      )}
    />
  )
}
