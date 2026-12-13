import { Alert, Button, MenuItem, Stack, TextField } from '@mui/material'
import { zodResolver } from '@hookform/resolvers/zod'
import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { Link as RouterLink, useParams } from 'react-router'
import { ConfirmDialog } from '../../../components/feedback/ConfirmDialog'
import { ErrorState } from '../../../components/feedback/ErrorState'
import { LoadingState } from '../../../components/feedback/LoadingState'
import { FormActions } from '../../../components/forms/FormActions'
import { FormSection } from '../../../components/forms/FormSection'
import { RhfTextField } from '../../../components/forms/RhfTextField'
import { PageHeader } from '../../../components/navigation/PageHeader'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { assignRoles, disableUser, getUser, listRoles, updateUser } from '../../../services/userAdminService'
import type { MfaSetup, RoleResponse } from '../../../types/access'
import type { UserResponse } from '../../../types/auth'
import { applyApiFieldErrors, formErrorMessage } from '../../../utils/forms'
import { parseIdList } from '../../../utils/ids'
import { hasPermission } from '../../../utils/permissions'
import { CodeChecklist } from '../components/CodeChecklist'
import { MfaSetupPanel } from '../components/MfaSetupPanel'
import { useAuth } from '../hooks/useAuth'
import { assignRolesSchema, selectedRoleCodes, updateUserSchema, type AssignRolesValues, type UpdateUserValues } from '../schemas/adminSchemas'

export function EditUserPage() {
  useDocumentTitle('Edit user')
  const { userId = '' } = useParams()
  const query = useQuery({
    queryKey: ['admin', 'users', userId],
    queryFn: () => getUser(userId),
    enabled: userId.length > 0,
  })

  if (query.isLoading) {
    return <LoadingState label="Loading the account" />
  }
  if (query.isError || !query.data) {
    return (
      <ErrorState
        title="The account could not be loaded"
        message={formErrorMessage(query.error, 'This account is not available')}
        onRetry={() => void query.refetch()}
      />
    )
  }

  return <UserEditor key={query.data.id} account={query.data} onChanged={() => void query.refetch()} />
}

