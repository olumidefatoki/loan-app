import { Stack } from '@mui/material'
import { Outlet } from 'react-router'
import { ErrorState } from '../../../components/feedback/ErrorState'
import { LoadingState } from '../../../components/feedback/LoadingState'
import { StatusChip } from '../../../components/feedback/StatusChip'
import { PageHeader } from '../../../components/navigation/PageHeader'
import { formErrorMessage } from '../../../utils/forms'
import { SectionNav } from '../components/SectionNav'
import { StageChip } from '../components/StageChip'
import { WorkflowSteps } from '../components/WorkflowSteps'
import { useCustomerBundle } from '../hooks/useCustomerBundle'
import { maskedContact } from '../labels'
import { workflowLinks } from '../workflow'

export function CustomerWorkspace() {
  const bundle = useCustomerBundle({ documents: true })
  if (!bundle.customerId) {
    return <ErrorState title="Customer not found" message="The customer id is not valid." />
  }
  if (bundle.customerQuery.isLoading) {
    return <LoadingState label="Loading the customer" />
  }
  if (bundle.customerQuery.isError || !bundle.customer || !bundle.stage) {
    return (
      <ErrorState
        title="The customer could not be loaded"
        message={formErrorMessage(bundle.customerQuery.error, 'Try again in a moment.')}
        onRetry={() => void bundle.customerQuery.refetch()}
      />
    )
  }

  const customer = bundle.customer
  const customerId = bundle.customerId
  const onboarding =
    customer.customerType === 'SME'
      ? `/staff/customers/${customerId}/onboarding/sme`
      : `/staff/customers/${customerId}/onboarding/individual`
  const steps = bundle.documentsQuery.isSuccess ? workflowLinks(customerId, customer, bundle.documents, bundle.kyc) : []

  return (
    <>
      <PageHeader
        title={customer.displayName}
        description={`${customer.customerReference} · ${maskedContact(customer.email, customer.phoneNumber)}`}
        breadcrumbs={[
          { label: 'Customers', to: '/staff/customers' },
          { label: customer.displayName },
        ]}
        actions={
          <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap' }}>
            <StageChip stage={bundle.stage} />
            <StatusChip status={customer.status} />
            <StatusChip status={customer.kycStatus} />
          </Stack>
        }
      />
      {steps.length > 0 ? <WorkflowSteps steps={steps} /> : null}
      <SectionNav
        label="Customer sections"
        sections={[
          { label: 'Profile', to: `/staff/customers/${customerId}`, end: true },
          { label: 'Edit', to: `/staff/customers/${customerId}/edit` },
          { label: 'Documents', to: `/staff/customers/${customerId}/documents` },
          { label: 'Directors and owners', to: `/staff/customers/${customerId}/parties` },
          { label: 'Onboarding', to: onboarding },
          { label: 'KYC', to: `/staff/kyc/${customerId}` },
          ...(bundle.canAudit ? [{ label: 'Activity', to: `/staff/customers/${customerId}/activity` }] : []),
        ]}
      />
      <Outlet />
    </>
  )
}
