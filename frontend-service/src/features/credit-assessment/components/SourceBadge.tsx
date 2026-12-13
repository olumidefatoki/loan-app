import { Chip } from '@mui/material'

type SourceBadgeProps = {
  source: 'automated' | 'analyst'
}

export function SourceBadge({ source }: SourceBadgeProps) {
  if (source === 'automated') {
    return <Chip size="small" color="info" label="Automated result" />
  }
  return <Chip size="small" color="secondary" label="Analyst decision" />
}
