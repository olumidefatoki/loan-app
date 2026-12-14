import type { ReactNode } from 'react'
import { ErrorState } from '../../../components/feedback/ErrorState'
import { LoadingState } from '../../../components/feedback/LoadingState'
import { useAuth } from '../../authentication/hooks/useAuth'
import { canAccessApprovals, canManageMatrix } from '../access'

type RequireApprovalAccessProps = {
  mode?: 'review' | 'manage'
  children: ReactNode
}

export function RequireApprovalAccess({ mode = 'review', children }: RequireApprovalAccessProps) {
  const { status, user } = useAuth()
  if (status === 'unknown') {
    return <LoadingState label="Checking your access" />
  }
  const allowed = mode === 'manage' ? canManageMatrix(user?.permissions) : canAccessApprovals(user?.permissions)
  if (!allowed) {
    return (
      <ErrorState
        title="You do not have access"
        message={
          mode === 'manage'
            ? 'Approval matrices and delegated limits are limited to staff who can manage the approval matrix.'
            : 'Your role does not include loan approval. The approval service still decides what you can open.'
        }
      />
    )
  }
  return children
}
