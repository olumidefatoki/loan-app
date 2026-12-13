import { Chip } from '@mui/material'
import { STAGE_LABEL, type OnboardingStage } from '../workflow'

const TONE: Record<OnboardingStage, 'default' | 'success' | 'warning' | 'error' | 'info'> = {
  DRAFT: 'default',
  SUBMITTED: 'info',
  VERIFICATION_PENDING: 'warning',
  INFORMATION_REQUESTED: 'warning',
  APPROVED: 'success',
  REJECTED: 'error',
}

export function StageChip({ stage }: { stage: OnboardingStage }) {
  return <Chip size="small" label={STAGE_LABEL[stage]} color={TONE[stage]} variant={TONE[stage] === 'default' ? 'outlined' : 'filled'} />
}
