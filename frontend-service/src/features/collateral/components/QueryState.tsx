import type { ReactNode } from 'react'
import { ErrorState } from '../../../components/feedback/ErrorState'
import { LoadingState } from '../../../components/feedback/LoadingState'
import { collateralErrorText } from '../formErrors'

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
        title="The collateral service could not be loaded"
        message={collateralErrorText(error, 'Try again in a moment.')}
        onRetry={onRetry}
      />
    )
  }
  return children
}
