import type { ReactNode } from 'react'
import { ErrorState } from '../../../components/feedback/ErrorState'
import { LoadingState } from '../../../components/feedback/LoadingState'
import { useAuth } from '../../authentication/hooks/useAuth'
import { canEnterCollections } from '../access'

type RequireCollectionsAccessProps = {
  children: ReactNode
}

export function RequireCollectionsAccess({ children }: RequireCollectionsAccessProps) {
  const { status, user } = useAuth()
  if (status === 'unknown') {
    return <LoadingState label="Checking your access" />
  }
  if (!canEnterCollections(user?.permissions)) {
    return (
      <ErrorState
        title="You do not have access"
        message="Your role does not include collections. The bank API still decides which cases you can open."
      />
    )
  }
  return children
}
