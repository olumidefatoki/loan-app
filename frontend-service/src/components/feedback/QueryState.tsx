import type { ReactNode } from 'react'
import { formErrorMessage } from '../../utils/forms'
import { ErrorState } from './ErrorState'
import { LoadingState } from './LoadingState'

export type QueryStateProps = {
  isLoading: boolean
  error: unknown
  onRetry?: () => void
  loadingLabel: string
  title?: string
  formatError?: (error: unknown, fallback: string) => string
  children: ReactNode
}

export function QueryState({
  isLoading,
  error,
  onRetry,
  loadingLabel,
  title = 'This could not be loaded',
  formatError = formErrorMessage,
  children,
}: QueryStateProps) {
  if (isLoading) {
    return <LoadingState label={loadingLabel} />
  }
  if (error) {
    return <ErrorState title={title} message={formatError(error, 'Try again in a moment.')} onRetry={onRetry} />
  }
  return children
}
