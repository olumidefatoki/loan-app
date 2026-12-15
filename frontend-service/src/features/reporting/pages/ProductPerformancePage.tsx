import { Typography } from '@mui/material'
import { useQuery } from '@tanstack/react-query'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { groupCountPoints } from '../charts'
import { GroupTable, ReportChart, ReportFrame, ReportQuery, ReportSection } from '../components'
import { textOr } from '../figures'
import { useReportFilters } from '../hooks/useReportFilters'
import { getProductPerformance } from '../services/reportingApi'

export function ProductPerformancePage() {
  useDocumentTitle('Product performance')
  return (
    <ReportFrame
      title="Product performance"
      description="Disbursement, collection, income, and portfolio figures by loan product."
      reportCode="PRODUCT_PERFORMANCE"
    >
      <ProductBody />
    </ReportFrame>
  )
}

function ProductBody() {
  const { params } = useReportFilters()
  const products = useQuery({
    queryKey: ['report-products', params],
    queryFn: () => getProductPerformance(params!),
    enabled: params != null,
  })

  return (
    <ReportQuery query={products} loadingLabel="Loading product performance" title="Product performance could not be loaded">
      {(report) => (
        <ReportSection title="Products">
          {report.rule ? <Typography color="text.secondary">{textOr(report.rule)}</Typography> : null}
          <ReportChart
            title="Product distribution"
            points={groupCountPoints(report.rows)}
            emptyDescription="The product report did not return loan counts."
          />
          <GroupTable rows={report.rows ?? []} label="Product rows" />
        </ReportSection>
      )}
    </ReportQuery>
  )
}
