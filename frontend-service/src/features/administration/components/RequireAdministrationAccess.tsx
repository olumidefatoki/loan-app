import type { ReactNode } from 'react'
import { ErrorState } from '../../../components/feedback/ErrorState'
import { LoadingState } from '../../../components/feedback/LoadingState'
import { useAuth } from '../../authentication/hooks/useAuth'
import { canEnterAdministration } from '../access'

export function RequireAdministrationAccess({ children }: { children: ReactNode }) {
  const { status, user } = useAuth()
  if (status === 'unknown') {
    return <LoadingState label="Checking your access" />
  }
  if (!canEnterAdministration(user?.permissions)) {
    return (
      <ErrorState
        title="You do not have access"
        message="Your role does not include system administration. The bank API still decides which settings you can change."
      />
    )
  }
  return children
}

export function AccessNotice({ message }: { message: string }) {
  return <ErrorState title="You do not have access" message={message} />
}
