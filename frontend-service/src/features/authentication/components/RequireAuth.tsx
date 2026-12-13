import { Navigate, Outlet, useLocation } from 'react-router'
import { LoadingState } from '../../../components/feedback/LoadingState'
import { peekSessionEnd } from '../../../store/sessionStore'
import type { PrincipalType } from '../../../types/auth'
import { useAuth } from '../hooks/useAuth'

type RequireAuthProps = {
  principal: PrincipalType
}

export function RequireAuth({ principal }: RequireAuthProps) {
  const { status, user } = useAuth()
  const location = useLocation()
  if (status === 'unknown') {
    return <LoadingState label="Checking your session" />
  }
  if (!user || user.principalType !== principal) {
    if (user?.principalType === 'CUSTOMER') {
      return <Navigate to="/customer" replace />
    }
    if (user?.principalType === 'STAFF') {
      return <Navigate to="/staff" replace />
    }
    const end = peekSessionEnd()
    if (end?.reason === 'expired') {
      return <Navigate to="/session-expired" replace state={{ principal: end.principal ?? principal }} />
    }
    const login = principal === 'CUSTOMER' ? '/customer/login' : '/staff/login'
    return <Navigate to={login} replace state={{ from: location.pathname }} />
  }
  return <Outlet />
}
