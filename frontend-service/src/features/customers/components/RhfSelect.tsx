import { MenuItem, TextField } from '@mui/material'
import { Controller, type Control, type FieldValues, type Path } from 'react-hook-form'

type Option = {
  value: string
  label: string
}

type RhfSelectProps<T extends FieldValues> = {
  name: Path<T>
  control: Control<T>
  label: string
  options: readonly Option[]
  disabled?: boolean
  helperText?: string
}

export function RhfSelect<T extends FieldValues>({
  name,
  control,
  label,
  options,
  disabled = false,
  helperText,
}: RhfSelectProps<T>) {
  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState }) => (
        <TextField
          {...field}
          select
          label={label}
          disabled={disabled}
          error={Boolean(fieldState.error)}
          helperText={fieldState.error?.message ?? helperText}
        >
          {options.map((option) => (
            <MenuItem key={option.value || 'empty'} value={option.value}>
              {option.label}
            </MenuItem>
          ))}
        </TextField>
      )}
    />
  )
}
