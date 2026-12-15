import type { ReactNode } from 'react'
import { QueryState as SharedQueryState } from '../../../components/feedback/QueryState'

type QueryStateProps = {
  isLoading: boolean
  error: unknown
  onRetry?: () => void
  loadingLabel: string
  title?: string
  children: ReactNode
}

export function QueryState({ title = 'The loan account service could not be loaded', ...props }: QueryStateProps) {
  return <SharedQueryState title={title} {...props} />
}
