import { Alert, Table, TableBody, TableCell, TableHead, TableRow, Typography } from '@mui/material'
import { useQuery } from '@tanstack/react-query'
import { useParams } from 'react-router'
import { StatusChip } from '../../../components/feedback/StatusChip'
import { ErrorState } from '../../../components/feedback/ErrorState'
import { isUuid } from '../../../utils/ids'
import { FactList } from '../components/FactList'
import { PaymentNotice } from '../components/PaymentNotice'
import { QueryState } from '../components/QueryState'
import { ServicingSection } from '../components/ServicingSection'
import { formatDate, moneyText, textOr } from '../display'
import { labelOf } from '../labels'
import { getRepayment } from '../services/servicingApi'
import { useLoanWorkspace } from '../hooks/loan-context'
import { paymentClassLabel } from '../workflow'

export function RepaymentDetailsPage() {
  const { repaymentId } = useParams()
  const { loanId, account } = useLoanWorkspace()
  const id = repaymentId && isUuid(repaymentId) ? repaymentId : null
  const currency = account.currencyCode
  const repaymentQuery = useQuery({
    queryKey: ['loan-repayment', id],
    queryFn: () => getRepayment(id ?? ''),
    enabled: id != null,
  })

  if (!id) {
    return <ErrorState title="Repayment not found" message="The repayment id is not valid." />
  }

  const repayment = repaymentQuery.data

  return (
    <ServicingSection
      title="Repayment"
      description="This receipt and its allocation are returned by the bank. Posted transactions cannot be changed from this screen."
    >
      <QueryState
        isLoading={repaymentQuery.isLoading}
        error={repaymentQuery.error}
        onRetry={() => void repaymentQuery.refetch()}
        loadingLabel="Loading the repayment"
        title="The repayment could not be loaded"
      >
        {repayment ? (
          <>
            <Alert severity="info">Posted repayments cannot be edited. A correction is a separate reversal recorded by the bank.</Alert>
            {repayment.loanAccountId && repayment.loanAccountId !== loanId ? (
              <Alert severity="warning">This receipt is linked to a different loan account than the one open here.</Alert>
            ) : null}
            <PaymentNotice status={repayment.status} failureReason={repayment.failureReason} />
            <FactList
              group="repayment-receipt"
              figures={[
                { label: 'Receipt', value: textOr(repayment.reference) },
                { label: 'Status', value: `${repayment.status ? labelOf(repayment.status) : 'Not supplied'} (${paymentClassLabel(repayment.status)})` },
                { label: 'Amount', value: moneyText(repayment.amount, currency) },
                { label: 'Fee charged', value: moneyText(repayment.feeCharged, currency) },
                { label: 'Channel', value: labelOf(repayment.channel) },
                { label: 'Value date', value: formatDate(repayment.valueDate) },
                { label: 'Settlement', value: repayment.settlement ? 'Yes' : 'No' },
                { label: 'Core reference', value: textOr(repayment.coreReference) },
                { label: 'External reference', value: textOr(repayment.externalReference) },
                { label: 'Allocation policy', value: textOr(repayment.allocationPolicyVersion) },
                { label: 'Failure reason', value: textOr(repayment.failureReason, 'None') },
              ]}
            />
            {repayment.status ? <StatusChip status={repayment.status} /> : null}
            <Typography variant="h3" component="h2">
              Allocation
            </Typography>
            {repayment.allocations.length === 0 ? <Typography>No allocation was returned for this receipt.</Typography> : null}
            {repayment.allocations.length > 0 ? (
              <Table aria-label="Repayment allocation">
                <TableHead>
                  <TableRow>
                    <TableCell>Component</TableCell>
                    <TableCell>Amount</TableCell>
                    <TableCell>Schedule line</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {repayment.allocations.map((allocation, index) => (
                    <TableRow key={`${allocation.component ?? 'component'}-${allocation.scheduleItemId ?? index}`}>
                      <TableCell>{labelOf(allocation.component)}</TableCell>
                      <TableCell>{moneyText(allocation.amount, currency)}</TableCell>
                      <TableCell>{textOr(allocation.scheduleItemId, 'Not linked')}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : null}
          </>
        ) : null}
      </QueryState>
    </ServicingSection>
  )
}
