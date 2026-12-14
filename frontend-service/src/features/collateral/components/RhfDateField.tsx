import { TextField } from '@mui/material'
import { Controller, type Control, type FieldValues, type Path } from 'react-hook-form'

type RhfDateFieldProps<T extends FieldValues> = {
  name: Path<T>
  control: Control<T>
  label: string
}

export function RhfDateField<T extends FieldValues>({ name, control, label }: RhfDateFieldProps<T>) {
  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState }) => (
        <TextField
          {...field}
          label={label}
          type="date"
          error={Boolean(fieldState.error)}
          helperText={fieldState.error?.message}
          slotProps={{ inputLabel: { shrink: true } }}
        />
      )}
    />
  )
}
