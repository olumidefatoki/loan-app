import { Alert, Button, Stack, Typography } from '@mui/material'
import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import { ErrorState } from '../../../components/feedback/ErrorState'
import { StatusChip } from '../../../components/feedback/StatusChip'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { formErrorMessage } from '../../../utils/forms'
import { FactsList } from '../../customers/components/FactsList'
import { useCustomerBundle, useInvalidateCustomer } from '../../customers/hooks/useCustomerBundle'
import { formatWhen, labelOf } from '../../customers/labels'
import { runKyc, updateCustomer } from '../../customers/services/customerApi'
import { STAGE_LABEL } from '../../customers/workflow'

export function KycDecisionPage() {
  useDocumentTitle('KYC decision')
  const bundle = useCustomerBundle({ documents: true, audit: true })
  const invalidate = useInvalidateCustomer()
  const [actionError, setActionError] = useState<string | null>(null)
  const customer = bundle.customer
  const kyc = bundle.kyc
  const verify = useMutation({
    mutationFn: () => runKyc(customer?.id ?? ''),
    onSuccess: () => {
      setActionError(null)
      if (customer) {
        invalidate(customer.id)
      }
    },
  })
  const activate = useMutation({
    mutationFn: () => updateCustomer(customer?.id ?? '', { status: 'ACTIVE' }),
    onSuccess: () => {
      setActionError(null)
      if (customer) {
        invalidate(customer.id)
      }
    },
  })

  if (!customer || !kyc || !bundle.stage) {
    return null
  }

  const verified = kyc.kycStatus === 'VERIFIED'
  const documentsReady = bundle.documentsQuery.isSuccess
  const gaps = documentsReady ? bundle.gaps : []
  const canRun = bundle.canWrite && documentsReady && gaps.length === 0 && !verify.isPending
  const officers = (bundle.auditQuery.data?.items ?? []).filter((record) => record.action === 'CUSTOMER_KYC_COMPLETED')

  async function onVerify() {
    setActionError(null)
    try {
      await verify.mutateAsync()
    } catch (error) {
      setActionError(formErrorMessage(error, 'KYC could not be run'))
    }
  }

  async function onActivate() {
    setActionError(null)
    try {
      await activate.mutateAsync()
    } catch (error) {
      setActionError(formErrorMessage(error, 'The customer could not be activated'))
    }
  }

  return (
    <Stack spacing={2}>
      <FactsList
        group="kyc-decision"
        facts={[
          { label: 'Onboarding', value: STAGE_LABEL[bundle.stage] },
          { label: 'KYC status', value: labelOf(kyc.kycStatus) },
          { label: 'Customer status', value: labelOf(customer.status) },
        ]}
      />
      <Stack direction="row" spacing={1}>
        <StatusChip status={kyc.kycStatus} />
        <StatusChip status={customer.status} />
      </Stack>
      <Typography>
        Approval and rejection come from the KYC run. Verified is approved. Failed is rejected. A review status means the bank opened a case and is holding the customer.
      </Typography>
      {gaps.length > 0 ? <Alert severity="warning">{gaps.join(' ')}</Alert> : null}
      {actionError ? <Alert severity="error">{actionError}</Alert> : null}
      {verify.data ? <Alert severity="success">KYC finished with status {labelOf(verify.data.kycStatus)}.</Alert> : null}
      {bundle.canWrite ? (
        <Button type="button" variant="contained" disabled={!canRun} onClick={() => void onVerify()}>
          {verify.isPending ? 'Running verification…' : 'Run verification'}
        </Button>
      ) : (
        <Alert severity="info">Running verification and activation require permission to create customers.</Alert>
      )}
      {bundle.canWrite && verified && customer.status !== 'ACTIVE' ? (
        <Button type="button" variant="outlined" disabled={activate.isPending} onClick={() => void onActivate()}>
          {activate.isPending ? 'Activating…' : 'Activate customer'}
        </Button>
      ) : null}
      {bundle.canWrite && !verified ? (
        <Alert severity="info">The bank activates a customer only after KYC is verified.</Alert>
      ) : null}
      {(kyc.reviewCases ?? []).length > 0 ? (
        <Stack spacing={1}>
          <Typography variant="h3" component="h2">Review record</Typography>
          {(kyc.reviewCases ?? []).map((review) => (
            <FactsList
              key={review.id}
              group={`decision-${review.id}`}
              facts={[
                { label: 'Case', value: labelOf(review.caseType) },
                { label: 'Status', value: labelOf(review.status) },
                { label: 'Summary', value: review.summary?.trim() || '—' },
                { label: 'Opened', value: formatWhen(review.openedAt) },
              ]}
            />
          ))}
        </Stack>
      ) : null}
      {bundle.canAudit ? (
        <Stack spacing={1}>
          <Typography variant="h3" component="h2">Verification officer</Typography>
          {bundle.auditQuery.isError ? (
            <ErrorState
              title="The verification officer could not be loaded"
              message={formErrorMessage(bundle.auditQuery.error, 'Try again in a moment.')}
              onRetry={() => void bundle.auditQuery.refetch()}
            />
          ) : null}
          {officers.length === 0 && !bundle.auditQuery.isLoading && !bundle.auditQuery.isError ? (
            <Typography color="text.secondary">No KYC completion is recorded in the audit log yet.</Typography>
          ) : null}
          {officers.map((officer) => (
            <FactsList
              key={officer.id}
              group={officer.id}
              facts={[
                { label: 'Officer', value: officer.actor?.trim() || '—' },
                { label: 'Role', value: officer.actorRole?.trim() || '—' },
                { label: 'When', value: formatWhen(officer.occurredAt) },
                { label: 'Outcome', value: officer.outcome?.trim() || '—' },
              ]}
            />
          ))}
        </Stack>
      ) : null}
    </Stack>
  )
}