function UserEditor({ account, onChanged }: { account: UserResponse; onChanged: () => void }) {
  const { user } = useAuth()
  const ownAccount = account.id === user?.id
  const canListRoles = hasPermission(user?.permissions, 'SYSTEM_CONFIGURE')
  const rolesQuery = useQuery({
    queryKey: ['admin', 'roles'],
    queryFn: listRoles,
    enabled: canListRoles && !ownAccount,
  })
  const [formError, setFormError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [mfaSetup, setMfaSetup] = useState<MfaSetup | null>(null)
  const [confirmDisable, setConfirmDisable] = useState(false)
  const [disabling, setDisabling] = useState(false)
  const [branchIds, setBranchIds] = useState(account.branchIds)
  const name = account.fullName || account.businessName || 'Account'
  const profile = useForm<UpdateUserValues>({
    resolver: zodResolver(updateUserSchema),
    defaultValues: {
      fullName: account.fullName ?? '',
      email: account.email ?? '',
      phoneNumber: account.phoneNumber ?? '',
      businessName: account.businessName ?? '',
      status: account.status === 'DISABLED' ? 'DISABLED' : 'ACTIVE',
      branchText: account.branchIds.join('\n'),
      primaryBranchId: account.branchIds[0] ?? '',
    },
  })
  const rolesForm = useForm<AssignRolesValues>({
    resolver: zodResolver(assignRolesSchema),
    defaultValues: { roleText: canListRoles ? '' : account.roles.join(', '), selectedRoleCodes: canListRoles ? account.roles : [] },
  })

  async function saveProfile(values: UpdateUserValues) {
    setFormError(null)
    setNotice(null)
    const branches = parseIdList(values.branchText)
    const primary = values.primaryBranchId.trim()
    try {
      await updateUser(account.id, {
        fullName: values.fullName || undefined,
        email: values.email || undefined,
        phoneNumber: values.phoneNumber || undefined,
        businessName: account.principalType === 'CUSTOMER' ? values.businessName || undefined : undefined,
        status: values.status,
        branchIds: branches,
        primaryBranchId: primary || undefined,
      })
      setNotice('Account updated')
      onChanged()
    } catch (error) {
      applyApiFieldErrors(error, profile.setError)
      setFormError(formErrorMessage(error, 'The account could not be updated'))
    }
  }

  async function saveRoles(values: AssignRolesValues) {
    setFormError(null)
    setNotice(null)
    try {
      const response = await assignRoles(account.id, selectedRoleCodes(values.roleText, values.selectedRoleCodes))
      setNotice('Roles updated')
      setMfaSetup(response.mfaSetup ?? null)
      onChanged()
    } catch (error) {
      applyApiFieldErrors(error, rolesForm.setError)
      setFormError(formErrorMessage(error, 'The roles could not be updated'))
    }
  }

  async function deactivate() {
    setDisabling(true)
    setFormError(null)
    try {
      await disableUser(account.id)
      setNotice('Account disabled and sessions revoked')
      profile.setValue('status', 'DISABLED')
      setConfirmDisable(false)
      onChanged()
    } catch (error) {
      setFormError(formErrorMessage(error, 'The account could not be disabled'))
    } finally {
      setDisabling(false)
    }
  }

  return (
    <>
      <PageHeader
        title={name}
        description={ownAccount ? 'You can view this account, and you cannot administer it.' : 'Update the profile, status, branches, and roles.'}
        breadcrumbs={[
          { label: 'Users', to: '/staff/users' },
          { label: name },
        ]}
        actions={
          <Button component={RouterLink} to={`/staff/users/${account.id}/sessions`} variant="outlined">
            Sessions
          </Button>
        }
      />
      <Stack spacing={2} sx={{ maxWidth: 720 }}>
        {ownAccount ? <Alert severity="info">You cannot administer your own account.</Alert> : null}
        {formError ? <Alert severity="error">{formError}</Alert> : null}
        {notice ? <Alert severity="success">{notice}</Alert> : null}
        {mfaSetup ? <MfaSetupPanel setup={mfaSetup} /> : null}
        <Stack component="form" spacing={2} onSubmit={profile.handleSubmit(saveProfile)} noValidate>
          <FormSection title="Profile" description="Saving a disabled status does not revoke sessions.">
            <RhfTextField name="fullName" control={profile.control} label="Full name" autoComplete="off" disabled={ownAccount} />
            <RhfTextField name="email" control={profile.control} label="Email" autoComplete="off" disabled={ownAccount} />
            <RhfTextField name="phoneNumber" control={profile.control} label="Phone number" autoComplete="off" inputMode="tel" disabled={ownAccount} />
            {account.principalType === 'CUSTOMER' ? (
              <RhfTextField name="businessName" control={profile.control} label="Business name" autoComplete="off" disabled={ownAccount} />
            ) : null}
            <Controller
              name="status"
              control={profile.control}
              render={({ field }) => (
                <TextField {...field} select label="Status" disabled={ownAccount}>
                  <MenuItem value="ACTIVE">Active</MenuItem>
                  <MenuItem value="DISABLED">Disabled</MenuItem>
                </TextField>
              )}
            />
          </FormSection>
          <FormSection
            title="Branches"
            description="The first saved branch is the primary branch. Enter ids from the bank's branch records. An empty list is accepted only for an unrestricted role."
          >
            <Controller
              name="branchText"
              control={profile.control}
              render={({ field, fieldState }) => (
                <TextField
                  {...field}
                  label="Branch ids"
                  multiline
                  minRows={3}
                  disabled={ownAccount}
                  error={Boolean(fieldState.error)}
                  helperText={fieldState.error?.message ?? 'One branch id per line'}
                  onChange={(event) => {
                    field.onChange(event)
                    setBranchIds(parseIdList(event.target.value))
                  }}
                />
              )}
            />
            <Controller
              name="primaryBranchId"
              control={profile.control}
              render={({ field, fieldState }) => (
                <TextField
                  {...field}
                  select
                  label="Primary branch"
                  disabled={ownAccount}
                  error={Boolean(fieldState.error)}
                  helperText={fieldState.error?.message}
                >
                  <MenuItem value="">None</MenuItem>
                  {branchIds.map((branch) => (
                    <MenuItem key={branch} value={branch}>
                      {branch}
                    </MenuItem>
                  ))}
                </TextField>
              )}
            />
          </FormSection>
          {ownAccount ? null : <FormActions submitLabel="Save account" loading={profile.formState.isSubmitting} />}
        </Stack>
        {ownAccount ? null : (
          <Stack component="form" spacing={2} onSubmit={rolesForm.handleSubmit(saveRoles)} noValidate>
            <FormSection
              title="Roles"
              description="Saving replaces the account's roles. You cannot grant a permission you do not hold unless you can configure the system, and you cannot assign an unrestricted role without that access."
            >
              <RolePicker roles={rolesQuery.data} canListRoles={canListRoles} rolesForm={rolesForm} />
              {rolesQuery.isError ? <Alert severity="warning">{formErrorMessage(rolesQuery.error, 'Roles could not be listed')}</Alert> : null}
            </FormSection>
            <FormActions submitLabel="Save roles" loading={rolesForm.formState.isSubmitting} />
          </Stack>
        )}
        {ownAccount || account.status === 'DISABLED' ? null : (
          <Button color="error" variant="outlined" onClick={() => setConfirmDisable(true)}>
            Disable and revoke sessions
          </Button>
        )}
      </Stack>
      <ConfirmDialog
        open={confirmDisable}
        title="Disable this account"
        description="This disables the account and revokes its sessions. The person cannot sign in until the account is activated again."
        confirmLabel="Disable account"
        destructive
        loading={disabling}
        onClose={() => setConfirmDisable(false)}
        onConfirm={() => void deactivate()}
      />
    </>
  )
}

function RolePicker({
  roles,
  canListRoles,
  rolesForm,
}: {
  roles: RoleResponse[] | undefined
  canListRoles: boolean
  rolesForm: ReturnType<typeof useForm<AssignRolesValues>>
}) {
  if (canListRoles && roles) {
    return (
      <Controller
        name="selectedRoleCodes"
        control={rolesForm.control}
        render={({ field }) => (
          <CodeChecklist
            legend="Roles"
            options={roles.map((role) => ({ code: role.code, label: `${role.name} (${role.code})` }))}
            selected={field.value}
            error={rolesForm.formState.errors.roleText?.message}
            onChange={field.onChange}
          />
        )}
      />
    )
  }
  return <RhfTextField name="roleText" control={rolesForm.control} label="Role codes" autoComplete="off" />
}
