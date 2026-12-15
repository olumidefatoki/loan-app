import { Button, Stack } from '@mui/material'
import type { ReactNode } from 'react'
import { Link as RouterLink, useLocation } from 'react-router'
import { PageHeader } from '../../../components/navigation/PageHeader'
import { useAuth } from '../../authentication/hooks/useAuth'
import { canExportReports } from '../access'
import { useReportFilters } from '../hooks/useReportFilters'
import { reportLabel } from '../labels'
import type { ReportCode } from '../types'
import { ReportFiltersForm } from './ReportFiltersForm'

type ReportFrameProps = {
  title: string
  description: string
  reportCode?: ReportCode
  children: ReactNode
}

export function ReportFrame({ title, description, reportCode, children }: ReportFrameProps) {
  const { user } = useAuth()
  const location = useLocation()
  const { filters, setFilters, issue, params } = useReportFilters()
  const exportTo = reportCode && canExportReports(user?.permissions) && !issue ? exportHref(reportCode, location.search) : null

  return (
    <>
      <PageHeader
        title={title}
        description={description}
        breadcrumbs={[
          { label: 'Reports', to: '/staff/reports' },
          { label: title },
        ]}
        actions={
          exportTo ? (
            <Button component={RouterLink} to={exportTo} variant="outlined">
              Export {reportLabel(reportCode)}
            </Button>
          ) : null
        }
      />
      <Stack spacing={2}>
        <ReportFiltersForm filters={filters} issue={issue} onChange={setFilters} />
        {params ? children : null}
      </Stack>
    </>
  )
}

function exportHref(report: ReportCode, search: string): string {
  const params = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search)
  params.set('report', report)
  params.delete('page')
  return `/staff/reports/exports?${params.toString()}`
}
