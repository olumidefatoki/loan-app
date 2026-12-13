import { Alert, Button, Stack, Table, TableBody, TableCell, TableHead, TableRow } from '@mui/material'
import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { useParams } from 'react-router'
import { ConfirmDialog } from '../../../components/feedback/ConfirmDialog'
import { ErrorState } from '../../../components/feedback/ErrorState'
import { LoadingState } from '../../../components/feedback/LoadingState'
import { StatusChip } from '../../../components/feedback/StatusChip'
import { PageHeader } from '../../../components/navigation/PageHeader'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { getUser, listSessions, revokeSessions } from '../../../services/userAdminService'
import { formErrorMessage } from '../../../utils/forms'
import { formatTimestamp } from '../../../utils/time'
import { useAuth } from '../hooks/useAuth'

export function UserSessionsPage() {
  useDocumentTitle('User sessions')
  const { userId = '' } = useParams()
  const { user } = useAuth()
  const ownAccount = userId === user?.id
  const accountQuery = useQuery({
    queryKey: ['admin', 'users', userId],
    queryFn: () => getUser(userId),
    enabled: userId.length > 0,
  })
  const sessionsQuery = useQuery({
    queryKey: ['admin', 'users', userId, 'sessions'],
    queryFn: () => listSessions(userId),
    enabled: userId.length > 0,
  })
  const [open, setOpen] = useState(false)
  const [revoking, setRevoking] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const name = accountQuery.data?.fullName || accountQuery.data?.businessName || 'Account'

  async function revoke() {
    setRevoking(true)
    setFormError(null)
    try {
      const response = await revokeSessions(userId)
      setNotice(response.message)
      setOpen(false)
      await sessionsQuery.refetch()
    } catch (error) {
      setFormError(formErrorMessage(error, 'The sessions could not be revoked'))
    } finally {
      setRevoking(false)
    }
  }

  return (
    <>
      <PageHeader
        title="Sessions"
        description={
          ownAccount
            ? 'These are your recent sessions. Sign out to revoke the session in this browser. An administrator cannot revoke their own sessions from this screen.'
            : 'Recent sessions for this account, up to the 50 returned by the API. Revoking signs the person out of every session.'
        }
        breadcrumbs={[
          { label: 'Users', to: '/staff/users' },
          { label: name, to: ownAccount ? undefined : `/staff/users/${userId}` },
          { label: 'Sessions' },
        ]}
        actions={
          ownAccount ? null : (
            <Button color="error" variant="outlined" onClick={() => setOpen(true)}>
              Revoke sessions
            </Button>
          )
        }
      />
      <Stack spacing={2}>
        {notice ? <Alert severity="success">{notice}</Alert> : null}
        {formError ? <Alert severity="error">{formError}</Alert> : null}
        {sessionsQuery.isLoading ? <LoadingState label="Loading sessions" /> : null}
        {sessionsQuery.isError ? (
          <ErrorState
            title="Sessions could not be loaded"
            message={formErrorMessage(sessionsQuery.error, 'The session list failed')}
            onRetry={() => void sessionsQuery.refetch()}
          />
        ) : null}
        {sessionsQuery.data ? (
          <Stack sx={{ overflowX: 'auto' }}>
            <Table size="small" aria-label="Sessions">
              <TableHead>
                <TableRow>
                  <TableCell>Status</TableCell>
                  <TableCell>Created</TableCell>
                  <TableCell>Last seen</TableCell>
                  <TableCell>Expires</TableCell>
                  <TableCell>Address</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {sessionsQuery.data.map((session) => (
                  <TableRow key={session.id}>
                    <TableCell>
                      <StatusChip status={session.status} />
                    </TableCell>
                    <TableCell>{formatTimestamp(session.createdAt)}</TableCell>
                    <TableCell>{formatTimestamp(session.lastSeenAt)}</TableCell>
                    <TableCell>{formatTimestamp(session.expiresAt)}</TableCell>
                    <TableCell>{session.ipAddress || '—'}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Stack>
        ) : null}
      </Stack>
      <ConfirmDialog
        open={open}
        title="Revoke sessions"
        description="Every active session for this account will be signed out."
        confirmLabel="Revoke sessions"
        destructive
        loading={revoking}
        onClose={() => setOpen(false)}
        onConfirm={() => void revoke()}
      />
    </>
  )
}
