import type { ReactNode } from 'react'
import { ErrorState } from '../../../components/feedback/ErrorState'
import { LoadingState } from '../../../components/feedback/LoadingState'
import { formErrorMessage } from '../../../utils/forms'

type QueryStateProps = {
  isLoading: boolean
  error: unknown
  onRetry?: () => void
  loadingLabel: string
  children: ReactNode
}

export function QueryState({ isLoading, error, onRetry, loadingLabel, children }: QueryStateProps) {
  if (isLoading) {
    return <LoadingState label={loadingLabel} />
  }
  if (error) {
    return (
      <ErrorState
        title="The loan product service could not be loaded"
        message={formErrorMessage(error, 'Try again in a moment.')}
        onRetry={onRetry}
      />
    )
  }
  return children
}
