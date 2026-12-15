import { Alert, Button, Stack, Typography } from '@mui/material'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useParams } from 'react-router'
import { FactList } from '../../../components/data/FactList'
import { ConfirmDialog } from '../../../components/feedback/ConfirmDialog'
import { QueryState } from '../../../components/feedback/QueryState'
import { StatusChip } from '../../../components/feedback/StatusChip'
import { PageHeader } from '../../../components/navigation/PageHeader'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { formErrorMessage } from '../../../utils/forms'
import { redactLongNumbers } from '../../../utils/sensitive'
import { formatWhen, textOr } from '../../loan-servicing/display'
import { useAuth } from '../../authentication/hooks/useAuth'
import { canOperateCoreBanking, coreHome } from '../access'
import { labelOf, moneyText } from '../labels'
import { enquireTransaction, getTransaction, reconcileTransaction } from '../services/coreBankingApi'
import type { Reconciliation } from '../types'

export function TransactionPage() {
  const { transactionId = '' } = useParams()
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const operate = canOperateCoreBanking(user?.permissions)
  const [notice, setNotice] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [reconciliation, setReconciliation] = useState<Reconciliation | null>(null)
  const [confirmReconcile, setConfirmReconcile] = useState(false)
  const transaction = useQuery({
    queryKey: ['core-transaction', transactionId],
    queryFn: () => getTransaction(transactionId),
    enabled: transactionId.length > 0,
  })
  useDocumentTitle(transaction.data?.reference ? `Transaction ${transaction.data.reference}` : 'Core banking transaction')
  const enquiry = useMutation({
    mutationFn: () => enquireTransaction(transactionId),
    onSuccess: async (next) => {
      setError(null)
      setNotice(`Enquiry completed. State is ${labelOf(next.state)}. The instruction was not submitted again.`)
      await queryClient.invalidateQueries({ queryKey: ['core-transaction', transactionId] })
      await queryClient.invalidateQueries({ queryKey: ['core-transactions'] })
      await queryClient.invalidateQueries({ queryKey: ['integration-health'] })
    },
    onError: (enquiryError) => {
      setNotice(null)
      setError(formErrorMessage(enquiryError, 'The enquiry could not be completed'))
    },
  })
  const reconcile = useMutation({
    mutationFn: () => reconcileTransaction(transactionId),
    onSuccess: async (result) => {
      setConfirmReconcile(false)
      setError(null)
      setReconciliation(result)
      setNotice(`Reconciliation recorded. Item status is ${labelOf(result.itemStatus)}.`)
      await queryClient.invalidateQueries({ queryKey: ['core-transaction', transactionId] })
      await queryClient.invalidateQueries({ queryKey: ['integration-health'] })
    },
    onError: (reconcileError) => {
      setConfirmReconcile(false)
      setNotice(null)
      setError(formErrorMessage(reconcileError, 'Reconciliation could not be completed'))
    },
  })
  const row = transaction.data

  return (
    <QueryState
      isLoading={transaction.isLoading}
      error={transaction.error}
      onRetry={() => {
        void transaction.refetch()
      }}
      loadingLabel="Loading the transaction"
      title="The core banking transaction could not be loaded"
    >
      {row ? (
        <>
          <PageHeader
            title={textOr(row.reference, 'Transaction')}
            description="The provider reference and amounts are the adapter record. Credentials are not loaded here."
            breadcrumbs={[
              { label: 'Core banking', to: coreHome() },
              { label: 'Transactions', to: `${coreHome()}/transactions` },
              { label: textOr(row.reference, 'Transaction') },
            ]}
            actions={row.state ? <StatusChip status={row.state} /> : null}
          />
          <Stack spacing={2}>
            {notice ? <Alert severity="success">{notice}</Alert> : null}
            {error ? <Alert severity="error">{error}</Alert> : null}
            <FactList
              group="core-transaction"
              figures={[
                { label: 'Kind', value: labelOf(row.kind) },
                { label: 'State', value: labelOf(row.state) },
                { label: 'Stage', value: labelOf(row.stage) },
                { label: 'Amount', value: moneyText(row.amount, row.currencyCode) },
                { label: 'Applied amount', value: moneyText(row.appliedAmount, row.currencyCode) },
                { label: 'Currency', value: textOr(row.currencyCode) },
                { label: 'Application', value: textOr(row.applicationId) },
                { label: 'Customer', value: textOr(row.customerId) },
                { label: 'Loan account', value: textOr(row.loanAccountReference) },
                { label: 'Provider reference', value: textOr(row.providerReference) },
                { label: 'Idempotency key', value: textOr(row.idempotencyKey) },
                { label: 'Loan attempts', value: row.loanAttempt == null ? 'Not supplied' : String(row.loanAttempt) },
                { label: 'Payment attempts', value: row.paymentAttempt == null ? 'Not supplied' : String(row.paymentAttempt) },
                { label: 'Last error', value: row.lastError ? redactLongNumbers(row.lastError) : 'Not supplied' },
                { label: 'Created', value: formatWhen(row.createdAt) },
                { label: 'Updated', value: formatWhen(row.updatedAt) },
                { label: 'Resolved', value: formatWhen(row.resolvedAt) },
              ]}
            />
            {reconciliation ? (
              <Stack spacing={1}>
                <Typography variant="h3" component="h2">
                  Latest reconciliation
                </Typography>
                <FactList
                  group="core-reconciliation"
                  figures={[
                    { label: 'Item status', value: labelOf(reconciliation.itemStatus) },
                    { label: 'Transaction state', value: labelOf(reconciliation.transactionState) },
                    { label: 'Expected amount', value: moneyText(reconciliation.expectedAmount, row.currencyCode) },
                    { label: 'Actual amount', value: moneyText(reconciliation.actualAmount, row.currencyCode) },
                  ]}
                />
              </Stack>
            ) : null}
            {operate ? (
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
                <Button variant="contained" disabled={enquiry.isPending} onClick={() => enquiry.mutate()}>
                  {enquiry.isPending ? 'Please wait…' : 'Enquire'}
                </Button>
                <Button variant="outlined" disabled={reconcile.isPending} onClick={() => setConfirmReconcile(true)}>
                  Reconcile
                </Button>
              </Stack>
            ) : (
              <Alert severity="info">Enquiry and reconciliation need integration operation or system configuration.</Alert>
            )}
          </Stack>
          <ConfirmDialog
            open={confirmReconcile}
            title="Reconcile this instruction"
            description="This compares the local amount with the adapter posting. A mismatch can move a confirmed transaction to reconciliation required. It does not submit the instruction again."
            confirmLabel="Reconcile"
            loading={reconcile.isPending}
            onClose={() => setConfirmReconcile(false)}
            onConfirm={() => reconcile.mutate()}
          />
        </>
      ) : null}
    </QueryState>
  )
}
