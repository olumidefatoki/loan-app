import { Button, Stack } from '@mui/material'
import { Link as RouterLink, Navigate } from 'react-router'
import { LoadingState } from '../../components/feedback/LoadingState'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'
import { AuthCard } from '../../features/authentication/components/AuthCard'
import { useAuth } from '../../features/authentication/hooks/useAuth'

export function PortalChoicePage() {
  useDocumentTitle('Sign in')
  const { status, user } = useAuth()
  if (status === 'unknown') {
    return <LoadingState label="Checking your session" />
  }
  if (user?.principalType === 'STAFF') {
    return <Navigate to="/staff" replace />
  }
  if (user?.principalType === 'CUSTOMER') {
    return <Navigate to="/customer" replace />
  }
  return (
    <AuthCard title="Choose how you sign in" subtitle="Staff and customers use different sign-in paths.">
      <Stack spacing={1.5}>
        <Button component={RouterLink} to="/staff/login" variant="contained">
          Staff sign in
        </Button>
        <Button component={RouterLink} to="/customer/login" variant="outlined">
          Customer sign in
        </Button>
      </Stack>
    </AuthCard>
  )
}
