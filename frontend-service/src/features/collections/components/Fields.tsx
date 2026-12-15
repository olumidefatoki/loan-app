import { MenuItem, TextField } from '@mui/material'
import { Controller, type Control, type FieldValues, type Path } from 'react-hook-form'

type CollectionTextFieldProps<T extends FieldValues> = {
  name: Path<T>
  control: Control<T>
  label: string
  type?: string
  helperText?: string
  multiline?: boolean
}

export function CollectionTextField<T extends FieldValues>({
  name,
  control,
  label,
  type = 'text',
  helperText,
  multiline = false,
}: CollectionTextFieldProps<T>) {
  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState }) => (
        <TextField
          {...field}
          label={label}
          type={type}
          fullWidth
          multiline={multiline}
          minRows={multiline ? 3 : undefined}
          error={Boolean(fieldState.error)}
          helperText={fieldState.error?.message ?? helperText}
          slotProps={{ inputLabel: type === 'date' ? { shrink: true } : undefined }}
        />
      )}
    />
  )
}

type Option = {
  value: string
  label: string
}

type CollectionSelectProps<T extends FieldValues> = {
  name: Path<T>
  control: Control<T>
  label: string
  options: readonly Option[]
  helperText?: string
  allowEmpty?: boolean
  emptyLabel?: string
}

export function CollectionSelect<T extends FieldValues>({
  name,
  control,
  label,
  options,
  helperText,
  allowEmpty = false,
  emptyLabel = 'Not specified',
}: CollectionSelectProps<T>) {
  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState }) => (
        <TextField
          {...field}
          select
          label={label}
          fullWidth
          error={Boolean(fieldState.error)}
          helperText={fieldState.error?.message ?? helperText}
        >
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
