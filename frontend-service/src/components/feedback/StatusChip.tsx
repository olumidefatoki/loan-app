import { Chip } from '@mui/material'

type ChipColor = 'default' | 'success' | 'warning' | 'error' | 'info'

const TONES: Record<string, ChipColor> = {
  ACTIVE: 'success',
  APPROVED: 'success',
  APPROVE: 'success',
  AUTO_APPROVE: 'success',
  ACCEPTED: 'success',
  ISSUED: 'info',
  DECLINED: 'error',
  DISBURSED: 'success',
  POSTED: 'success',
  RECEIVED: 'warning',
  AWAITING_CONFIRMATION: 'warning',
  REVERSAL_PENDING: 'warning',
  REVERSED: 'info',
  PENDING_ACTIVATION: 'warning',
  PARTIAL: 'warning',
  SCHEDULED: 'info',
  PAID: 'success',
  WAIVED: 'default',
  VERIFIED: 'success',
  PASSED: 'success',
  CLEAR: 'success',
  RELEASED: 'info',
  ENCUMBERED: 'warning',
  NOT_REQUIRED: 'default',
  COMPLETED: 'success',
  CLOSED: 'default',
  OPEN: 'info',
  REQUESTED: 'warning',
  ASSIGNED: 'info',
  IN_PROGRESS: 'info',
  ESCALATED: 'warning',
  BROKEN: 'error',
  KEPT: 'success',
  CONFIRMED: 'success',
  UNCOLLECTIBLE: 'error',
  RECOVERED: 'success',
  PARTIAL_RECOVERY: 'warning',
  RESTRUCTURED: 'info',
  EVALUATED: 'info',
  DRAFT: 'default',
  DOCUMENTS_PENDING: 'warning',
  KYC_PENDING: 'warning',
  UNDER_REVIEW: 'warning',
  CREDIT_ASSESSMENT: 'info',
  OFFER_ISSUED: 'info',
  OFFER_ACCEPTED: 'success',
  PENDING_DISBURSEMENT: 'warning',
  WITHDRAWN: 'default',
  EXPIRED: 'warning',
  DEACTIVATED: 'default',
  SUPERSEDED: 'default',
  RETIRED: 'default',
  NOT_STARTED: 'default',
  INACTIVE: 'default',
  REVIEW: 'warning',
  TIMED_OUT: 'warning',
  INFORMATION_REQUESTED: 'warning',
  ESCALATE: 'warning',
  DELEGATE: 'info',
  RETURN: 'warning',
  EXPIRE: 'default',
  PENDING: 'warning',
  RUNNING: 'info',
  READY: 'success',
  PENDING_APPROVAL: 'warning',
  PENDING_DATA: 'warning',
  PENDING_INFORMATION: 'warning',
  SUSPENDED: 'warning',
  IN_REVIEW: 'warning',
  CLEARED: 'success',
  HIGH: 'error',
  MEDIUM: 'warning',
  LOW: 'success',
  UNASSESSED: 'default',
  UNACCEPTABLE: 'error',
  SUBMITTED: 'warning',
  RETURNED: 'warning',
  REFER: 'warning',
  REFERRED: 'warning',
  REQUEST_INFORMATION: 'warning',
  OVERDUE: 'error',
  REJECTED: 'error',
  REJECT: 'error',
  AUTO_REJECT: 'error',
  COMPLIANCE_HOLD: 'error',
  FAILED: 'error',
  MATCH: 'error',
  BLACKLISTED: 'error',
  DISABLED: 'error',
  LOCKED: 'error',
  CANCELLED: 'error',
  RESOLVED: 'success',
  SUCCESSFUL: 'success',
  INITIATED: 'info',
  UNKNOWN: 'warning',
  RECONCILIATION_REQUIRED: 'error',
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
