import { Alert, Link as MuiLink, Stack } from '@mui/material'
import { useEffect } from 'react'
import { Link as RouterLink, useLocation } from 'react-router'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { consumeSessionEnd } from '../../../store/sessionStore'
import type { PrincipalType } from '../../../types/auth'
import { readStateString } from '../../../utils/locationState'
import { AuthCard } from '../components/AuthCard'

function readPrincipal(state: unknown): PrincipalType | null {
  const principal = readStateString(state, 'principal')
  if (principal === 'STAFF' || principal === 'CUSTOMER') {
    return principal
  }
  return null
}

export function SessionExpiredPage() {
  useDocumentTitle('Session expired')
  const location = useLocation()
  const principal = readPrincipal(location.state)
  const staff = principal !== 'CUSTOMER'
  const customer = principal !== 'STAFF'

  useEffect(() => {
    consumeSessionEnd()
  }, [])

  return (
    <AuthCard
      title="Session expired"
      subtitle="Your session has ended. Sign in again to continue. This happens when the refresh token expires, is reused, or is revoked."
    >
      <Stack spacing={2}>
        <Alert severity="warning">You will need to enter your password again. Unsaved work on protected pages was not kept.</Alert>
        {staff ? (
          <MuiLink component={RouterLink} to="/staff/login">
            Staff sign in
          </MuiLink>
        ) : null}
        {customer ? (
          <MuiLink component={RouterLink} to="/customer/login">
            Customer sign in
          </MuiLink>
        ) : null}
      </Stack>
    </AuthCard>
  )
}
