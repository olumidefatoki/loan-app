import { MenuItem, TextField } from '@mui/material'
import { Controller, type Control, type FieldValues, type Path } from 'react-hook-form'

type TextProps<T extends FieldValues> = {
  name: Path<T>
  control: Control<T>
  label: string
  helperText?: string
  multiline?: boolean
}

export function ComplianceTextField<T extends FieldValues>({ name, control, label, helperText, multiline = false }: TextProps<T>) {
  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState }) => (
        <TextField
          {...field}
          label={label}
          fullWidth
          multiline={multiline}
          minRows={multiline ? 3 : undefined}
          error={Boolean(fieldState.error)}
          helperText={fieldState.error?.message ?? helperText}
        />
      )}
    />
  )
}

type Option = {
  value: string
  label: string
}

type SelectProps<T extends FieldValues> = {
  name: Path<T>
  control: Control<T>
  label: string
  options: readonly Option[]
  helperText?: string
  allowEmpty?: boolean
  emptyLabel?: string
}

export function ComplianceSelect<T extends FieldValues>({
  name,
  control,
  label,
  options,
  helperText,
  allowEmpty = false,
  emptyLabel = 'Not specified',
}: SelectProps<T>) {
  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState }) => (
        <TextField {...field} select label={label} fullWidth error={Boolean(fieldState.error)} helperText={fieldState.error?.message ?? helperText}>
          {allowEmpty ? <MenuItem value="">{emptyLabel}</MenuItem> : null}
          {options.map((option) => (
            <MenuItem key={option.value} value={option.value}>
              {option.label}
            </MenuItem>
          ))}
        </TextField>
      )}
    />
  )
}
