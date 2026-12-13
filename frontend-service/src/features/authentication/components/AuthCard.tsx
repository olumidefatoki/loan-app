import { Stack, Typography } from '@mui/material'
import type { ReactNode } from 'react'

type AuthCardProps = {
  title: string
  subtitle?: string
  children: ReactNode
}

export function AuthCard({ title, subtitle, children }: AuthCardProps) {
  return (
    <Stack component="section" spacing={3}>
      <Stack spacing={1}>
        <Typography variant="h2" component="h1">
          {title}
        </Typography>
        {subtitle ? <Typography color="text.secondary">{subtitle}</Typography> : null}
      </Stack>
      {children}
    </Stack>
  )
}
