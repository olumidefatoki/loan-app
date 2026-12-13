import VisibilityOffOutlinedIcon from '@mui/icons-material/VisibilityOffOutlined'
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined'
import { IconButton, InputAdornment, Stack, TextField } from '@mui/material'
import { useState } from 'react'
import { Controller, type Control, type FieldValues, type Path } from 'react-hook-form'
import { PasswordStrength } from './PasswordStrength'

type PasswordFieldProps<T extends FieldValues> = {
  name: Path<T>
  control: Control<T>
  label: string
  autoComplete: string
  showStrength?: boolean
}

export function PasswordField<T extends FieldValues>({
  name,
  control,
  label,
  autoComplete,
  showStrength = false,
}: PasswordFieldProps<T>) {
  const [visible, setVisible] = useState(false)
  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState }) => (
        <Stack spacing={1}>
          <TextField
            {...field}
            label={label}
            type={visible ? 'text' : 'password'}
            autoComplete={autoComplete}
            error={Boolean(fieldState.error)}
            helperText={fieldState.error?.message}
            slotProps={{
              input: {
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton
                      aria-label={visible ? `Hide ${label}` : `Show ${label}`}
                      onClick={() => setVisible((current) => !current)}
                      edge="end"
                    >
                      {visible ? <VisibilityOffOutlinedIcon /> : <VisibilityOutlinedIcon />}
                    </IconButton>
                  </InputAdornment>
                ),
              },
            }}
          />
          {showStrength ? <PasswordStrength password={String(field.value ?? '')} /> : null}
        </Stack>
      )}
    />
  )
}
