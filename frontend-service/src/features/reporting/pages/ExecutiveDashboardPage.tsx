import { Stack } from '@mui/material'
import { useQuery } from '@tanstack/react-query'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { funnelPoints, groupCountPoints, parPoints } from '../charts'
import { FactList, PeriodNote, ReportChart, ReportFrame, ReportQuery, ReportSection, RuleNote, TrendNote } from '../components'
import {
  applicationFigures,
  customerCensusFigures,
  portfolioMoneyFigures,
  ruleLines,
  segmentLoanFigure,
} from '../figures'
import { useReportFilters } from '../hooks/useReportFilters'
import { getOperationsDashboard, getPortfolioReport } from '../services/reportingApi'

export function ExecutiveDashboardPage() {
  useDocumentTitle('Executive dashboard')
  return (
    <ReportFrame
      title="Executive dashboard"
      description="Portfolio and application figures returned by the reporting service for the filters below."
      reportCode="LOAN_PORTFOLIO"
    >
      <ExecutiveBody />
    </ReportFrame>
  )
}

function ExecutiveBody() {
  const { params } = useReportFilters()
  const portfolio = useQuery({
    queryKey: ['report-portfolio', params],
    queryFn: () => getPortfolioReport(params!),
    enabled: params != null,
  })
  const operations = useQuery({
    queryKey: ['report-operations', params],
    queryFn: () => getOperationsDashboard(params!),
    enabled: params != null,
  })

  return (
    <Stack spacing={2}>
      <TrendNote />
      <ReportQuery query={portfolio} loadingLabel="Loading the portfolio report" title="The portfolio report could not be loaded">
        {(report) => (
          <Stack spacing={2}>
            <ReportSection title="Portfolio">
              <PeriodNote
                bounded={report.periodBounded}
                start={report.periodStart}
                end={report.periodEnd}
                stockDate={report.stockDate}
                stockBasis={report.stockBasis}
              />
              <FactList
                group="executive-portfolio"
                figures={[
                  ...customerCensusFigures(),
                  segmentLoanFigure(report.individualAndSme, 'INDIVIDUAL', 'Individual loans'),
                  segmentLoanFigure(report.individualAndSme, 'SME', 'SME loans'),
                  ...portfolioMoneyFigures(report),
                ]}
              />
              <RuleNote rules={ruleLines(report.rules)} />
            </ReportSection>
            <ReportSection title="Portfolio at risk">
              <ReportChart
                title="Portfolio at risk"
                points={parPoints(report)}
                decimals
                emptyDescription="The portfolio report did not return PAR 30, PAR 60, and PAR 90 ratios."
              />
            </ReportSection>
            <ReportSection title="Product distribution">
              <ReportChart
                title="Product distribution"
                points={groupCountPoints(report.products)}
                emptyDescription="The portfolio report did not return product loan counts."
              />
            </ReportSection>
            <ReportSection title="Branch performance">
              <ReportChart
                title="Branch performance"
                points={groupCountPoints(report.branches)}
                emptyDescription="The portfolio report did not return branch loan counts."
              />
            </ReportSection>
          </Stack>
        )}
      </ReportQuery>
      <ReportQuery query={operations} loadingLabel="Loading application counts" title="Application counts could not be loaded">
        {(report) => (
          <ReportSection title="Loan applications">
            <PeriodNote bounded={report.periodBounded} start={report.periodStart} end={report.periodEnd} stockDate={report.stockDate} />
            <FactList group="executive-applications" figures={applicationFigures(report.applications)} />
            <ReportChart
              title="Loan application funnel"
              points={funnelPoints(report.applications)}
              emptyDescription="The operations dashboard did not return application counts."
            />
          </ReportSection>
        )}
      </ReportQuery>
    </Stack>
  )
}
