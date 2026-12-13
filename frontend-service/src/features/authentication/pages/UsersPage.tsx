import { Button, MenuItem, Stack, Table, TableBody, TableCell, TableHead, TableRow, TextField } from '@mui/material'
import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Link as RouterLink } from 'react-router'
import { EmptyState } from '../../../components/feedback/EmptyState'
import { ErrorState } from '../../../components/feedback/ErrorState'
import { LoadingState } from '../../../components/feedback/LoadingState'
import { StatusChip } from '../../../components/feedback/StatusChip'
import { PageHeader } from '../../../components/navigation/PageHeader'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { listUsers } from '../../../services/userAdminService'
import { formErrorMessage } from '../../../utils/forms'
import { isUuid } from '../../../utils/ids'
import { maskEmail, maskValue } from '../../../utils/mask'
import { useAuth } from '../hooks/useAuth'

function accountName(fullName?: string | null, businessName?: string | null, id?: string): string {
  return fullName || businessName || id || 'Account'
}

export function UsersPage() {
  useDocumentTitle('Users')
  const { user } = useAuth()
  const [page, setPage] = useState(0)
  const size = 20
  const [principalType, setPrincipalType] = useState<'' | 'STAFF' | 'CUSTOMER'>('')
  const [branchId, setBranchId] = useState('')
  const branchFilter = branchId.trim()
  const branchReady = branchFilter.length === 0 || isUuid(branchFilter)
  const query = useQuery({
    queryKey: ['admin', 'users', principalType, branchReady ? branchFilter : '', page, size],
    queryFn: () =>
      listUsers({
        principalType: principalType || undefined,
        branchId: branchFilter || undefined,
        page,
        size,
      }),
    enabled: branchReady,
  })

  return (
    <>
      <PageHeader
        title="Users"
        description="Accounts you can administer. Email addresses and phone numbers are masked. You cannot change your own account here."
        actions={
          <Button component={RouterLink} to="/staff/users/new" variant="contained">
            Create staff user
          </Button>
        }
      />
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ mb: 2 }}>
        <TextField
          select
          label="Account type"
          value={principalType}
          onChange={(event) => {
            setPrincipalType(event.target.value as '' | 'STAFF' | 'CUSTOMER')
            setPage(0)
          }}
          sx={{ minWidth: 180 }}
        >
          <MenuItem value="">All</MenuItem>
          <MenuItem value="STAFF">Staff</MenuItem>
          <MenuItem value="CUSTOMER">Customer</MenuItem>
        </TextField>
        <TextField
          label="Branch id"
          value={branchId}
          onChange={(event) => {
            setBranchId(event.target.value)
            setPage(0)
          }}
          error={branchFilter.length > 0 && !branchReady}
          helperText={
            branchFilter.length > 0 && !branchReady
              ? 'Enter a branch id'
              : 'Optional. The API has no branch directory, so filter with a branch id.'
          }
          sx={{ minWidth: 280, flex: 1 }}
        />
      </Stack>
      {query.isLoading ? <LoadingState label="Loading accounts" /> : null}
      {query.isError ? (
        <ErrorState title="Accounts could not be loaded" message={formErrorMessage(query.error, 'The account list failed')} onRetry={() => void query.refetch()} />
      ) : null}
      {query.data && query.data.items.length === 0 ? (
        <EmptyState title="No accounts" description="Nothing matched these filters in the branches you can access." />
      ) : null}
      {query.data && query.data.items.length > 0 ? (
        <Stack spacing={1} sx={{ overflowX: 'auto' }}>
          <Table size="small" aria-label="Users">
            <TableHead>
              <TableRow>
                <TableCell>Name</TableCell>
                <TableCell>Type</TableCell>
                <TableCell>Contact</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Roles</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {query.data.items.map((account) => {
                const name = accountName(account.fullName, account.businessName, account.id)
                const ownAccount = account.id === user?.id
                return (
                  <TableRow key={account.id}>
                    <TableCell>{name}</TableCell>
                    <TableCell>{account.principalType}</TableCell>
                    <TableCell>
                      {account.email ? maskEmail(account.email) : '—'}
                      {account.phoneNumber ? ` · ${maskValue(account.phoneNumber)}` : ''}
                    </TableCell>
                    <TableCell>
                      <StatusChip status={account.status} />
                    </TableCell>
                    <TableCell>{account.roles.length > 0 ? account.roles.join(', ') : '—'}</TableCell>
                    <TableCell align="right">
                      <Stack direction="row" spacing={1} sx={{ justifyContent: 'flex-end' }}>
                        {ownAccount ? null : (
                          <Button component={RouterLink} to={`/staff/users/${account.id}`} size="small" aria-label={`Edit ${name}`}>
                            Edit
                          </Button>
                        )}
                        <Button
                          component={RouterLink}
                          to={`/staff/users/${account.id}/sessions`}
                          size="small"
                          aria-label={`Sessions for ${name}`}
                        >
                          Sessions
                        </Button>
                      </Stack>
                      {ownAccount ? 'Your account' : null}
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
          <Stack direction="row" spacing={1} sx={{ justifyContent: 'flex-end', alignItems: 'center' }}>
            <Button type="button" disabled={page === 0} onClick={() => setPage((current) => current - 1)}>
              Previous
            </Button>
            <Button
              type="button"
              disabled={(page + 1) * size >= query.data.total}
              onClick={() => setPage((current) => current + 1)}
            >
              Next
            </Button>
          </Stack>
        </Stack>
      ) : null}
    </>
  )
}
