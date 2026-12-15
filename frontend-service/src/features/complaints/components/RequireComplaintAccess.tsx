import type { ReactNode } from 'react'
import { ErrorState } from '../../../components/feedback/ErrorState'
import { LoadingState } from '../../../components/feedback/LoadingState'
import { useAuth } from '../../authentication/hooks/useAuth'
import { canViewComplaints } from '../access'

export function RequireComplaintAccess({ children }: { children: ReactNode }) {
  const { status, user } = useAuth()
  if (status === 'unknown') {
    return <LoadingState label="Checking your access" />
  }
  if (!canViewComplaints(user?.permissions)) {
    return (
      <ErrorState
        title="You do not have access"
        message="Your role does not include complaints. The bank API still decides which complaints you can open."
      />
    )
  }
  return children
}
