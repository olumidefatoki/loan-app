import { Alert, Button, MenuItem, Stack, TextField, Typography } from '@mui/material'
import { zodResolver } from '@hookform/resolvers/zod'
import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { Link as RouterLink } from 'react-router'
import { FormActions } from '../../../components/forms/FormActions'
import { FormSection } from '../../../components/forms/FormSection'
import { RhfTextField } from '../../../components/forms/RhfTextField'
import { PageHeader } from '../../../components/navigation/PageHeader'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { createStaff, listRoles } from '../../../services/userAdminService'
import type { CreateUserResponse } from '../../../types/access'
import { applyApiFieldErrors, formErrorMessage } from '../../../utils/forms'
import { parseIdList } from '../../../utils/ids'
import { hasPermission } from '../../../utils/permissions'
import { CodeChecklist } from '../components/CodeChecklist'
import { MfaSetupPanel } from '../components/MfaSetupPanel'
import { PasswordField } from '../components/PasswordField'
import { useAuth } from '../hooks/useAuth'
import { createStaffSchema, selectedRoleCodes, type CreateStaffValues } from '../schemas/adminSchemas'

export function CreateStaffPage() {
  useDocumentTitle('Create staff user')
  const { user } = useAuth()
  const canListRoles = hasPermission(user?.permissions, 'SYSTEM_CONFIGURE')
  const rolesQuery = useQuery({
    queryKey: ['admin', 'roles'],
    queryFn: listRoles,
    enabled: canListRoles,
  })
  const roles = rolesQuery.data
  const [created, setCreated] = useState<CreateUserResponse | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const [branchIds, setBranchIds] = useState<string[]>([])
  const form = useForm<CreateStaffValues>({
    resolver: zodResolver(createStaffSchema),
    defaultValues: {
      fullName: '',
      email: '',
      phoneNumber: '',
      password: '',
      confirmPassword: '',
      roleText: '',
      selectedRoleCodes: [],
      branchText: '',
      primaryBranchId: '',
    },
  })

  async function onSubmit(values: CreateStaffValues) {
    setFormError(null)
    const branches = parseIdList(values.branchText)
    const primary = values.primaryBranchId.trim()
    try {
      const response = await createStaff({
        fullName: values.fullName,
        email: values.email,
        phoneNumber: values.phoneNumber,
        password: values.password,
        roleCodes: selectedRoleCodes(values.roleText, values.selectedRoleCodes),
        branchIds: branches,
        primaryBranchId: primary || undefined,
      })
      setCreated(response)
    } catch (error) {
      applyApiFieldErrors(error, form.setError)
      setFormError(formErrorMessage(error, 'The staff account could not be created'))
    }
  }

  if (created) {
    const name = created.user.fullName || 'The staff account'
    return (
      <>
        <PageHeader title="Staff account created" description={`${name} can sign in once any required authenticator is enrolled.`} />
        <Stack spacing={2} sx={{ maxWidth: 640 }}>
          {created.mfaSetup ? <MfaSetupPanel setup={created.mfaSetup} /> : <Alert severity="success">This role does not require authenticator enrollment.</Alert>}
          <Button component={RouterLink} to={`/staff/users/${created.user.id}`} variant="contained">
            Open the account
          </Button>
        </Stack>
      </>
    )
  }

  return (
    <>
      <PageHeader
        title="Create staff user"
        description="The account is created through the staff administration API. Branch ids come from bank records; this service does not list branches."
        breadcrumbs={[
          { label: 'Users', to: '/staff/users' },
          { label: 'Create' },
        ]}
      />
      <Stack component="form" spacing={2} onSubmit={form.handleSubmit(onSubmit)} noValidate sx={{ maxWidth: 720 }}>
        {formError ? <Alert severity="error">{formError}</Alert> : null}
        <FormSection title="Account">
          <RhfTextField name="fullName" control={form.control} label="Full name" autoComplete="name" />
          <RhfTextField name="email" control={form.control} label="Email" type="email" autoComplete="off" />
          <RhfTextField name="phoneNumber" control={form.control} label="Phone number" autoComplete="off" inputMode="tel" />
          <PasswordField name="password" control={form.control} label="Temporary password" autoComplete="new-password" showStrength />
          <PasswordField name="confirmPassword" control={form.control} label="Confirm password" autoComplete="new-password" />
        </FormSection>
        <FormSection
          title="Roles"
          description={
            canListRoles
              ? 'Assigning an unrestricted role requires system configuration access.'
              : 'Listing roles requires system configuration access, so enter the role codes you are allowed to assign.'
          }
        >
          {canListRoles && rolesQuery.isLoading ? <Typography color="text.secondary">Loading roles</Typography> : null}
          {canListRoles && roles ? (
            <Controller
              name="selectedRoleCodes"
              control={form.control}
              render={({ field }) => (
                <CodeChecklist
                  legend="Roles"
                  options={roles.map((role) => ({
                    code: role.code,
                    label: `${role.name} (${role.code})`,
                  }))}
                  selected={field.value}
                  error={form.formState.errors.roleText?.message}
                  onChange={field.onChange}
                />
              )}
            />
          ) : canListRoles && rolesQuery.isLoading ? null : (
            <RhfTextField name="roleText" control={form.control} label="Role codes" autoComplete="off" />
          )}
          {rolesQuery.isError ? <Alert severity="warning">{formErrorMessage(rolesQuery.error, 'Roles could not be listed')}</Alert> : null}
        </FormSection>
        <FormSection
          title="Branches"
          description="Leave branches empty only for a role with unrestricted branch access. When you assign more than one branch, choose the primary branch."
        >
          <Controller
            name="branchText"
            control={form.control}
            render={({ field, fieldState }) => (
              <TextField
                {...field}
                label="Branch ids"
                multiline
                minRows={3}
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
            control={form.control}
            render={({ field, fieldState }) => (
              <TextField
                {...field}
                select
                label="Primary branch"
                error={Boolean(fieldState.error)}
                helperText={fieldState.error?.message ?? 'Required when more than one branch is assigned'}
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
        <FormActions submitLabel="Create staff user" loading={form.formState.isSubmitting} />
      </Stack>
    </>
  )
}
