import { Button, Card, CardContent, Stack, Typography } from '@mui/material'
import { Link as RouterLink } from 'react-router'
import { PageHeader } from '../../../components/navigation/PageHeader'
import { StatusChip } from '../../../components/feedback/StatusChip'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { getSessionId } from '../../../store/sessionStore'
import { maskEmail, maskValue } from '../../../utils/mask'
import { useAuth } from '../hooks/useAuth'

export function ProfilePage() {
  useDocumentTitle('Profile')
  const { user } = useAuth()
  if (!user) {
    return null
  }
  const name = user.fullName || user.businessName || 'Signed in'
  const sessionId = getSessionId()
  const changePasswordTo = user.principalType === 'CUSTOMER' ? '/customer/change-password' : '/staff/change-password'
  return (
    <>
      <PageHeader title="Profile" description="Details from your signed-in session." />
      <Card>
        <CardContent>
          <Stack spacing={1.5}>
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
              <Typography variant="h3" component="h2">
                {name}
              </Typography>
              <StatusChip status={user.status} />
            </Stack>
            {user.customerType ? <Typography color="text.secondary">{user.customerType}</Typography> : null}
            {user.businessName && user.fullName ? <Typography>{user.businessName}</Typography> : null}
            {user.email ? <Typography>Email {maskEmail(user.email)}</Typography> : null}
            {user.phoneNumber ? <Typography>Phone {maskValue(user.phoneNumber)}</Typography> : null}
            <Typography color="text.secondary">
              Email {user.emailVerified ? 'verified' : 'not verified'} · Phone {user.phoneVerified ? 'verified' : 'not verified'}
            </Typography>
            {user.roles.length > 0 ? (
              <Typography color="text.secondary">Roles {user.roles.join(', ')}</Typography>
            ) : null}
            {user.principalType === 'STAFF' && user.passwordExpiresAt ? (
              <Typography color="text.secondary">Password expiry {new Date(user.passwordExpiresAt).toLocaleString()}</Typography>
            ) : null}
            {sessionId ? <Typography color="text.secondary">This browser session {sessionId}</Typography> : null}
            <Button component={RouterLink} to={changePasswordTo} variant="outlined">
              Change password
            </Button>
            {user.principalType === 'STAFF' ? (
              <Typography color="text.secondary">
                {user.branchIds.length > 0
                  ? `${user.branchIds.length} assigned ${user.branchIds.length === 1 ? 'branch' : 'branches'}`
                  : 'Branch scope is applied by the server'}
              </Typography>
            ) : null}
          </Stack>
        </CardContent>
      </Card>
    </>
  )
}
