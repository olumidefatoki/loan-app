import { Card, CardContent, Stack, Typography } from '@mui/material'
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
        description="Applications, offers, and loans will show here when those services are connected. Sample balances are not shown."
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
          title="No live lending records on this screen"
          description="Open Applications, Offers, or Loans when you are ready. Those screens stay empty until they call the bank API."
        />
      </Stack>
    </>
  )
}
