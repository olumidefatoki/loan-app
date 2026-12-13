import { Chip } from '@mui/material'

type ChipColor = 'default' | 'success' | 'warning' | 'error' | 'info'

const TONES: Record<string, ChipColor> = {
  ACTIVE: 'success',
  APPROVED: 'success',
  ACCEPTED: 'success',
  DISBURSED: 'success',
  POSTED: 'success',
  VERIFIED: 'success',
  COMPLETED: 'success',
  CLOSED: 'default',
  DRAFT: 'default',
  PENDING: 'warning',
  IN_REVIEW: 'warning',
  SUBMITTED: 'warning',
  RETURNED: 'warning',
  OVERDUE: 'error',
  REJECTED: 'error',
  FAILED: 'error',
  DISABLED: 'error',
  LOCKED: 'error',
  CANCELLED: 'error',
}

function labelFor(status: string): string {
  return status
    .toLowerCase()
    .split('_')
    .map((part) => (part.length > 0 ? part.charAt(0).toUpperCase() + part.slice(1) : part))
    .join(' ')
}

type StatusChipProps = {
  status: string
}

export function StatusChip({ status }: StatusChipProps) {
  const tone = TONES[status] ?? 'default'
  return <Chip size="small" label={labelFor(status)} color={tone} variant={tone === 'default' ? 'outlined' : 'filled'} />
}
