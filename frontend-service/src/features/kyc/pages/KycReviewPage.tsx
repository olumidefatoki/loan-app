import { Alert, Stack, Typography } from '@mui/material'
import { EmptyState } from '../../../components/feedback/EmptyState'
import { StatusChip } from '../../../components/feedback/StatusChip'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { FactsList } from '../../customers/components/FactsList'
import { useCustomerBundle } from '../../customers/hooks/useCustomerBundle'
import { formatWhen, labelOf, yesNo } from '../../customers/labels'

export function KycReviewPage() {
  useDocumentTitle('KYC review')
  const bundle = useCustomerBundle({ documents: true })
  const kyc = bundle.kyc
  const customer = bundle.customer
  if (!kyc || !customer) {
    return null
  }
  const checks = kyc.checks ?? []
  const reviews = kyc.reviewCases ?? []

  return (
    <Stack spacing={3}>
      <FactsList
        group="kyc-summary"
        facts={[
          { label: 'KYC status', value: labelOf(kyc.kycStatus) },
          { label: 'Compliance hold', value: yesNo(kyc.complianceHold) },
          { label: 'Hold reason', value: kyc.complianceHoldReason?.trim() || '—' },
          { label: 'Disbursement allowed', value: yesNo(kyc.disbursementAllowed) },
          {
            label: 'Blocked reasons',
            value: kyc.disbursementBlockedReasons && kyc.disbursementBlockedReasons.length > 0
              ? kyc.disbursementBlockedReasons.join(', ')
              : '—',
          },
        ]}
      />
      {bundle.documentsQuery.isSuccess && bundle.gaps.length > 0 ? (
        <Alert severity="warning">{bundle.gaps.join(' ')}</Alert>
      ) : null}
      <Stack spacing={1}>
        <Typography variant="h3" component="h2">Identity checks</Typography>
        {checks.length === 0 ? (
          <EmptyState title="No identity checks" description="Verification has not been run for this customer." />
        ) : (
          checks.map((check) => (
            <FactsList
              key={check.id}
              group={check.id}
              facts={[
                { label: 'Check', value: labelOf(check.checkType) },
                { label: 'Outcome', value: labelOf(check.outcome) },
                { label: 'Provider', value: check.provider?.trim() || '—' },
                { label: 'Reference', value: check.reference?.trim() || '—' },
                { label: 'Detail', value: check.detail?.trim() || '—' },
                { label: 'Completed', value: formatWhen(check.completedAt) },
              ]}
            />
          ))
        )}
      </Stack>
      <Stack spacing={1}>
        <Typography variant="h3" component="h2">Review cases</Typography>
        {reviews.length === 0 ? (
          <EmptyState title="No review cases" description="The bank opens a review case when a check fails, times out, or screening matches." />
        ) : (
          reviews.map((review) => (
            <Stack key={review.id} spacing={1}>
              <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                <Typography sx={{ fontWeight: 600 }}>{labelOf(review.caseType)}</Typography>
                <StatusChip status={review.status} />
              </Stack>
              <FactsList
                group={review.id}
                facts={[
                  { label: 'Summary', value: review.summary?.trim() || '—' },
                  { label: 'Mandatory hold', value: yesNo(review.mandatoryHold) },
                  { label: 'Opened', value: formatWhen(review.openedAt) },
                ]}
              />
            </Stack>
          ))
        )}
      </Stack>
    </Stack>
  )
}
