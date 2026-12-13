import { Stack } from '@mui/material'
import { Outlet } from 'react-router'
import { ErrorState } from '../../../components/feedback/ErrorState'
import { LoadingState } from '../../../components/feedback/LoadingState'
import { StatusChip } from '../../../components/feedback/StatusChip'
import { PageHeader } from '../../../components/navigation/PageHeader'
import { formErrorMessage } from '../../../utils/forms'
import { SectionNav } from '../../customers/components/SectionNav'
import { StageChip } from '../../customers/components/StageChip'
import { useCustomerBundle } from '../../customers/hooks/useCustomerBundle'
import { maskedContact } from '../../customers/labels'

export function KycWorkspace() {
  const bundle = useCustomerBundle({ documents: true })
  if (!bundle.customerId) {
    return <ErrorState title="Customer not found" message="The customer id is not valid." />
  }
  if (bundle.customerQuery.isLoading || bundle.kycQuery.isLoading) {
    return <LoadingState label="Loading KYC" />
  }
  if (bundle.kycQuery.isError) {
    return (
      <ErrorState
        title="KYC could not be loaded"
        message={formErrorMessage(bundle.kycQuery.error, 'Try again in a moment.')}
        onRetry={() => void bundle.kycQuery.refetch()}
      />
    )
  }
  if (bundle.customerQuery.isError || !bundle.customer || !bundle.kyc || !bundle.stage) {
    return (
      <ErrorState
        title="KYC could not be loaded"
        message={formErrorMessage(bundle.customerQuery.error ?? bundle.kycQuery.error, 'Try again in a moment.')}
        onRetry={() => {
          void bundle.customerQuery.refetch()
          void bundle.kycQuery.refetch()
        }}
      />
    )
  }

  const customerId = bundle.customerId
  return (
    <>
      <PageHeader
        title={`${bundle.customer.displayName} KYC`}
        description={`${bundle.customer.customerReference} · ${maskedContact(bundle.customer.email, bundle.customer.phoneNumber)}`}
        breadcrumbs={[
          { label: 'KYC', to: '/staff/kyc' },
          { label: bundle.customer.displayName },
        ]}
        actions={
          <Stack direction="row" spacing={1}>
            <StageChip stage={bundle.stage} />
            <StatusChip status={bundle.kyc?.kycStatus ?? bundle.customer.kycStatus} />
          </Stack>
        }
      />
      <SectionNav
        label="KYC sections"
        sections={[
          { label: 'Review', to: `/staff/kyc/${customerId}`, end: true },
          { label: 'BVN', to: `/staff/kyc/${customerId}/bvn` },
          { label: 'NIN', to: `/staff/kyc/${customerId}/nin` },
          { label: 'CAC', to: `/staff/kyc/${customerId}/cac` },
          { label: 'Screening', to: `/staff/kyc/${customerId}/screening` },
          { label: 'Bank account', to: `/staff/kyc/${customerId}/accounts` },
          { label: 'Decision', to: `/staff/kyc/${customerId}/decision` },
        ]}
      />
      <Outlet />
    </>
  )
}
