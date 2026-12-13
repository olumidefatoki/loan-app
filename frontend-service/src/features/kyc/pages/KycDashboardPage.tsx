import { Button, Card, CardContent, Stack, Typography } from '@mui/material'
import { useQuery } from '@tanstack/react-query'
import { Link as RouterLink } from 'react-router'
import { EmptyState } from '../../../components/feedback/EmptyState'
import { ErrorState } from '../../../components/feedback/ErrorState'
import { LoadingState } from '../../../components/feedback/LoadingState'
import { StatusChip } from '../../../components/feedback/StatusChip'
import { PageHeader } from '../../../components/navigation/PageHeader'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { formErrorMessage } from '../../../utils/forms'
import { labelOf, maskedContact } from '../../customers/labels'
import { searchCustomers } from '../../customers/services/customerApi'

export function KycDashboardPage() {
  useDocumentTitle('KYC')
  const query = useQuery({
    queryKey: ['customers', 'kyc-board'],
    queryFn: () => searchCustomers({ page: 0, size: 20 }),
  })

  return (
    <>
      <PageHeader
        title="KYC verification"
        description="Verification status for customers in your branches. Open a customer to review identity checks, screening, and the bank's decision."
        actions={
          <Button component={RouterLink} to="/staff/customers/directory" variant="outlined">
            Search customers
          </Button>
        }
      />
      {query.isLoading ? <LoadingState label="Loading KYC status" /> : null}
      {query.isError ? (
        <ErrorState
          title="KYC status could not be loaded"
          message={formErrorMessage(query.error, 'Try again in a moment.')}
          onRetry={() => void query.refetch()}
        />
      ) : null}
      {query.data && query.data.items.length === 0 ? (
        <EmptyState title="No customers" description="Customers appear here after they are registered." />
      ) : null}
      <Stack spacing={1.5}>
        {query.data?.items.map((customer) => (
          <Card key={customer.id}>
            <CardContent>
              <Stack spacing={1}>
                <Stack direction="row" spacing={1} useFlexGap sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
                  <Typography sx={{ fontWeight: 600 }}>{customer.displayName}</Typography>
                  <StatusChip status={customer.kycStatus} />
                  {customer.complianceHold ? <StatusChip status="COMPLIANCE_HOLD" /> : null}
                </Stack>
                <Typography color="text.secondary">
                  {customer.customerReference} · {labelOf(customer.customerType)} · {maskedContact(customer.email, customer.phoneNumber)}
                </Typography>
                <Button component={RouterLink} to={`/staff/kyc/${customer.id}`} size="small" sx={{ alignSelf: 'flex-start' }} aria-label={`Review ${customer.displayName}`}>
                  Review KYC
                </Button>
              </Stack>
            </CardContent>
          </Card>
        ))}
      </Stack>
    </>
  )
}
