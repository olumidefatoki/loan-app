import { Typography } from '@mui/material'
import { useQuery } from '@tanstack/react-query'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { FactList, MeasureTable, ReportFrame, ReportQuery, ReportSection } from '../components'
import { textOr } from '../figures'
import { useReportFilters } from '../hooks/useReportFilters'
import { getReconciliationReport } from '../services/reportingApi'

export function AuditReportsPage() {
  useDocumentTitle('Audit reports')
  return (
    <ReportFrame
      title="Audit reports"
      description="Subledger to general ledger reconciliation published by the reporting service. Variances are the amounts on the report."
      reportCode="RECONCILIATION"
    >
      <AuditBody />
    </ReportFrame>
  )
}

function AuditBody() {
  const { params } = useReportFilters()
  const reconciliation = useQuery({
    queryKey: ['report-reconciliation', params],
    queryFn: () => getReconciliationReport(params!),
    enabled: params != null,
  })

  return (
    <ReportQuery query={reconciliation} loadingLabel="Loading the reconciliation report" title="The reconciliation report could not be loaded">
      {(report) => (
        <ReportSection title="Reconciliation">
          <FactList
            group="audit-reconciliation"
            figures={[{ label: 'Balances are current', value: report.balancesAreCurrent == null ? 'Not supplied' : report.balancesAreCurrent ? 'Yes' : 'No' }]}
          />
          {report.rule ? <Typography color="text.secondary">{textOr(report.rule)}</Typography> : null}
          <MeasureTable rows={report.measures ?? []} />
        </ReportSection>
      )}
    </ReportQuery>
  )
}
