import { Button, Stack, Table, TableBody, TableCell, TableHead, TableRow, Typography } from '@mui/material'
import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Link as RouterLink } from 'react-router'
import { StatusChip } from '../../../components/feedback/StatusChip'
import { loanPath } from '../access'
import { PaymentNotice } from '../components/PaymentNotice'
import { QueryState } from '../components/QueryState'
import { ServicingSection } from '../components/ServicingSection'
import { formatDate, moneyText, textOr } from '../display'
import { labelOf } from '../labels'
import { getLoanStatement } from '../services/servicingApi'
import { useLoanWorkspace } from '../hooks/loan-context'
import type { Repayment } from '../types'
import { classifyPayment, isRepaymentException, paymentClassLabel, paymentNotice } from '../workflow'

function uniqueNotices(repayments: readonly Repayment[]): Repayment[] {
  const seen = new Set<string>()
  const notices: Repayment[] = []
  for (const repayment of repayments) {
    if (!paymentNotice(repayment.status) && !(repayment.failureReason && repayment.failureReason.trim().length > 0)) {
      continue
    }
    const key = `${classifyPayment(repayment.status)}:${repayment.failureReason?.trim() ?? ''}`
    if (seen.has(key)) {
      continue
    }
    seen.add(key)
    notices.push(repayment)
  }
  return notices
}

export function RepaymentHistoryPage() {
  const { loanId, account, portal } = useLoanWorkspace()
  const currency = account.currencyCode
  const [exceptionsOnly, setExceptionsOnly] = useState(false)
  const statementQuery = useQuery({
    queryKey: ['loan-statement', loanId, '', ''],
    queryFn: () => getLoanStatement(loanId),
  })
  const repayments = statementQuery.data?.repayments ?? []
  const visible = exceptionsOnly ? repayments.filter((repayment) => isRepaymentException(repayment)) : repayments

  return (
    <ServicingSection
      title="Repayment history"
      description="Receipts are the repayments returned for this account, including pending, failed, reversed, and unrecognised statuses. Posted receipts cannot be edited."
    >
      <Stack direction="row" spacing={1}>
        <Button type="button" variant={exceptionsOnly ? 'outlined' : 'contained'} onClick={() => setExceptionsOnly(false)}>
          All repayments
        </Button>
        <Button type="button" variant={exceptionsOnly ? 'contained' : 'outlined'} onClick={() => setExceptionsOnly(true)}>
          Exceptions
        </Button>
      </Stack>
      <QueryState
        isLoading={statementQuery.isLoading}
        error={statementQuery.error}
        onRetry={() => void statementQuery.refetch()}
        loadingLabel="Loading repayment history"
        title="Repayment history could not be loaded"
      >
        {visible.length === 0 ? <Typography>{exceptionsOnly ? 'No repayment exceptions were returned.' : 'No repayments were returned.'}</Typography> : null}
        {visible.length > 0 ? (
          <Table aria-label="Repayment history">
            <TableHead>
              <TableRow>
                <TableCell>Receipt</TableCell>
                <TableCell>Value date</TableCell>
                <TableCell>Amount</TableCell>
                <TableCell>Fee charged</TableCell>
                <TableCell>Channel</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Settlement</TableCell>
                <TableCell>Failure reason</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {visible.map((repayment, index) => (
                <TableRow key={repayment.id ?? `${repayment.reference ?? 'repayment'}-${index}`}>
                  <TableCell>
                    {repayment.id ? (
                      <RouterLink to={loanPath(portal, loanId, `/repayments/${repayment.id}`)}>{textOr(repayment.reference, 'Open receipt')}</RouterLink>
                    ) : (
                      textOr(repayment.reference)
                    )}
                  </TableCell>
                  <TableCell>{formatDate(repayment.valueDate)}</TableCell>
                  <TableCell>{moneyText(repayment.amount, currency)}</TableCell>
                  <TableCell>{moneyText(repayment.feeCharged, currency)}</TableCell>
                  <TableCell>{labelOf(repayment.channel)}</TableCell>
                  <TableCell>
                    <Stack spacing={0.5} sx={{ alignItems: 'flex-start' }}>
                      {repayment.status ? <StatusChip status={repayment.status} /> : <span>Not supplied</span>}
                      <Typography variant="body2">{paymentClassLabel(repayment.status)}</Typography>
                    </Stack>
                  </TableCell>
                  <TableCell>{repayment.settlement ? 'Yes' : 'No'}</TableCell>
                  <TableCell>{textOr(repayment.failureReason, 'None')}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : null}
        {uniqueNotices(visible).map((repayment) => (
          <PaymentNotice key={`notice-${repayment.id ?? repayment.status}`} status={repayment.status} failureReason={repayment.failureReason} />
        ))}
      </QueryState>
    </ServicingSection>
  )
}
