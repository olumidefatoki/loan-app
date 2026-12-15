import type { UseQueryResult } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { EmptyState } from '../../../components/feedback/EmptyState'
import { QueryState } from './QueryState'

type ReportQueryProps<T> = {
  query: UseQueryResult<T>
  loadingLabel: string
  title: string
  children: (data: T) => ReactNode
}

export function ReportQuery<T>({ query, loadingLabel, title, children }: ReportQueryProps<T>) {
  return (
    <QueryState
      isLoading={query.isLoading}
      error={query.error}
      onRetry={() => {
        void query.refetch()
      }}
      loadingLabel={loadingLabel}
      title={title}
    >
      {query.data ? (
        children(query.data)
      ) : (
        <EmptyState title="No report data" description="The reporting service returned an empty response." />
      )}
    </QueryState>
  )
}
