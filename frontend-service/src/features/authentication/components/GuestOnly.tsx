import { Navigate, Outlet } from 'react-router'
import { LoadingState } from '../../../components/feedback/LoadingState'
import type { PrincipalType } from '../../../types/auth'
import { useAuth } from '../hooks/useAuth'

type GuestOnlyProps = {
  principal: PrincipalType
}

export function GuestOnly({ principal }: GuestOnlyProps) {
  const { status, user } = useAuth()
  if (status === 'unknown') {
    return <LoadingState label="Checking your session" />
  }
  if (user?.principalType === principal) {
    return <Navigate to={principal === 'CUSTOMER' ? '/customer' : '/staff'} replace />
  }
  return <Outlet />
}
