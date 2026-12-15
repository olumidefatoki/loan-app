import { Alert, Stack, Table, TableBody, TableCell, TableHead, TableRow, Typography } from '@mui/material'
import { useQueries, useQuery } from '@tanstack/react-query'
import { StatusChip } from '../../../components/feedback/StatusChip'
import { getLoanSchedule } from '../../loan-servicing/services/servicingApi'
import type { Schedule } from '../../loan-servicing/types'
import { FactList } from '../components/FactList'
import { QueryState } from '../components/QueryState'
import { RestructuringSection } from '../components/RestructuringSection'
import { formatDate, caseMoney, textOr } from '../display'
import { useRestructuringWorkspace } from '../hooks/restructuring-context'
import { labelOf } from '../labels'
import { scheduleVersions } from '../workflow'

function ScheduleTable({ schedule, currency }: { schedule: Schedule; currency: string | null | undefined }) {
  return (
    <Stack spacing={1.5}>
      <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
        <Typography variant="h3" component="h2">
          Version {textOr(schedule.version)}
        </Typography>
        {schedule.status ? <StatusChip status={schedule.status} /> : null}
      </Stack>
      <FactList
        group={`schedule-${schedule.version ?? 'unknown'}`}
        figures={[
          { label: 'Reason', value: textOr(schedule.reason) },
          { label: 'Schedule status', value: labelOf(schedule.status) },
        ]}
      />
      {schedule.lines.length === 0 ? <Typography>This schedule has no instalments.</Typography> : null}
      {schedule.lines.length > 0 ? (
        <Table aria-label={`Repayment schedule version ${schedule.version ?? ''}`}>
          <TableHead>
            <TableRow>
              <TableCell>Instalment</TableCell>
              <TableCell>Due date</TableCell>
              <TableCell>Principal</TableCell>
              <TableCell>Interest</TableCell>
              <TableCell>Instalment</TableCell>
              <TableCell>Closing balance</TableCell>
              <TableCell>Status</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {schedule.lines.map((line) => (
              <TableRow key={`${schedule.version ?? 'current'}-${line.number}`}>
                <TableCell>{line.number}</TableCell>
                <TableCell>{formatDate(line.dueDate)}</TableCell>
                <TableCell>{caseMoney(line.principalDue, currency)}</TableCell>
                <TableCell>{caseMoney(line.interestDue, currency)}</TableCell>
                <TableCell>{caseMoney(line.instalmentAmount, currency)}</TableCell>
                <TableCell>{caseMoney(line.closingBalance, currency)}</TableCell>
                <TableCell>{line.status ? <StatusChip status={line.status} /> : 'Not supplied'}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      ) : null}
    </Stack>
  )
}

export function RevisedSchedulePage() {
  const { loanId, account, history, historyLoading, historyError, refresh } = useRestructuringWorkspace()
  const currency = account?.currencyCode ?? null
  const versions = scheduleVersions(history)
  const current = useQuery({
    queryKey: ['loan-schedule', loanId, 'current'],
    queryFn: () => getLoanSchedule(loanId),
  })
  const earlierVersions = versions.filter((version) => version !== current.data?.version)
  const historical = useQueries({
    queries: earlierVersions.map((version) => ({
      queryKey: ['loan-schedule', loanId, version],
      queryFn: () => getLoanSchedule(loanId, version),
    })),
  })

  return (
    <RestructuringSection
      title="Revised repayment schedule"
      description="The current schedule and every previous version linked to a restructuring stay visible. This screen only reads them. It does not post a repayment or edit an instalment that has already been stored."
    >
      <QueryState
        isLoading={historyLoading || current.isLoading}
        error={historyError ?? current.error}
        onRetry={() => {
          refresh()
          void current.refetch()
        }}
        loadingLabel="Loading repayment schedules"
        title="The repayment schedule could not be loaded"
      >
        <Alert severity="info">
          Approval keeps the previous schedule. {versions.length === 0 ? 'No earlier version has been linked yet.' : `Linked versions: ${versions.join(', ')}.`}
        </Alert>
        {current.data ? <ScheduleTable schedule={current.data} currency={currency} /> : null}
        {historical.map((query, index) => (
          <QueryState
            key={earlierVersions[index] ?? index}
            isLoading={query.isLoading}
            error={query.error}
            onRetry={() => void query.refetch()}
            loadingLabel="Loading an earlier schedule"
            title="An earlier schedule could not be loaded"
          >
            {query.data ? <ScheduleTable schedule={query.data} currency={currency} /> : null}
          </QueryState>
        ))}
      </QueryState>
    </RestructuringSection>
  )
}
