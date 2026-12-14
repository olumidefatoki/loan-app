import type { ReactNode } from 'react'
import { ErrorState } from '../../../components/feedback/ErrorState'
import { LoadingState } from '../../../components/feedback/LoadingState'
import { applicationErrorText } from '../formErrors'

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
        title="The loan application could not be loaded"
        message={applicationErrorText(error, 'Try again in a moment.')}
        onRetry={onRetry}
      />
    )
  }
  return children
}
