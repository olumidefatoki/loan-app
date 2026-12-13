import { Button, Card, CardContent, Stack, Typography } from '@mui/material'
import { useQueries, useQuery } from '@tanstack/react-query'
import { Link as RouterLink } from 'react-router'
import { EmptyState } from '../../../components/feedback/EmptyState'
import { ErrorState } from '../../../components/feedback/ErrorState'
import { LoadingState } from '../../../components/feedback/LoadingState'
import { StatusChip } from '../../../components/feedback/StatusChip'
import { PageHeader } from '../../../components/navigation/PageHeader'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { formErrorMessage } from '../../../utils/forms'
import { hasPermission } from '../../../utils/permissions'
import { useAuth } from '../../authentication/hooks/useAuth'
import { FactsList } from '../components/FactsList'
import { labelOf, maskedContact, textOr } from '../labels'
import { searchCustomers } from '../services/customerApi'
import type { CustomerSearchQuery } from '../types'

const COUNTS: { id: string; label: string; query: CustomerSearchQuery }[] = [
  { id: 'all', label: 'Customers', query: {} },
  { id: 'individual', label: 'Individuals', query: { customerType: 'INDIVIDUAL' } },
  { id: 'sme', label: 'SME', query: { customerType: 'SME' } },
  { id: 'pending', label: 'Pending', query: { status: 'PENDING' } },
  { id: 'active', label: 'Active', query: { status: 'ACTIVE' } },
  { id: 'blacklisted', label: 'Blacklisted', query: { status: 'BLACKLISTED' } },
]

export function CustomerDashboardPage() {
  useDocumentTitle('Customers')
  const { user } = useAuth()
  const canCreate = hasPermission(user?.permissions, 'CUSTOMER_CREATE')
  const counts = useQueries({
    queries: COUNTS.map((item) => ({
      queryKey: ['customers', 'count', item.id],
      queryFn: () => searchCustomers({ ...item.query, page: 0, size: 1 }),
    })),
  })
  const sample = useQuery({
    queryKey: ['customers', 'sample'],
    queryFn: () => searchCustomers({ page: 0, size: 5 }),
  })
  const failed = counts.find((query) => query.isError)

  return (
    <>
      <PageHeader
        title="Customers"
        description="Customer records in the branches you can access. Identity numbers stay masked."
        actions={
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
            <Button component={RouterLink} to="/staff/customers/directory" variant="outlined">
              Customer listing
            </Button>
            {canCreate ? (
              <Button component={RouterLink} to="/staff/customers/new" variant="contained">
                Register customer
              </Button>
            ) : null}
          </Stack>
        }
      />
      {counts.some((query) => query.isLoading) ? <LoadingState label="Loading the customer dashboard" /> : null}
      {failed ? (
        <ErrorState
          title="The customer dashboard could not be loaded"
          message={formErrorMessage(failed.error, 'Try again in a moment.')}
          onRetry={() => {
            for (const query of counts) {
              void query.refetch()
            }
          }}
        />
      ) : null}
      {counts.every((query) => query.isSuccess) ? (
        <Card sx={{ mb: 2 }}>
          <CardContent>
            <FactsList
              group="customer-dashboard"
              facts={COUNTS.map((item, index) => ({
                label: item.label,
                value: textOr(counts[index]?.data?.total),
              }))}
            />
          </CardContent>
        </Card>
      ) : null}
      <Stack spacing={1.5}>
        <Typography variant="h3" component="h2">
          Customers in your branches
        </Typography>
        {sample.isLoading ? <LoadingState label="Loading customers" /> : null}
        {sample.isError ? (
          <ErrorState
            title="Customers could not be loaded"
            message={formErrorMessage(sample.error, 'Try again in a moment.')}
            onRetry={() => void sample.refetch()}
          />
        ) : null}
        {sample.data && sample.data.items.length === 0 ? (
          <EmptyState title="No customers" description="Register a customer to start onboarding." />
        ) : null}
        {sample.data?.items.map((customer) => (
          <Card key={customer.id}>
            <CardContent>
              <Stack spacing={1}>
                <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                  <Typography sx={{ fontWeight: 600 }}>{customer.displayName}</Typography>
                  <StatusChip status={customer.status} />
                  <StatusChip status={customer.kycStatus} />
                </Stack>
                <Typography color="text.secondary">
                  {customer.customerReference} · {labelOf(customer.customerType)} · {maskedContact(customer.email, customer.phoneNumber)}
                </Typography>
                <Button component={RouterLink} to={`/staff/customers/${customer.id}`} size="small" sx={{ alignSelf: 'flex-start' }}>
                  Open profile
                </Button>
              </Stack>
            </CardContent>
          </Card>
        ))}
      </Stack>
    </>
  )
}
