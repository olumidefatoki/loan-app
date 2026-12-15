import { Stack, Typography } from '@mui/material'
import { useQuery } from '@tanstack/react-query'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { groupCountPoints } from '../charts'
import { FactList, GroupTable, PeriodNote, ReportChart, ReportFrame, ReportQuery, ReportSection } from '../components'
import { customerCensusFigures, segmentLoanFigure } from '../figures'
import { useReportFilters } from '../hooks/useReportFilters'
import { getPortfolioReport } from '../services/reportingApi'

export function CustomerAnalyticsPage() {
  useDocumentTitle('Customer analytics')
  return (
    <ReportFrame
      title="Customer analytics"
      description="Individual and SME rows from the portfolio report. The report does not include a customer census, so those counts stay blank."
      reportCode="LOAN_PORTFOLIO"
    >
      <CustomerBody />
    </ReportFrame>
  )
}

function CustomerBody() {
  const { params } = useReportFilters()
  const portfolio = useQuery({
    queryKey: ['report-portfolio', params],
    queryFn: () => getPortfolioReport(params!),
    enabled: params != null,
  })

  return (
    <ReportQuery query={portfolio} loadingLabel="Loading customer analytics" title="Customer analytics could not be loaded">
      {(report) => (
        <Stack spacing={2}>
          <ReportSection title="Customers">
            <PeriodNote bounded={report.periodBounded} start={report.periodStart} end={report.periodEnd} stockDate={report.stockDate} />
            <Typography color="text.secondary">
              Total, individual, and SME customer counts are not on this report. The loan counts below are the segment rows the service returned.
            </Typography>
            <FactList
              group="customer-analytics"
              figures={[
                ...customerCensusFigures(),
                segmentLoanFigure(report.individualAndSme, 'INDIVIDUAL', 'Individual loans'),
                segmentLoanFigure(report.individualAndSme, 'SME', 'SME loans'),
              ]}
            />
          </ReportSection>
          <ReportSection title="Portfolio by customer segment">
            <ReportChart
              title="Segment distribution"
              points={groupCountPoints(report.individualAndSme)}
              emptyDescription="The portfolio report did not return segment loan counts."
            />
            <GroupTable rows={report.individualAndSme ?? []} currency={report.currency} label="Segment rows" />
          </ReportSection>
        </Stack>
      )}
    </ReportQuery>
  )
}
