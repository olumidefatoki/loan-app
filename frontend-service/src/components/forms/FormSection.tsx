import { Box, Stack, Typography } from '@mui/material'
import type { ReactNode } from 'react'

type FormSectionProps = {
  title: string
  description?: string
  children: ReactNode
}

export function FormSection({ title, description, children }: FormSectionProps) {
  return (
    <Box component="fieldset" sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 2, p: 2.5, m: 0 }}>
      <Typography component="legend" sx={{ px: 1, fontWeight: 600 }}>
        {title}
      </Typography>
      <Stack spacing={2}>
        {description ? <Typography color="text.secondary">{description}</Typography> : null}
        {children}
      </Stack>
    </Box>
  )
}
