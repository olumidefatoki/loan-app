import { Button, Stack } from '@mui/material'
import type { ReactNode } from 'react'

type FormActionsProps = {
  submitLabel: string
  loading?: boolean
  onCancel?: () => void
  cancelLabel?: string
  extra?: ReactNode
}

export function FormActions({
  submitLabel,
  loading = false,
  onCancel,
  cancelLabel = 'Cancel',
  extra,
}: FormActionsProps) {
  return (
    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ justifyContent: 'flex-end' }}>
      {extra}
      {onCancel ? (
        <Button type="button" variant="text" onClick={onCancel} disabled={loading}>
          {cancelLabel}
        </Button>
      ) : null}
      <Button type="submit" variant="contained" disabled={loading}>
        {loading ? 'Please wait…' : submitLabel}
      </Button>
    </Stack>
  )
}
