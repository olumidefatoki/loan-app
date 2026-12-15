import { MenuItem, Stack, TextField, Typography } from '@mui/material'
import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { DetailLines, FactList, GroupTable, ReportFrame, ReportQuery, ReportSection } from '../components'
import { countFigure, moneyReportFigures, reportMoney, textOr } from '../figures'
import { useReportFilters } from '../hooks/useReportFilters'
import {
  getClosuresReport,
  getFeeReport,
  getInterestReport,
  getMaturityReport,
  getOutstandingReport,
  getRestructuredReport,
  getWriteOffReport,
} from '../services/reportingApi'
import type { ReportQueryParams } from '../types'

const FINANCIAL_REPORTS = [
  { id: 'interest', label: 'Interest income', code: 'INTEREST_INCOME' },
  { id: 'fees', label: 'Fee income', code: 'FEE_INCOME' },
  { id: 'outstanding', label: 'Outstanding loans', code: 'OUTSTANDING' },
  { id: 'maturity', label: 'Maturity', code: 'MATURITY' },
  { id: 'closures', label: 'Closures', code: 'CLOSURES' },
  { id: 'restructured', label: 'Restructured loans', code: 'RESTRUCTURED' },
  { id: 'write-offs', label: 'Write-offs', code: 'WRITE_OFFS' },
] as const

type FinancialKind = (typeof FINANCIAL_REPORTS)[number]['id']

export function FinancialReportsPage() {
  useDocumentTitle('Financial reports')
  const [kind, setKind] = useState<FinancialKind>('interest')
  const selected = FINANCIAL_REPORTS.find((item) => item.id === kind) ?? FINANCIAL_REPORTS[0]

  return (
    <ReportFrame
      title="Financial reports"
      description="Choose a financial report. The export uses this choice and the filters above."
      reportCode={selected.code}
    >
      <Stack spacing={2}>
        <TextField select label="Financial report" value={kind} onChange={(event) => setKind(event.target.value as FinancialKind)}>
          {FINANCIAL_REPORTS.map((item) => (
            <MenuItem key={item.id} value={item.id}>
              {item.label}
            </MenuItem>
          ))}
        </TextField>
        <FinancialBody kind={kind} />
      </Stack>
    </ReportFrame>
  )
}

function FinancialBody({ kind }: { kind: FinancialKind }) {
  const { filters, params, setFilters } = useReportFilters()
  const report = useQuery({
    queryKey: ['report-financial', kind, params],
    queryFn: () => loadFinancial(kind, params!),
    enabled: params != null,
  })

  return (
    <ReportQuery query={report} loadingLabel="Loading the financial report" title="The financial report could not be loaded">
      {(data) => (
        <ReportSection title={FINANCIAL_REPORTS.find((item) => item.id === kind)?.label ?? 'Financial report'}>
          {data.kind === 'income' ? (
            <>
              <Typography color="text.secondary">
                {textOr(data.report.accountCode)} {textOr(data.report.accountName)}. {textOr(data.report.rule, '')}
              </Typography>
              <FactList
                group="financial-income"
                figures={[
                  { label: 'General ledger', value: reportMoney(data.report.generalLedger) },
                  { label: 'Subledger', value: reportMoney(data.report.subledger) },
                  { label: 'Variance', value: reportMoney(data.report.variance) },
                ]}
              />
              <GroupTable rows={data.report.products ?? []} label="Product income rows" />
            </>
          ) : null}
          {data.kind === 'money' ? (
            <>
              {data.report.rule ? <Typography color="text.secondary">{data.report.rule}</Typography> : null}
              <FactList group="financial-money" figures={moneyReportFigures(data.report)} />
              <DetailLines page={data.report.lines} onPage={(page) => setFilters({ ...filters, page })} />
            </>
          ) : null}
          {data.kind === 'write-off' ? (
            <>
              {data.report.rule ? <Typography color="text.secondary">{data.report.rule}</Typography> : null}
              <FactList
                group="financial-write-off"
                figures={[
                  { label: 'Account', value: textOr(data.report.accountCode) },
                  { label: 'General ledger expense', value: reportMoney(data.report.generalLedgerExpense) },
                  { label: 'Uncollectible cases', value: countFigure(data.report.uncollectibleCases) },
                  { label: 'Uncollectible exposure', value: reportMoney(data.report.uncollectibleExposure) },
                  { label: 'Write-off recovery', value: reportMoney(data.report.recoveryAmount) },
                  { label: 'Linked posted repayment', value: reportMoney(data.report.linkedPostedRepayment) },
                  { label: 'Recovery variance', value: reportMoney(data.report.recoveryVariance) },
                  { label: 'Recovery count', value: countFigure(data.report.recoveryCount) },
                  { label: 'Unposted recoveries', value: countFigure(data.report.unpostedRecoveries) },
                ]}
              />
              <DetailLines page={data.report.lines} onPage={(page) => setFilters({ ...filters, page })} />
            </>
          ) : null}
        </ReportSection>
      )}
    </ReportQuery>
  )
}

type FinancialData =
  | { kind: 'income'; report: Awaited<ReturnType<typeof getInterestReport>> }
  | { kind: 'money'; report: Awaited<ReturnType<typeof getOutstandingReport>> }
  | { kind: 'write-off'; report: Awaited<ReturnType<typeof getWriteOffReport>> }

function loadFinancial(kind: FinancialKind, params: ReportQueryParams): Promise<FinancialData> {
  switch (kind) {
    case 'interest':
      return getInterestReport(params).then((report) => ({ kind: 'income', report }))
    case 'fees':
      return getFeeReport(params).then((report) => ({ kind: 'income', report }))
    case 'outstanding':
      return getOutstandingReport(params).then((report) => ({ kind: 'money', report }))
    case 'maturity':
      return getMaturityReport(params).then((report) => ({ kind: 'money', report }))
    case 'closures':
      return getClosuresReport(params).then((report) => ({ kind: 'money', report }))
    case 'restructured':
      return getRestructuredReport(params).then((report) => ({ kind: 'money', report }))
    case 'write-offs':
      return getWriteOffReport(params).then((report) => ({ kind: 'write-off', report }))
  }
}
