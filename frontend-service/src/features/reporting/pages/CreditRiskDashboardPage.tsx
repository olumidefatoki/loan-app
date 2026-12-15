import { Stack, Typography } from '@mui/material'
import { useQuery } from '@tanstack/react-query'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { useAuth } from '../../authentication/hooks/useAuth'
import { canViewFinancial } from '../access'
import { funnelPoints, groupCountPoints, parPoints } from '../charts'
import { DetailLines, FactList, GroupTable, PeriodNote, ReportChart, ReportFrame, ReportQuery, ReportSection } from '../components'
import { countFigure, creditFigures, rateFigure, reportMoney, textOr } from '../figures'
import { useReportFilters } from '../hooks/useReportFilters'
import { getCreditDashboard, getDefaultReport, getParReport } from '../services/reportingApi'

export function CreditRiskDashboardPage() {
  useDocumentTitle('Credit risk')
  return (
    <ReportFrame
      title="Credit risk"
      description="Approval activity and risk groups from the credit dashboard. Defaults and portfolio at risk appear when you have report view."
      reportCode="PAR"
    >
      <CreditBody />
    </ReportFrame>
  )
}

function CreditBody() {
  const { user } = useAuth()
  const { filters, params, setFilters } = useReportFilters()
  const financial = canViewFinancial(user?.permissions)
  const credit = useQuery({
    queryKey: ['report-credit', params],
    queryFn: () => getCreditDashboard(params!),
    enabled: params != null,
  })
  const par = useQuery({
    queryKey: ['report-par', params],
    queryFn: () => getParReport(params!),
    enabled: params != null && financial,
  })
  const defaults = useQuery({
    queryKey: ['report-defaults', params],
    queryFn: () => getDefaultReport(params!),
    enabled: params != null && financial,
  })

  return (
    <Stack spacing={2}>
      <ReportQuery query={credit} loadingLabel="Loading the credit dashboard" title="The credit dashboard could not be loaded">
        {(report) => (
          <Stack spacing={2}>
            <ReportSection title="Credit decisions">
              <PeriodNote bounded={report.periodBounded} start={report.periodStart} end={report.periodEnd} />
              <FactList group="credit-risk" figures={creditFigures(report)} />
              {report.approvalRule ? <Typography color="text.secondary">{report.approvalRule}</Typography> : null}
              {report.turnaroundRule ? <Typography color="text.secondary">{report.turnaroundRule}</Typography> : null}
              <ReportChart
                title="Loan application funnel"
                points={funnelPoints(report.applications)}
                emptyDescription="The credit dashboard did not return application counts."
              />
            </ReportSection>
            <ReportSection title="Risk distribution">
              <ReportChart
                title="Risk distribution"
                points={groupCountPoints(report.riskDistribution)}
                emptyDescription="The credit dashboard did not return risk groups."
              />
              <GroupTable rows={report.riskDistribution ?? []} label="Risk groups" />
            </ReportSection>
          </Stack>
        )}
      </ReportQuery>
      {financial ? (
        <>
          <ReportQuery query={par} loadingLabel="Loading portfolio at risk" title="Portfolio at risk could not be loaded">
            {(report) => (
              <ReportSection title="Portfolio at risk">
                <PeriodNote stockDate={report.stockDate} stockBasis={report.stockBasis} />
                <FactList
                  group="credit-par"
                  figures={[
                    { label: 'Denominator', value: reportMoney(report.denominator) },
                    { label: 'Loans', value: countFigure(report.loanCount) },
                    { label: 'Portfolio at risk', value: rateFigure(report.par30) },
                    { label: 'PAR 60', value: rateFigure(report.par60) },
                    { label: 'PAR 90', value: rateFigure(report.par90) },
                    { label: 'PAR 30 principal', value: reportMoney(report.par30Principal) },
                  ]}
                />
                {report.rule ? <Typography color="text.secondary">{report.rule}</Typography> : null}
                <ReportChart title="Portfolio at risk" points={parPoints(report)} decimals emptyDescription="The PAR report did not return ratios." />
              </ReportSection>
            )}
          </ReportQuery>
          <ReportQuery query={defaults} loadingLabel="Loading defaults" title="The default report could not be loaded">
            {(report) => (
              <ReportSection title="Defaults">
                <FactList
                  group="credit-defaults"
                  figures={[
                    { label: 'Default rate', value: rateFigure(report.defaultRate) },
                    { label: 'Non-performing loans', value: countFigure(report.nonPerformingLoans) },
                    { label: 'Non-performing principal', value: reportMoney(report.nonPerformingPrincipal) },
                    { label: 'Denominator', value: reportMoney(report.denominator) },
                  ]}
                />
                {report.rule ? <Typography color="text.secondary">{textOr(report.rule)}</Typography> : null}
                <DetailLines page={report.lines} onPage={(page) => setFilters({ ...filters, page })} />
              </ReportSection>
            )}
          </ReportQuery>
        </>
      ) : (
        <Typography color="text.secondary">The portfolio at risk and default reports require report view.</Typography>
      )}
    </Stack>
  )
}
