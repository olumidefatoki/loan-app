export type CoreTransaction = {
  id: string
  reference: string | null
  idempotencyKey: string | null
  kind: string | null
  state: string | null
  stage: string | null
  applicationId: string | null
  customerId: string | null
  amount: string | null
  appliedAmount: string | null
  currencyCode: string | null
  providerReference: string | null
  loanAccountReference: string | null
  loanAttempt: number | null
  paymentAttempt: number | null
  lastError: string | null
  createdAt: string | null
  updatedAt: string | null
  resolvedAt: string | null
}

export type Reconciliation = {
  batchId: string | null
  transactionId: string | null
  transactionState: string | null
  itemStatus: string | null
  expectedAmount: string | null
  actualAmount: string | null
}

export type DisbursementBody = {
  applicationId: string
  idempotencyKey: string
  amount?: string
  accountId?: string
}
