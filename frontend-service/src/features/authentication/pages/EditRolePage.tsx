import { Alert, FormControlLabel, Stack, Switch } from '@mui/material'
import { zodResolver } from '@hookform/resolvers/zod'
import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { useParams } from 'react-router'
import { ErrorState } from '../../../components/feedback/ErrorState'
import { LoadingState } from '../../../components/feedback/LoadingState'
import { FormActions } from '../../../components/forms/FormActions'
import { FormSection } from '../../../components/forms/FormSection'
import { RhfTextField } from '../../../components/forms/RhfTextField'
import { PageHeader } from '../../../components/navigation/PageHeader'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { getRole, listPermissions, updateRole } from '../../../services/userAdminService'
import type { RoleResponse } from '../../../types/access'
import { applyApiFieldErrors, formErrorMessage } from '../../../utils/forms'
import { CodeChecklist } from '../components/CodeChecklist'
import { updateRoleSchema, type UpdateRoleValues } from '../schemas/adminSchemas'

export function EditRolePage() {
  useDocumentTitle('Edit role')
  const { roleId = '' } = useParams()
  const roleQuery = useQuery({
    queryKey: ['admin', 'roles', roleId],
    queryFn: () => getRole(roleId),
    enabled: roleId.length > 0,
  })
  const permissionsQuery = useQuery({ queryKey: ['admin', 'permissions'], queryFn: listPermissions })

  if (roleQuery.isLoading || permissionsQuery.isLoading) {
    return <LoadingState label="Loading the role" />
  }
  if (permissionsQuery.isError) {
    return (
      <ErrorState
        title="Permissions could not be loaded"
        message={formErrorMessage(permissionsQuery.error, 'The permission list failed')}
        onRetry={() => void permissionsQuery.refetch()}
      />
    )
  }
  if (roleQuery.isError || !roleQuery.data) {
    return (
      <ErrorState
        title="The role could not be loaded"
        message={formErrorMessage(roleQuery.error, 'This role is not available')}
        onRetry={() => void roleQuery.refetch()}
      />
    )
  }

  return <RoleEditor key={roleQuery.data.id} role={roleQuery.data} permissions={permissionsQuery.data ?? []} onSaved={() => void roleQuery.refetch()} />
}

function RoleEditor({
  role,
  permissions,
  onSaved,
}: {
  role: RoleResponse
  permissions: { code: string; description: string }[]
  onSaved: () => void
}) {
  const [formError, setFormError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const form = useForm<UpdateRoleValues>({
    resolver: zodResolver(updateRoleSchema),
    defaultValues: {
      name: role.name,
      description: role.description ?? '',
      requiresMfa: role.requiresMfa,
      unrestrictedBranches: role.unrestrictedBranches,
      permissionCodes: role.permissions,
    },
  })

  async function onSubmit(values: UpdateRoleValues) {
    setFormError(null)
    setNotice(null)
    try {
      await updateRole(role.id, {
        name: values.name,
        description: values.description || undefined,
        requiresMfa: role.systemRole ? role.requiresMfa : values.requiresMfa,
        unrestrictedBranches: role.systemRole ? role.unrestrictedBranches : values.unrestrictedBranches,
        permissionCodes: role.systemRole ? undefined : values.permissionCodes,
      })
      setNotice('Role updated')
      onSaved()
    } catch (error) {
      applyApiFieldErrors(error, form.setError)
      setFormError(formErrorMessage(error, 'The role could not be updated'))
    }
  }

  return (
    <>
      <PageHeader
        title={role.name}
        description={role.systemRole ? 'System roles can be renamed. Their permissions and branch rules stay as the bank defined them.' : role.code}
        breadcrumbs={[
          { label: 'Roles', to: '/staff/roles' },
          { label: role.name },
        ]}
      />
      <Stack component="form" spacing={2} onSubmit={form.handleSubmit(onSubmit)} noValidate sx={{ maxWidth: 720 }}>
        {formError ? <Alert severity="error">{formError}</Alert> : null}
        {notice ? <Alert severity="success">{notice}</Alert> : null}
        {role.systemRole ? <Alert severity="info">Permissions and access rules on a system role cannot be changed.</Alert> : null}
        <FormSection title="Role">
          <RhfTextField name="name" control={form.control} label="Name" autoComplete="off" />
          <RhfTextField name="description" control={form.control} label="Description" autoComplete="off" />
          <Controller
            name="requiresMfa"
            control={form.control}
            render={({ field }) => (
              <FormControlLabel
                control={<Switch checked={field.value} disabled={role.systemRole} onChange={(_event, checked) => field.onChange(checked)} />}
                label="Require an authenticator"
              />
            )}
          />
          <Controller
            name="unrestrictedBranches"
            control={form.control}
            render={({ field }) => (
              <FormControlLabel
                control={<Switch checked={field.value} disabled={role.systemRole} onChange={(_event, checked) => field.onChange(checked)} />}
                label="Unrestricted branch access"
              />
            )}
          />
          <Controller
            name="permissionCodes"
            control={form.control}
            render={({ field, fieldState }) => (
              <CodeChecklist
                legend="Permissions"
                options={permissions.map((permission) => ({
                  code: permission.code,
                  label: `${permission.code} — ${permission.description}`,
                }))}
                selected={field.value}
                disabled={role.systemRole}
                error={role.systemRole ? undefined : fieldState.error?.message}
                onChange={field.onChange}
              />
            )}
          />
        </FormSection>
        <FormActions submitLabel="Save role" loading={form.formState.isSubmitting} />
      </Stack>
    </>
  )
}
