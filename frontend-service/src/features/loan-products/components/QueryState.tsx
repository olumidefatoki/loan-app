import type { ReactNode } from 'react'
import { QueryState as SharedQueryState } from '../../../components/feedback/QueryState'

type QueryStateProps = {
  isLoading: boolean
  error: unknown
  onRetry?: () => void
  loadingLabel: string
  children: ReactNode
}

export function QueryState({ isLoading, error, onRetry, loadingLabel, children }: QueryStateProps) {
  return (
    <SharedQueryState
      isLoading={isLoading}
      error={error}
      onRetry={onRetry}
      loadingLabel={loadingLabel}
      title="The loan product service could not be loaded"
    >
      {children}
    </SharedQueryState>
  )
}
