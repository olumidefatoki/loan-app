import { TextField } from '@mui/material'
import { Controller, type Control, type FieldValues, type Path } from 'react-hook-form'

type RhfTextFieldProps<T extends FieldValues> = {
  name: Path<T>
  control: Control<T>
  label: string
  type?: string
  autoComplete?: string
  inputMode?: 'text' | 'numeric' | 'email' | 'tel'
  disabled?: boolean
}

export function RhfTextField<T extends FieldValues>({
  name,
  control,
  label,
  type = 'text',
  autoComplete,
  inputMode,
  disabled = false,
}: RhfTextFieldProps<T>) {
  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState }) => (
        <TextField
          {...field}
          label={label}
          type={type}
          autoComplete={autoComplete}
          disabled={disabled}
          error={Boolean(fieldState.error)}
          helperText={fieldState.error?.message}
          slotProps={{
            htmlInput: { inputMode },
            inputLabel: type === 'date' ? { shrink: true } : undefined,
          }}
        />
      )}
    />
  )
}
