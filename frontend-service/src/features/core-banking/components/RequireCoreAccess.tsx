import type { ReactNode } from 'react'
import { ErrorState } from '../../../components/feedback/ErrorState'
import { LoadingState } from '../../../components/feedback/LoadingState'
import { useAuth } from '../../authentication/hooks/useAuth'
import { canOpenCoreBanking } from '../access'

export function RequireCoreAccess({ children }: { children: ReactNode }) {
  const { status, user } = useAuth()
  if (status === 'unknown') {
    return <LoadingState label="Checking your access" />
  }
  if (!canOpenCoreBanking(user?.permissions)) {
    return (
      <ErrorState
        title="You do not have access"
        message="Core banking needs integration view, report view, or system configuration. The bank API still decides each instruction."
      />
    )
  }
  return children
}
