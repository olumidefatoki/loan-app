import { Button, Card, CardContent, Stack, Typography } from '@mui/material'
import { Link as RouterLink } from 'react-router'
import { EmptyState } from '../../components/feedback/EmptyState'
import { PageHeader } from '../../components/navigation/PageHeader'
import { StatusChip } from '../../components/feedback/StatusChip'
import { useAuth } from '../../features/authentication/hooks/useAuth'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'

export function CustomerHomePage() {
  useDocumentTitle('Home')
  const { user } = useAuth()
  const name = user?.fullName || user?.businessName || 'there'
  return (
    <>
      <PageHeader
        title={`Hello, ${name}`}
        description="Applications, offers, and loan accounts load from the bank. Balances are on the Loans screen, using the figures the loan account service returns."
      />
      <Stack spacing={2}>
        <Card>
          <CardContent>
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
              <Typography sx={{ fontWeight: 600 }}>{user?.customerType ?? 'Customer'}</Typography>
              {user?.status ? <StatusChip status={user.status} /> : null}
            </Stack>
            <Typography color="text.secondary" sx={{ mt: 1 }}>
              Email {user?.emailVerified ? 'verified' : 'not verified'} · Phone {user?.phoneVerified ? 'verified' : 'not verified'}
            </Typography>
          </CardContent>
        </Card>
        <EmptyState
          title="Loan accounts are on the Loans screen"
          description="Open Loans for schedules, repayments, and balances returned by the bank. This home screen does not show sample balances."
        />
        <Button component={RouterLink} to="/customer/loans" variant="contained" sx={{ alignSelf: 'flex-start' }}>
          Loan accounts
        </Button>
      </Stack>
    </>
  )
}
