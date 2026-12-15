import { Alert, Stack, Typography } from '@mui/material'
import { useQuery } from '@tanstack/react-query'
import { StatusChip } from '../../../components/feedback/StatusChip'
import { maskEmail, maskIdentity, maskPhone, redactLongNumbers } from '../../../utils/sensitive'
import { getCustomer, getScreening } from '../../customers/services/customerApi'
import { CaseSection } from '../components/CaseSection'
import { FactList } from '../components/FactList'
import { QueryState } from '../components/QueryState'
import { formatWhen, textOr } from '../display'
import { useComplianceCase } from '../hooks/case-context'
import { labelOf } from '../labels'

function yesNo(value: boolean | null | undefined): string {
  if (value == null) {
    return 'Not supplied'
  }
  return value ? 'Yes' : 'No'
}

export function CustomerRiskPage() {
  const workspace = useComplianceCase()
  const customerId = workspace.detail.complianceCase.customerId
  const enabled = Boolean(customerId) && workspace.canViewCustomer
  const customer = useQuery({
    queryKey: ['compliance-customer', customerId],
    queryFn: () => getCustomer(customerId ?? ''),
    enabled,
  })
  const screening = useQuery({
    queryKey: ['compliance-screening', customerId],
    queryFn: () => getScreening(customerId ?? ''),
    enabled,
  })
  const profile = customer.data
  const results = screening.data?.results ?? []

  return (
    <CaseSection
      title="Customer risk profile"
      description="Risk classification is the value stored for this customer. Contact details are masked on this screen, and identity numbers are shown only in the masked form returned by the customer service."
    >
      <FactList
        group="case-risk"
        figures={[
          { label: 'Case risk classification', value: labelOf(workspace.detail.complianceCase.riskClassification) },
          { label: 'Customer id', value: textOr(customerId) },
        ]}
      />
      {workspace.canViewCustomer ? null : (
        <Alert severity="info">The customer profile needs customer view permission. The case risk classification above is still available.</Alert>
      )}
      {workspace.canViewCustomer ? (
        <QueryState
          isLoading={customer.isLoading}
          error={customer.error}
          onRetry={() => void customer.refetch()}
          loadingLabel="Loading the customer risk profile"
          title="The customer risk profile could not be loaded"
        >
          {profile ? (
            <FactList
              group="customer-risk"
              figures={[
                { label: 'Customer reference', value: textOr(profile.customerReference) },
                { label: 'Customer', value: textOr(profile.displayName) },
                { label: 'Email', value: maskEmail(profile.email) },
                { label: 'Phone', value: maskPhone(profile.phoneNumber) },
                { label: 'KYC status', value: labelOf(profile.kycStatus) },
                { label: 'Customer risk classification', value: labelOf(profile.riskClassification) },
                { label: 'Compliance hold', value: yesNo(profile.complianceHold) },
                { label: 'Compliance hold reason', value: profile.complianceHoldReason ? redactLongNumbers(profile.complianceHoldReason) : 'Not supplied' },
                { label: 'Blacklisted', value: yesNo(profile.blacklisted) },
                { label: 'BVN', value: maskIdentity(profile.individual?.bvnMasked) },
                { label: 'NIN', value: maskIdentity(profile.individual?.ninMasked) },
                { label: 'Tax number', value: maskIdentity(profile.sme?.taxIdentificationNumberMasked) },
              ]}
            />
          ) : null}
        </QueryState>
      ) : null}
      {workspace.canViewCustomer ? (
        <QueryState
          isLoading={screening.isLoading}
          error={screening.error}
          onRetry={() => void screening.refetch()}
          loadingLabel="Loading screening results"
          title="Screening results could not be loaded"
        >
          <Stack spacing={1.5}>
            <Typography variant="h3" component="h2">
              Screening
            </Typography>
            <FactList
              group="screening-risk"
              figures={[
                { label: 'Screening risk classification', value: labelOf(screening.data?.riskClassification) },
                { label: 'Screening risk score', value: screening.data?.riskScore == null ? 'Not supplied' : String(screening.data.riskScore) },
              ]}
            />
            {results.length === 0 ? <Typography>No screening results were returned.</Typography> : null}
            {results.map((result) => (
              <Stack key={result.id} spacing={0.5}>
                <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                  <Typography sx={{ fontWeight: 600 }}>{labelOf(result.screeningType)}</Typography>
                  {result.outcome ? <StatusChip status={result.outcome} /> : null}
                </Stack>
                <Typography color="text.secondary">
                  {textOr(result.provider, 'Provider not supplied')} · {formatWhen(result.screenedAt)}
                </Typography>
                <Typography>{result.detail ? redactLongNumbers(result.detail) : 'No detail was returned.'}</Typography>
              </Stack>
            ))}
          </Stack>
        </QueryState>
      ) : null}
    </CaseSection>
  )
}
