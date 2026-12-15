import { Card, CardContent, Stack, Typography } from '@mui/material'
import { useQuery } from '@tanstack/react-query'
import type { GridColDef, GridPaginationModel } from '@mui/x-data-grid'
import { useState } from 'react'
import { StatusChip } from '../../../components/feedback/StatusChip'
import { PageHeader } from '../../../components/navigation/PageHeader'
import { DataTable } from '../../../components/tables/DataTable'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { formErrorMessage } from '../../../utils/forms'
import { collectionsHome } from '../access'
import { FactList } from '../components/FactList'
import { QueryState } from '../components/QueryState'
import { formatDate, reportMoney, textOr } from '../display'
import { getDelinquencyReport } from '../services/collectionsApi'
import type { LoanLine } from '../types'
import { countFigure } from '../workflow'

type OverdueRow = LoanLine & { id: string }

export function OverdueLoansPage() {
  useDocumentTitle('Overdue loans')
  const [page, setPage] = useState(0)
  const [pageSize, setPageSize] = useState(25)
  const report = useQuery({
    queryKey: ['collections-delinquency', page, pageSize],
    queryFn: () => getDelinquencyReport(page, pageSize),
  })
  const rows: OverdueRow[] = (report.data?.lines.lines ?? []).map((line, index) => ({
    ...line,
    id: `${line.loanReference ?? 'loan'}-${line.eventDate ?? 'date'}-${index}`,
  }))
  const columns: GridColDef<OverdueRow>[] = [
    { field: 'loanReference', headerName: 'Loan', flex: 1, minWidth: 140, valueGetter: (_value, row) => textOr(row.loanReference) },
    { field: 'customerName', headerName: 'Customer', flex: 1, minWidth: 160, valueGetter: (_value, row) => textOr(row.customerName) },
    { field: 'daysPastDue', headerName: 'Days past due', width: 140, valueGetter: (_value, row) => countFigure(row.daysPastDue) },
    { field: 'bucket', headerName: 'Bucket', width: 140, valueGetter: (_value, row) => textOr(row.bucket) },
    {
      field: 'status',
      headerName: 'Status',
      width: 150,
      renderCell: (cell) => (cell.row.status ? <StatusChip status={cell.row.status} /> : 'Not supplied'),
    },
    { field: 'principal', headerName: 'Principal', flex: 1, minWidth: 140, valueGetter: (_value, row) => reportMoney(row.principal) },
    { field: 'amount', headerName: 'Amount', flex: 1, minWidth: 140, valueGetter: (_value, row) => reportMoney(row.amount) },
    { field: 'eventDate', headerName: 'Date', width: 150, valueGetter: (_value, row) => formatDate(row.eventDate) },
    { field: 'branch', headerName: 'Branch', width: 140, valueGetter: (_value, row) => textOr(row.branch) },
  ]

  return (
    <>
      <PageHeader
        title="Overdue loans"
        description="Each row is a line from the delinquency report. Days past due and amounts are shown as returned."
        breadcrumbs={[{ label: 'Collections', to: collectionsHome() }, { label: 'Overdue loans' }]}
      />
      <Stack spacing={2}>
        <QueryState
          isLoading={report.isLoading && !report.data}
          error={report.error && !report.data ? report.error : null}
          onRetry={() => void report.refetch()}
          loadingLabel="Loading overdue loans"
          title="The delinquency report could not be loaded"
        >
          {report.data ? (
            <Card>
              <CardContent>
                <Stack spacing={2}>
                  <Typography variant="h3" component="h2">
                    Buckets
                  </Typography>
                  <Typography color="text.secondary">{textOr(report.data.rule)}</Typography>
                  <FactList
                    group="delinquency-buckets"
                    figures={[
                      { label: 'Current', value: countFigure(report.data.bucketCurrent) },
                      { label: '1 to 30 days', value: countFigure(report.data.bucket1To30) },
                      { label: '31 to 60 days', value: countFigure(report.data.bucket31To60) },
                      { label: '61 to 90 days', value: countFigure(report.data.bucket61To90) },
                      { label: 'Above 90 days', value: countFigure(report.data.bucketAbove90) },
                      { label: 'Overdue principal', value: reportMoney(report.data.overduePrincipal) },
                    ]}
                  />
                </Stack>
              </CardContent>
            </Card>
          ) : null}
        </QueryState>
        {report.data ? <DataTable
          rows={rows}
          columns={columns}
          rowCount={report.data?.lines.total ?? 0}
          page={page}
          pageSize={pageSize}
          onPageChange={(model: GridPaginationModel) => {
            setPage(model.page)
            setPageSize(model.pageSize)
          }}
          loading={report.isLoading}
          error={report.error && report.data ? formErrorMessage(report.error, 'The overdue loans could not be loaded.') : null}
          onRetry={() => void report.refetch()}
          label="Overdue loans"
        /> : null}
      </Stack>
    </>
  )
}
