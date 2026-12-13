import { Checkbox, FormControlLabel, FormHelperText, Stack } from '@mui/material'
import { Controller, type Control, type FieldValues, type Path } from 'react-hook-form'

type ConsentFieldsProps<T extends FieldValues> = {
  control: Control<T>
  dataProcessing: Path<T>
  identityVerification: Path<T>
}

export function ConsentFields<T extends FieldValues>({
  control,
  dataProcessing,
  identityVerification,
}: ConsentFieldsProps<T>) {
  return (
    <Stack>
      <Controller
        name={dataProcessing}
        control={control}
        render={({ field, fieldState }) => (
          <>
            <FormControlLabel
              control={<Checkbox checked={Boolean(field.value)} onChange={(_event, checked) => field.onChange(checked)} />}
              label="The customer consents to data processing"
            />
            {fieldState.error ? <FormHelperText error>{fieldState.error.message}</FormHelperText> : null}
          </>
        )}
      />
      <Controller
        name={identityVerification}
        control={control}
        render={({ field, fieldState }) => (
          <>
            <FormControlLabel
              control={<Checkbox checked={Boolean(field.value)} onChange={(_event, checked) => field.onChange(checked)} />}
              label="The customer consents to identity verification"
            />
            {fieldState.error ? <FormHelperText error>{fieldState.error.message}</FormHelperText> : null}
          </>
        )}
      />
    </Stack>
  )
}
