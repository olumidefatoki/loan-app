import type { ReactNode } from 'react'
import { ErrorState } from '../../../components/feedback/ErrorState'
import { LoadingState } from '../../../components/feedback/LoadingState'
import { hasPermission } from '../../../utils/permissions'
import { useAuth } from '../../authentication/hooks/useAuth'

export const COLLATERAL_ACCESS = [
  'COLLATERAL_VIEW',
  'COLLATERAL_MANAGE',
  'COLLATERAL_VERIFY',
  'COLLATERAL_RELEASE',
  'GUARANTOR_VIEW',
  'GUARANTOR_MANAGE',
  'GUARANTOR_VERIFY',
] as const

type RequireCollateralAccessProps = {
  children: ReactNode
}

export function RequireCollateralAccess({ children }: RequireCollateralAccessProps) {
  const { status, user } = useAuth()
  if (status === 'unknown') {
    return <LoadingState label="Checking your access" />
  }
  const allowed = COLLATERAL_ACCESS.some((permission) => hasPermission(user?.permissions, permission))
  if (!allowed) {
    return (
      <ErrorState
        title="You do not have access"
        message="Your role does not include collateral or guarantor work. The bank API still decides what you can open."
      />
    )
  }
  return children
}
