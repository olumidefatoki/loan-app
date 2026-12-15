import type { ReactNode } from 'react'
import { ErrorState } from '../../../components/feedback/ErrorState'
import { LoadingState } from '../../../components/feedback/LoadingState'
import { formErrorMessage } from '../../../utils/forms'

type QueryStateProps = {
  isLoading: boolean
  error: unknown
  onRetry?: () => void
  loadingLabel: string
  title?: string
  children: ReactNode
}

export function QueryState({
  isLoading,
  error,
  onRetry,
  loadingLabel,
  title = 'The loan account service could not be loaded',
  children,
}: QueryStateProps) {
  if (isLoading) {
    return <LoadingState label={loadingLabel} />
  }
  if (error) {
    return <ErrorState title={title} message={formErrorMessage(error, 'Try again in a moment.')} onRetry={onRetry} />
  }
  return children
}
