import { Stack, Typography } from '@mui/material'
import { useQuery } from '@tanstack/react-query'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { useAuth } from '../../authentication/hooks/useAuth'
import { canViewFinancial } from '../access'
import { bucketPoints, parPoints } from '../charts'
import { DetailLines, FactList, PeriodNote, ReportChart, ReportFrame, ReportQuery, ReportSection } from '../components'
import { collectionsFigures, delinquencyFigures, textOr } from '../figures'
import { useReportFilters } from '../hooks/useReportFilters'
import { getCollectionsDashboard, getDelinquencyReport } from '../services/reportingApi'

export function CollectionsReportPage() {
  useDocumentTitle('Collections report')
  return (
    <ReportFrame
      title="Collections"
      description="Overdue portfolio, portfolio at risk, and collection rate from the collections dashboard. Ratios are shown as returned."
      reportCode="COLLECTIONS"
    >
      <CollectionsBody />
    </ReportFrame>
  )
}

function CollectionsBody() {
  const { user } = useAuth()
  const { filters, params, setFilters } = useReportFilters()
  const financial = canViewFinancial(user?.permissions)
  const dashboard = useQuery({
    queryKey: ['report-collections', params],
    queryFn: () => getCollectionsDashboard(params!),
    enabled: params != null,
  })
  const delinquency = useQuery({
    queryKey: ['report-delinquency', params],
    queryFn: () => getDelinquencyReport(params!),
    enabled: params != null && financial,
  })

  return (
    <Stack spacing={2}>
      <ReportQuery query={dashboard} loadingLabel="Loading the collections dashboard" title="The collections dashboard could not be loaded">
        {(report) => (
          <ReportSection title="Collections dashboard">
            <PeriodNote stockDate={report.stockDate} stockBasis={report.stockBasis} />
            <FactList group="collections-report" figures={collectionsFigures(report)} />
            {report.parRule ? <Typography color="text.secondary">{report.parRule}</Typography> : null}
            {report.bucketRule ? <Typography color="text.secondary">{report.bucketRule}</Typography> : null}
            <ReportChart
              title="Portfolio at risk"
              points={parPoints(report)}
              decimals
              emptyDescription="The collections dashboard did not return PAR ratios."
            />
            <ReportChart
              title="Delinquency buckets"
              points={bucketPoints(report)}
              emptyDescription="The collections dashboard did not return bucket counts."
            />
          </ReportSection>
        )}
      </ReportQuery>
      {financial ? (
        <ReportQuery query={delinquency} loadingLabel="Loading overdue loans" title="Overdue loans could not be loaded">
          {(report) => (
            <ReportSection title="Overdue loans">
              <Typography color="text.secondary">{textOr(report.rule, 'Delinquency lines from the reporting service.')}</Typography>
              <FactList group="collections-delinquency" figures={delinquencyFigures(report)} />
              <DetailLines page={report.lines} onPage={(page) => setFilters({ ...filters, page })} />
            </ReportSection>
          )}
        </ReportQuery>
      ) : null}
    </Stack>
  )
}
