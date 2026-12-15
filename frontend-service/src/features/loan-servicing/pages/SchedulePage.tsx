import { Button, Stack, Table, TableBody, TableCell, TableHead, TableRow, TextField, Typography } from '@mui/material'
import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { StatusChip } from '../../../components/feedback/StatusChip'
import { FactList } from '../components/FactList'
import { QueryState } from '../components/QueryState'
import { ServicingSection } from '../components/ServicingSection'
import { formatDate, moneyText, textOr } from '../display'
import { labelOf } from '../labels'
import { getLoanSchedule } from '../services/servicingApi'
import { useLoanWorkspace } from '../hooks/loan-context'

export function SchedulePage() {
  const { loanId, account } = useLoanWorkspace()
  const currency = account.currencyCode
  const [versionText, setVersionText] = useState('')
  const [version, setVersion] = useState<number | undefined>(undefined)
  const versionError = versionText.trim().length > 0 && !/^\d+$/.test(versionText.trim()) ? 'Enter a schedule version number.' : null

  const scheduleQuery = useQuery({
    queryKey: ['loan-schedule', loanId, version ?? 'current'],
    queryFn: () => getLoanSchedule(loanId, version),
  })

  return (
    <ServicingSection
      title="Repayment schedule"
      description="Each row is a schedule line from the bank. A fee amount is not returned on a line. Principal paid and interest paid are shown separately. Outstanding is the closing balance returned for that line."
    >
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} sx={{ alignItems: { sm: 'flex-start' } }}>
        <TextField
          label="Schedule version"
          value={versionText}
          onChange={(event) => setVersionText(event.target.value)}
          helperText={versionError ?? 'Leave blank for the current schedule.'}
          error={Boolean(versionError)}
        />
        <Button
          type="button"
          variant="outlined"
          sx={{ mt: { sm: 1 } }}
          onClick={() => {
            if (versionError) {
              return
            }
            const trimmed = versionText.trim()
            setVersion(trimmed.length === 0 ? undefined : Number(trimmed))
          }}
        >
          Load version
        </Button>
      </Stack>
      <QueryState
        isLoading={scheduleQuery.isLoading}
        error={scheduleQuery.error}
        onRetry={() => void scheduleQuery.refetch()}
        loadingLabel="Loading the repayment schedule"
        title="The repayment schedule could not be loaded"
      >
        {scheduleQuery.data ? (
          <Stack spacing={2}>
            <FactList
              group="schedule-meta"
              figures={[
                { label: 'Version', value: textOr(scheduleQuery.data.version) },
                { label: 'Schedule status', value: labelOf(scheduleQuery.data.status) },
                { label: 'Engine', value: textOr(scheduleQuery.data.engineVersion) },
                { label: 'Servicing version', value: textOr(scheduleQuery.data.servicingVersion) },
                { label: 'Reason', value: textOr(scheduleQuery.data.reason) },
              ]}
            />
            {scheduleQuery.data.lines.length === 0 ? <Typography>The schedule has no instalments.</Typography> : null}
            {scheduleQuery.data.lines.length > 0 ? (
              <Table aria-label="Repayment schedule">
                <TableHead>
                  <TableRow>
                    <TableCell>Instalment</TableCell>
                    <TableCell>Due date</TableCell>
                    <TableCell>Principal</TableCell>
                    <TableCell>Interest</TableCell>
                    <TableCell>Fees</TableCell>
                    <TableCell>Total instalment</TableCell>
                    <TableCell>Amount paid</TableCell>
                    <TableCell>Outstanding</TableCell>
                    <TableCell>Status</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {scheduleQuery.data.lines.map((line) => (
                    <TableRow key={line.number}>
                      <TableCell>{line.number}</TableCell>
                      <TableCell>
                        {formatDate(line.dueDate)}
                        {line.contractualDueDate && line.contractualDueDate !== line.dueDate ? (
                          <Typography variant="body2" color="text.secondary">
                            Contractual {formatDate(line.contractualDueDate)}
                          </Typography>
                        ) : null}
                      </TableCell>
                      <TableCell>{moneyText(line.principalDue, currency)}</TableCell>
                      <TableCell>{moneyText(line.interestDue, currency)}</TableCell>
                      <TableCell>Not supplied</TableCell>
                      <TableCell>{moneyText(line.instalmentAmount, currency)}</TableCell>
                      <TableCell>
                        <div>Principal {moneyText(line.principalPaid, currency)}</div>
                        <div>Interest {moneyText(line.interestPaid, currency)}</div>
                        <Typography variant="body2" color="text.secondary">
                          Penalty {moneyText(line.penaltyAccrued, currency)}
                        </Typography>
                      </TableCell>
                      <TableCell>{moneyText(line.closingBalance, currency)}</TableCell>
                      <TableCell>{line.status ? <StatusChip status={line.status} /> : 'Not supplied'}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : null}
          </Stack>
        ) : null}
      </QueryState>
    </ServicingSection>
  )
}
