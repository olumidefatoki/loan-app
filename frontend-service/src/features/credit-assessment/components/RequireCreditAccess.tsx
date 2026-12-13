import type { ReactNode } from 'react'
import { ErrorState } from '../../../components/feedback/ErrorState'
import { LoadingState } from '../../../components/feedback/LoadingState'
import { useAuth } from '../../authentication/hooks/useAuth'
import { hasPermission } from '../../../utils/permissions'

type RequireCreditAccessProps = {
  mode: 'review' | 'manage'
  children: ReactNode
}

export function RequireCreditAccess({ mode, children }: RequireCreditAccessProps) {
  const { status, user } = useAuth()
  if (status === 'unknown') {
    return <LoadingState label="Checking your access" />
  }
  const permissions = user?.permissions
  const allowed =
    mode === 'manage'
      ? hasPermission(permissions, 'CREDIT_POLICY_MANAGE')
      : hasPermission(permissions, 'CREDIT_ASSESSMENT_VIEW') || hasPermission(permissions, 'CREDIT_ASSESSMENT_RUN')
  if (!allowed) {
    return (
      <ErrorState
        title="You do not have access"
        message={
          mode === 'manage'
            ? 'Scoring configuration is limited to staff who can manage credit policy.'
            : 'Your role does not include credit assessment. The bank API still decides what you can open.'
        }
      />
    )
  }
  return children
}
