import type { ReactNode } from 'react'
import { ErrorState } from '../../../components/feedback/ErrorState'
import { LoadingState } from '../../../components/feedback/LoadingState'
import { hasPermission } from '../../../utils/permissions'
import { useAuth } from '../../authentication/hooks/useAuth'
import { OFFER_ACCESS } from '../access'

type RequireOfferAccessProps = {
  children: ReactNode
}

export function RequireOfferAccess({ children }: RequireOfferAccessProps) {
  const { status, user } = useAuth()
  if (status === 'unknown') {
    return <LoadingState label="Checking your access" />
  }
  const allowed = OFFER_ACCESS.some((permission) => hasPermission(user?.permissions, permission))
  if (!allowed) {
    return (
      <ErrorState
        title="You do not have access"
        message="Your role does not include loan offers. The bank API still decides what you can open."
      />
    )
  }
  return children
}
