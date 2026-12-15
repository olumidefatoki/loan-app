import { Alert, Button, Stack, Table, TableBody, TableCell, TableHead, TableRow, TextField, Typography } from '@mui/material'
import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Link as RouterLink } from 'react-router'
import { loanPath } from '../access'
import { FactList } from '../components/FactList'
import { QueryState } from '../components/QueryState'
import { ServicingSection } from '../components/ServicingSection'
import { balanceFigures, formatDate, formatWhen, moneyText, textOr } from '../display'
import { labelOf } from '../labels'
import { getLoanStatement } from '../services/servicingApi'
import { useLoanWorkspace } from '../hooks/loan-context'
import { paymentClassLabel, statementRangeError } from '../workflow'

export function StatementPage() {
  const { loanId, account, portal } = useLoanWorkspace()
  const currency = account.currencyCode
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [applied, setApplied] = useState({ from: '', to: '' })
  const rangeError = statementRangeError(applied.from, applied.to)
  const statementQuery = useQuery({
    queryKey: ['loan-statement', loanId, applied.from, applied.to],
    queryFn: () => getLoanStatement(loanId, applied.from || undefined, applied.to || undefined),
    enabled: rangeError == null,
  })

  return (
    <ServicingSection
      title="Loan statement"
      description="Opening balances, movements, interest, events, and repayments are the statement returned for the selected dates."
    >
      <Stack
        component="form"
        direction={{ xs: 'column', sm: 'row' }}
        spacing={1}
        onSubmit={(event) => {
          event.preventDefault()
          setApplied({ from: from.trim(), to: to.trim() })
        }}
      >
        <TextField label="From" type="date" value={from} onChange={(event) => setFrom(event.target.value)} slotProps={{ inputLabel: { shrink: true } }} />
        <TextField label="To" type="date" value={to} onChange={(event) => setTo(event.target.value)} slotProps={{ inputLabel: { shrink: true } }} />
        <Button type="submit" variant="outlined">
          Apply dates
        </Button>
      </Stack>
      {rangeError ? <Alert severity="warning">{rangeError}</Alert> : null}
      <QueryState
        isLoading={statementQuery.isLoading}
        error={statementQuery.error}
        onRetry={() => void statementQuery.refetch()}
        loadingLabel="Loading the loan statement"
        title="The loan statement could not be loaded"
      >
        {statementQuery.data ? (
          <Stack spacing={2}>
            <FactList
              group="statement-summary"
              figures={[
                { label: 'From', value: formatDate(statementQuery.data.from) },
                { label: 'To', value: formatDate(statementQuery.data.to) },
                { label: 'Contractual interest', value: moneyText(statementQuery.data.contractualInterest, currency) },
                { label: 'Interest paid', value: moneyText(statementQuery.data.interestPaid, currency) },
                { label: 'Unearned interest', value: moneyText(statementQuery.data.unearnedInterest, currency) },
              ]}
            />
            <Typography variant="h3" component="h2">
              Opening balance
            </Typography>
            {statementQuery.data.opening ? (
              <FactList group="statement-opening" figures={balanceFigures(statementQuery.data.opening)} />
            ) : (
              <Typography>No opening balance was returned for this period.</Typography>
            )}
            <Typography variant="h3" component="h2">
              Movements
            </Typography>
            {statementQuery.data.movements.length === 0 ? <Typography>No balance movements were returned.</Typography> : null}
            {statementQuery.data.movements.length > 0 ? (
              <Table aria-label="Statement movements">
                <TableHead>
                  <TableRow>
                    <TableCell>As of</TableCell>
                    <TableCell>Status</TableCell>
                    <TableCell>Principal</TableCell>
                    <TableCell>Interest</TableCell>
                    <TableCell>Fees</TableCell>
                    <TableCell>Penalties</TableCell>
                    <TableCell>Total outstanding</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {statementQuery.data.movements.map((movement, index) => (
                    <TableRow key={`${movement.asOf ?? 'movement'}-${index}`}>
                      <TableCell>{formatDate(movement.asOf)}</TableCell>
                      <TableCell>{labelOf(movement.status)}</TableCell>
                      <TableCell>{moneyText(movement.outstandingPrincipal, currency)}</TableCell>
                      <TableCell>{moneyText(movement.outstandingInterest, currency)}</TableCell>
                      <TableCell>{moneyText(movement.outstandingFees, currency)}</TableCell>
                      <TableCell>{moneyText(movement.outstandingPenalties, currency)}</TableCell>
                      <TableCell>{moneyText(movement.totalOutstanding, currency)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : null}
            <Typography variant="h3" component="h2">
              Account events
            </Typography>
            {statementQuery.data.events.length === 0 ? <Typography>No account events were returned.</Typography> : null}
            {statementQuery.data.events.map((event, index) => (
              <Stack key={`${event.eventType ?? 'event'}-${event.occurredAt ?? index}`} spacing={0.5}>
                <Typography sx={{ fontWeight: 600 }}>{labelOf(event.eventType)}</Typography>
                <Typography variant="body2" color="text.secondary">
                  {formatWhen(event.occurredAt)}
                </Typography>
                {event.payload ? (
                  <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>
                    {event.payload}
                  </Typography>
                ) : null}
              </Stack>
            ))}
            <Typography variant="h3" component="h2">
              Repayments
            </Typography>
            {statementQuery.data.repayments.length === 0 ? <Typography>No repayments were returned for this statement.</Typography> : null}
            {statementQuery.data.repayments.map((repayment, index) => (
              <Stack key={repayment.id ?? `${repayment.reference ?? 'receipt'}-${index}`} direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                {repayment.id ? (
                  <Button component={RouterLink} to={loanPath(portal, loanId, `/repayments/${repayment.id}`)} sx={{ justifyContent: 'flex-start' }}>
                    {textOr(repayment.reference, 'Open receipt')} · {moneyText(repayment.amount, currency)} · {paymentClassLabel(repayment.status)}
                  </Button>
                ) : (
                  <Typography>
                    {textOr(repayment.reference)} · {moneyText(repayment.amount, currency)} · {paymentClassLabel(repayment.status)}
                  </Typography>
                )}
              </Stack>
            ))}
          </Stack>
        ) : null}
      </QueryState>
    </ServicingSection>
  )
}
