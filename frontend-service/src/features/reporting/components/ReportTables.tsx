import { Button, Card, CardContent, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography } from '@mui/material'
import type { ReactNode } from 'react'
import { EmptyState } from '../../../components/feedback/EmptyState'
import { countFigure, formatDate, rateFigure, reportMoney, textOr } from '../figures'
import type { DetailPage, GroupRow, MeasureRow } from '../types'

export function ReportSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card>
      <CardContent>
        <Stack spacing={2}>
          <Typography variant="h3" component="h2">
            {title}
          </Typography>
          {children}
        </Stack>
      </CardContent>
    </Card>
  )
}

export function GroupTable({ rows, currency, label }: { rows: readonly GroupRow[]; currency?: string | null; label: string }) {
  if (rows.length === 0) {
    return <EmptyState title={`No ${label.toLowerCase()}`} description="The report did not return any groups for these filters." />
  }
  return (
    <TableContainer>
      <Table size="small" aria-label={label}>
        <TableHead>
          <TableRow>
            <TableCell>Group</TableCell>
            <TableCell>Loans</TableCell>
            <TableCell>Outstanding principal</TableCell>
            <TableCell>Overdue principal</TableCell>
            <TableCell>PAR 30</TableCell>
            <TableCell>PAR 60</TableCell>
            <TableCell>PAR 90</TableCell>
            <TableCell>Disbursement</TableCell>
            <TableCell>Collections</TableCell>
            <TableCell>Income</TableCell>
            <TableCell>Applications</TableCell>
            <TableCell>Pending applications</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.map((row, index) => (
            <TableRow key={`${row.code ?? 'group'}-${index}`}>
              <TableCell>{textOr(row.name || row.code)}</TableCell>
              <TableCell>{countFigure(row.loanCount)}</TableCell>
              <TableCell>{reportMoney(row.outstandingPrincipal, currency)}</TableCell>
              <TableCell>{reportMoney(row.overduePrincipal, currency)}</TableCell>
              <TableCell>{rateFigure(row.par30)}</TableCell>
              <TableCell>{rateFigure(row.par60)}</TableCell>
              <TableCell>{rateFigure(row.par90)}</TableCell>
              <TableCell>{reportMoney(row.disbursementPrincipal, currency)}</TableCell>
              <TableCell>{reportMoney(row.collectionCash, currency)}</TableCell>
              <TableCell>{reportMoney(row.income, currency)}</TableCell>
              <TableCell>{countFigure(row.applications)}</TableCell>
              <TableCell>{countFigure(row.pendingApplications)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  )
}

export function MeasureTable({ rows }: { rows: readonly MeasureRow[] }) {
  if (rows.length === 0) {
    return <EmptyState title="No reconciliation rows" description="The reconciliation report did not return any measures." />
  }
  return (
    <TableContainer>
      <Table size="small" aria-label="Reconciliation measures">
        <TableHead>
          <TableRow>
            <TableCell>Measure</TableCell>
            <TableCell>Subledger</TableCell>
            <TableCell>General ledger</TableCell>
            <TableCell>Variance</TableCell>
            <TableCell>Note</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.map((row, index) => (
            <TableRow key={`${row.measure ?? 'measure'}-${index}`}>
              <TableCell>{textOr(row.measure)}</TableCell>
              <TableCell>{reportMoney(row.subledger)}</TableCell>
              <TableCell>{reportMoney(row.generalLedger)}</TableCell>
              <TableCell>{reportMoney(row.variance)}</TableCell>
              <TableCell>{textOr(row.note)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  )
}

export function DetailLines({
  page,
  currency,
  onPage,
}: {
  page: DetailPage | null | undefined
  currency?: string | null
  onPage: (page: number) => void
}) {
  const lines = page?.lines ?? []
  const pageIndex = typeof page?.page === 'number' ? page.page : 0
  const size = page?.size
  const total = page?.total
  const hasNext = typeof total === 'number' && typeof size === 'number' && size > 0 && (pageIndex + 1) * size < total
  if (lines.length === 0) {
    return <EmptyState title="No lines" description="This page of the report did not return any lines." />
  }
  return (
    <Stack spacing={1.5}>
      <Typography color="text.secondary">
        Page {pageIndex + 1}. {countFigure(total)} lines in the report.
      </Typography>
      <TableContainer>
        <Table size="small" aria-label="Report lines">
          <TableHead>
            <TableRow>
              <TableCell>Date</TableCell>
              <TableCell>Loan</TableCell>
              <TableCell>Amount</TableCell>
              <TableCell>Principal</TableCell>
              <TableCell>Interest</TableCell>
              <TableCell>Fees</TableCell>
              <TableCell>Penalties</TableCell>
              <TableCell>Status</TableCell>
              <TableCell>Branch</TableCell>
              <TableCell>Product</TableCell>
              <TableCell>Segment</TableCell>
              <TableCell>Security</TableCell>
              <TableCell>Days past due</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {lines.map((line, index) => (
              <TableRow key={`${line.loanReference ?? line.journalReference ?? 'line'}-${index}`}>
                <TableCell>{formatDate(line.eventDate)}</TableCell>
                <TableCell>{textOr(line.loanReference)}</TableCell>
                <TableCell>{reportMoney(line.amount, currency)}</TableCell>
                <TableCell>{reportMoney(line.principal, currency)}</TableCell>
                <TableCell>{reportMoney(line.interest, currency)}</TableCell>
                <TableCell>{reportMoney(line.fees, currency)}</TableCell>
                <TableCell>{reportMoney(line.penalties, currency)}</TableCell>
                <TableCell>{textOr(line.status)}</TableCell>
                <TableCell>{textOr(line.branch)}</TableCell>
                <TableCell>{textOr(line.product)}</TableCell>
                <TableCell>{textOr(line.segment)}</TableCell>
                <TableCell>{textOr(line.security)}</TableCell>
                <TableCell>{countFigure(line.daysPastDue)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
      <Stack direction="row" spacing={1}>
        <Button variant="outlined" disabled={pageIndex <= 0} onClick={() => onPage(pageIndex - 1)}>
          Previous page
        </Button>
        <Button variant="outlined" disabled={!hasNext} onClick={() => onPage(pageIndex + 1)}>
          Next page
        </Button>
      </Stack>
    </Stack>
  )
}
