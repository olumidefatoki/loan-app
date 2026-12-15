import type { ReactNode } from 'react'
import { ErrorState } from '../../../components/feedback/ErrorState'
import { LoadingState } from '../../../components/feedback/LoadingState'
import { useAuth } from '../../authentication/hooks/useAuth'
import { canReadServicing } from '../access'

type RequireServicingAccessProps = {
  children: ReactNode
}

export function RequireServicingAccess({ children }: RequireServicingAccessProps) {
  const { status, user } = useAuth()
  if (status === 'unknown') {
    return <LoadingState label="Checking your access" />
  }
  if (!canReadServicing(user?.permissions)) {
    return (
      <ErrorState
        title="You do not have access"
        message="Your role does not include loan servicing. The bank API still decides what you can open."
      />
    )
  }
  return children
}
