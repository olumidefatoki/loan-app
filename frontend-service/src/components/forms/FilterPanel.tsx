import { Button, Paper, Stack, Typography } from '@mui/material'
import type { ReactNode } from 'react'

type FilterPanelProps = {
  children: ReactNode
  onApply?: () => void
  onReset?: () => void
}

export function FilterPanel({ children, onApply, onReset }: FilterPanelProps) {
  return (
    <Paper variant="outlined" sx={{ p: 2 }}>
      <Stack spacing={2}>
        <Typography variant="subtitle2" component="h2">
          Filters
        </Typography>
        {children}
        {onApply || onReset ? (
          <Stack direction="row" spacing={1} sx={{ justifyContent: 'flex-end' }}>
            {onReset ? (
              <Button type="button" onClick={onReset}>
                Reset
              </Button>
            ) : null}
            {onApply ? (
              <Button type="button" variant="contained" onClick={onApply}>
                Apply
              </Button>
            ) : null}
          </Stack>
        ) : null}
      </Stack>
    </Paper>
  )
}
