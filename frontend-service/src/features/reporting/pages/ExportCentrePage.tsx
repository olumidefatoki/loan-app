import { Button, MenuItem, Stack, TextField, Typography } from '@mui/material'
import { useMutation, useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { StatusChip } from '../../../components/feedback/StatusChip'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { formatWhen } from '../../loan-servicing/display'
import { formErrorMessage } from '../../../utils/forms'
import { FactList, ReportFrame, ReportSection } from '../components'
import { countFigure, textOr } from '../figures'
import { toExportRequest } from '../filters'
import { useReportFilters } from '../hooks/useReportFilters'
import { EXPORT_FORMATS, REPORT_CODES, isExportFormat, isReportCode, reportLabel } from '../labels'
import { downloadExport, getExport, requestExport } from '../services/reportingApi'
import type { ExportFormat, ExportResponse, ReportCode } from '../types'

type TrackedExport = {
  id: string
  token: string | null
  snapshot: ExportResponse
}

export function ExportCentrePage() {
  useDocumentTitle('Report exports')
  return (
    <ReportFrame
      title="Report export centre"
      description="Request a CSV, Excel, or PDF extract. The request sends the filters above. A large extract stays here until the service marks it ready."
    >
      <ExportBody />
    </ReportFrame>
  )
}

function ExportBody() {
  const [searchParams] = useSearchParams()
  const requested = searchParams.get('report')
  const { filters, params } = useReportFilters()
  const [report, setReport] = useState<ReportCode>(isReportCode(requested) ? requested : 'LOAN_PORTFOLIO')
  const [format, setFormat] = useState<ExportFormat>('CSV')
  const [jobs, setJobs] = useState<TrackedExport[]>([])
  const [requestError, setRequestError] = useState<string | null>(null)
  const request = useMutation({
    mutationFn: () => requestExport(toExportRequest(report, format, filters)),
    onSuccess: (response) => {
      if (!response.id) {
        setRequestError('The export response did not include an identifier.')
        return
      }
      setRequestError(null)
      setJobs((current) => [{ id: response.id!, token: response.token ?? null, snapshot: response }, ...current])
    },
    onError: (error) => {
      setRequestError(formErrorMessage(error, 'The export could not be requested.'))
    },
  })

  return (
    <Stack spacing={2}>
      <ReportSection title="Export request">
        <Typography color="text.secondary">
          The file uses the same period, branch, product, segment, status, officer, security, repayment status, and risk category shown above.
        </Typography>
        <FactList
          group="export-filters"
          figures={[
            { label: 'Period start', value: textOr(params?.startDate, 'Not limited') },
            { label: 'Period end', value: textOr(params?.endDate, 'Not limited') },
            { label: 'Branch', value: textOr(params?.branchId, 'Assigned branches') },
            { label: 'Loan product', value: textOr(params?.productId, 'All products') },
            { label: 'Customer segment', value: textOr(params?.customerSegment, 'All segments') },
            { label: 'Loan status', value: textOr(params?.loanStatus, 'All statuses') },
            { label: 'Loan officer', value: textOr(params?.loanOfficerId, 'Not filtered') },
            { label: 'Security', value: textOr(params?.security, 'Secured and unsecured') },
            { label: 'Repayment status', value: textOr(params?.repaymentStatus, 'All repayment statuses') },
            { label: 'Risk category', value: textOr(params?.riskCategory, 'All risk categories') },
            { label: 'Currency', value: 'NGN, not sent as a filter' },
          ]}
        />
        <TextField select label="Report" value={report} onChange={(event) => setReport(event.target.value as ReportCode)}>
          {REPORT_CODES.map((code) => (
            <MenuItem key={code} value={code}>
              {reportLabel(code)}
            </MenuItem>
          ))}
        </TextField>
        <TextField select label="Format" value={format} onChange={(event) => {
          if (isExportFormat(event.target.value)) {
            setFormat(event.target.value)
          }
        }}>
          {EXPORT_FORMATS.map((item) => (
            <MenuItem key={item.value} value={item.value}>
              {item.label}
            </MenuItem>
          ))}
        </TextField>
        {requestError ? (
          <Typography color="error" role="alert">
            {requestError}
          </Typography>
        ) : null}
        <Button variant="contained" disabled={request.isPending || params == null} onClick={() => request.mutate()}>
          Request export
        </Button>
      </ReportSection>
      {jobs.map((job) => (
        <ExportJobCard key={job.id} job={job} />
      ))}
    </Stack>
  )
}

function ExportJobCard({ job }: { job: TrackedExport }) {
  const status = useQuery({
    queryKey: ['report-export', job.id],
    queryFn: () => getExport(job.id),
    refetchInterval: (query) => {
      const current = query.state.data?.status ?? job.snapshot.status
      return current === 'PENDING' || current === 'RUNNING' ? 4000 : false
    },
  })
  const view = status.data ?? job.snapshot
  const ready = view.status === 'READY' && Boolean(job.token)
  const download = useMutation({
    mutationFn: () => downloadExport(job.id, job.token ?? ''),
    onSuccess: (blob) => {
      saveReportFile(blob, view.fileName || `${view.report ?? 'report'}.${extension(view.format)}`)
    },
  })

  return (
    <ReportSection title={reportLabel(view.report)}>
      <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
        {view.status ? <StatusChip status={view.status} /> : <Typography>Status not supplied</Typography>}
        <Typography aria-live="polite">{exportStatusText(view.status)}</Typography>
      </Stack>
      <FactList
        group={`export-${job.id}`}
        figures={[
          { label: 'Format', value: textOr(view.format) },
          { label: 'Rows', value: countFigure(view.rowCount) },
          { label: 'Expires', value: formatWhen(view.expiresAt) },
        ]}
      />
      {status.error ? (
        <Typography color="error" role="alert">
          {formErrorMessage(status.error, 'The export status could not be loaded.')}
        </Typography>
      ) : null}
      {download.error ? (
        <Typography color="error" role="alert">
          {formErrorMessage(download.error, 'The export could not be downloaded.')}
        </Typography>
      ) : null}
      {ready ? (
        <Button variant="contained" disabled={download.isPending} onClick={() => download.mutate()}>
          Download {textOr(view.fileName, 'export')}
        </Button>
      ) : null}
    </ReportSection>
  )
}

function exportStatusText(status: string | null | undefined): string {
  switch (status) {
    case 'PENDING':
    case 'RUNNING':
      return 'The export is being prepared.'
    case 'READY':
      return 'The export is ready to download.'
    case 'FAILED':
      return 'The export failed. Request it again.'
    case 'EXPIRED':
      return 'This export has expired.'
    default:
      return 'Waiting for a status from the reporting service.'
  }
}

function extension(format: string | null | undefined): string {
  if (format === 'XLSX') {
    return 'xlsx'
  }
  if (format === 'PDF') {
    return 'pdf'
  }
  return 'csv'
}

function saveReportFile(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = fileName
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  URL.revokeObjectURL(url)
}
