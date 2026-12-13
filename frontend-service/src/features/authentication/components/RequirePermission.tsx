import type { ReactNode } from 'react'
import { ErrorState } from '../../../components/feedback/ErrorState'
import { LoadingState } from '../../../components/feedback/LoadingState'
import { hasPermission } from '../../../utils/permissions'
import { useAuth } from '../hooks/useAuth'

type RequirePermissionProps = {
  permission: string
  children: ReactNode
}

export function RequirePermission({ permission, children }: RequirePermissionProps) {
  const { status, user } = useAuth()
  if (status === 'unknown') {
    return <LoadingState label="Checking your access" />
  }
  if (!hasPermission(user?.permissions, permission)) {
    return (
      <ErrorState
        title="You do not have access"
        message="Your role does not include this action. The bank's API still decides what you can open."
      />
    )
  }
  return children
}
