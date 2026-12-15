import type { ReactNode } from 'react'
import { ErrorState } from '../../../components/feedback/ErrorState'
import { LoadingState } from '../../../components/feedback/LoadingState'
import { useAuth } from '../../authentication/hooks/useAuth'
import { canViewAudit } from '../access'

export function RequireAuditAccess({ children }: { children: ReactNode }) {
  const { status, user } = useAuth()
  if (status === 'unknown') {
    return <LoadingState label="Checking your access" />
  }
  if (!canViewAudit(user?.permissions)) {
    return (
      <ErrorState
        title="You do not have access"
        message="Your role does not include audit records. The bank API still decides which events you can open."
      />
    )
  }
  return children
}
