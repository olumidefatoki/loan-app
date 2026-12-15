import { useMemo } from 'react'
import { useSearchParams } from 'react-router'
import { useAuth } from '../../authentication/hooks/useAuth'
import { filterIssue, readFilters, toReportParams, writeFilters } from '../filters'
import type { ReportFilters, ReportQueryParams } from '../types'

export function useReportFilters(): {
  filters: ReportFilters
  setFilters: (next: ReportFilters) => void
  issue: string | null
  params: ReportQueryParams | null
} {
  const [searchParams, setSearchParams] = useSearchParams()
  const { user } = useAuth()
  const branchIds = user?.branchIds ?? []
  const filters = useMemo(() => readFilters(searchParams), [searchParams])
  const issue = filterIssue(filters, branchIds)
  const params = issue ? null : toReportParams(filters)

  function setFilters(next: ReportFilters) {
    setSearchParams(writeFilters(next), { replace: true })
  }

  return { filters, setFilters, issue, params }
}
