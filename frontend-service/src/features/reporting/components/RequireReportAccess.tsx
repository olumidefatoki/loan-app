import type { ReactNode } from 'react'
import { ErrorState } from '../../../components/feedback/ErrorState'
import { LoadingState } from '../../../components/feedback/LoadingState'
import { useAuth } from '../../authentication/hooks/useAuth'
import { canEnterReporting } from '../access'

type RequireReportAccessProps = {
  allow?: (permissions: readonly string[] | undefined) => boolean
  children: ReactNode
}

export function RequireReportAccess({ allow = canEnterReporting, children }: RequireReportAccessProps) {
  const { status, user } = useAuth()
  if (status === 'unknown') {
    return <LoadingState label="Checking your access" />
  }
  if (!allow(user?.permissions)) {
    return (
      <ErrorState
        title="You do not have access"
        message="Your role does not include this report. The reporting service still applies your branch assignment."
      />
    )
  }
  return children
}
