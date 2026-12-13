import { Alert, Stack } from '@mui/material'
import { EmptyState } from '../../../components/feedback/EmptyState'
import { StatusChip } from '../../../components/feedback/StatusChip'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { FactsList } from '../../customers/components/FactsList'
import { useCustomerBundle } from '../../customers/hooks/useCustomerBundle'
import { formatWhen, labelOf, textOr } from '../../customers/labels'
import { checksOfType } from '../../customers/workflow'
import type { CheckType } from '../../customers/types'

type IdentityCheckPageProps = {
  checkType: CheckType
  title: string
  appliesTo: 'INDIVIDUAL' | 'SME'
  maskedValue?: string | null
  maskedLabel: string
}

export function IdentityCheckPage({ checkType, title, appliesTo, maskedValue, maskedLabel }: IdentityCheckPageProps) {
  useDocumentTitle(title)
  const bundle = useCustomerBundle()
  const customer = bundle.customer
  const kyc = bundle.kyc
  if (!customer || !kyc) {
    return null
  }
  const checks = checksOfType(kyc, checkType)
  const applies = customer.customerType === appliesTo

  return (
    <Stack spacing={2}>
      <FactsList
        group={`${checkType}-status`}
        facts={[
          { label: maskedLabel, value: textOr(maskedValue) },
          { label: 'Latest outcome', value: checks[0] ? labelOf(checks[0].outcome) : 'Not run' },
        ]}
      />
      {!applies ? (
        <Alert severity="info">
          {checkType} verification is recorded for {appliesTo === 'INDIVIDUAL' ? 'individual' : 'SME'} customers. This customer is {labelOf(customer.customerType)}.
        </Alert>
      ) : null}
      {checks.length === 0 ? (
        <EmptyState title={`${checkType} has not been verified`} description="The outcome appears here after the bank runs KYC." />
      ) : (
        checks.map((check) => (
          <Stack key={check.id} spacing={1}>
            <StatusChip status={check.outcome} />
            <FactsList
              group={check.id}
              facts={[
                { label: 'Outcome', value: labelOf(check.outcome) },
                { label: 'Provider', value: textOr(check.provider) },
                { label: 'Reference', value: textOr(check.reference) },
                { label: 'Detail', value: textOr(check.detail) },
                { label: 'Completed', value: formatWhen(check.completedAt) },
              ]}
            />
          </Stack>
        ))
      )}
    </Stack>
  )
}

export function BvnStatusPage() {
  const bundle = useCustomerBundle()
  return (
    <IdentityCheckPage
      checkType="BVN"
      title="BVN verification"
      appliesTo="INDIVIDUAL"
      maskedLabel="BVN"
      maskedValue={bundle.customer?.individual?.bvnMasked}
    />
  )
}

export function NinStatusPage() {
  const bundle = useCustomerBundle()
  return (
    <IdentityCheckPage
      checkType="NIN"
      title="NIN verification"
      appliesTo="INDIVIDUAL"
      maskedLabel="NIN"
      maskedValue={bundle.customer?.individual?.ninMasked}
    />
  )
}

export function CacStatusPage() {
  const bundle = useCustomerBundle()
  return (
    <IdentityCheckPage
      checkType="CAC"
      title="CAC verification"
      appliesTo="SME"
      maskedLabel="CAC registration number"
      maskedValue={bundle.customer?.sme?.cacRegistrationNumber}
    />
  )
}
