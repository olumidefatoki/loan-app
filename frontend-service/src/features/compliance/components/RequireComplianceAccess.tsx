import type { ReactNode } from 'react'
import { ErrorState } from '../../../components/feedback/ErrorState'
import { LoadingState } from '../../../components/feedback/LoadingState'
import { useAuth } from '../../authentication/hooks/useAuth'
import { canViewCompliance } from '../access'

type RequireComplianceAccessProps = {
  children: ReactNode
}

export function RequireComplianceAccess({ children }: RequireComplianceAccessProps) {
  const { status, user } = useAuth()
  if (status === 'unknown') {
    return <LoadingState label="Checking your access" />
  }
  if (!canViewCompliance(user?.permissions)) {
    return (
      <ErrorState
        title="You do not have access"
        message="Your role does not include compliance. The bank API still decides which cases you can open."
      />
    )
  }
  return children
}
