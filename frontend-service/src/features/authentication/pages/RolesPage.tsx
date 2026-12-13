import { Alert, Button, Chip, FormControlLabel, Stack, Switch, Table, TableBody, TableCell, TableHead, TableRow } from '@mui/material'
import { zodResolver } from '@hookform/resolvers/zod'
import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { Link as RouterLink } from 'react-router'
import { ConfirmDialog } from '../../../components/feedback/ConfirmDialog'
import { ErrorState } from '../../../components/feedback/ErrorState'
import { LoadingState } from '../../../components/feedback/LoadingState'
import { FormActions } from '../../../components/forms/FormActions'
import { FormSection } from '../../../components/forms/FormSection'
import { RhfTextField } from '../../../components/forms/RhfTextField'
import { PageHeader } from '../../../components/navigation/PageHeader'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { createRole, deleteRole, listPermissions, listRoles } from '../../../services/userAdminService'
import { applyApiFieldErrors, formErrorMessage } from '../../../utils/forms'
import { CodeChecklist } from '../components/CodeChecklist'
import { createRoleSchema, type CreateRoleValues } from '../schemas/adminSchemas'

export function RolesPage() {
  useDocumentTitle('Roles')
  const rolesQuery = useQuery({ queryKey: ['admin', 'roles'], queryFn: listRoles })
  const permissionsQuery = useQuery({ queryKey: ['admin', 'permissions'], queryFn: listPermissions })
  const permissions = permissionsQuery.data
  const [formError, setFormError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [pendingDelete, setPendingDelete] = useState<{ id: string; name: string } | null>(null)
  const [deleting, setDeleting] = useState(false)
  const form = useForm<CreateRoleValues>({
    resolver: zodResolver(createRoleSchema),
    defaultValues: {
      code: '',
      name: '',
      description: '',
      requiresMfa: false,
      unrestrictedBranches: false,
      permissionCodes: [],
    },
  })

  async function onCreate(values: CreateRoleValues) {
    setFormError(null)
    setNotice(null)
    try {
      await createRole({
        code: values.code.trim().toUpperCase(),
        name: values.name,
        description: values.description || undefined,
        requiresMfa: values.requiresMfa,
        unrestrictedBranches: values.unrestrictedBranches,
        permissionCodes: values.permissionCodes,
      })
      form.reset()
      setNotice('Role created')
      await rolesQuery.refetch()
    } catch (error) {
      applyApiFieldErrors(error, form.setError)
      setFormError(formErrorMessage(error, 'The role could not be created'))
    }
  }

  async function removeRole() {
    if (!pendingDelete) {
      return
    }
    setDeleting(true)
    setFormError(null)
    try {
      await deleteRole(pendingDelete.id)
      setNotice('Role deleted')
      setPendingDelete(null)
      await rolesQuery.refetch()
    } catch (error) {
      setFormError(formErrorMessage(error, 'The role could not be deleted'))
    } finally {
      setDeleting(false)
    }
  }

  return (
    <>
      <PageHeader
        title="Roles"
        description="Roles carry the permissions a person receives. System roles keep their permission and branch rules."
        actions={
          <Button component={RouterLink} to="/staff/permissions" variant="outlined">
            Permission catalog
          </Button>
        }
      />
      <Stack spacing={3}>
        {formError ? <Alert severity="error">{formError}</Alert> : null}
        {notice ? <Alert severity="success">{notice}</Alert> : null}
        {rolesQuery.isLoading ? <LoadingState label="Loading roles" /> : null}
        {rolesQuery.isError ? (
          <ErrorState title="Roles could not be loaded" message={formErrorMessage(rolesQuery.error, 'The role list failed')} onRetry={() => void rolesQuery.refetch()} />
        ) : null}
        {rolesQuery.data ? (
          <Stack sx={{ overflowX: 'auto' }}>
            <Table size="small" aria-label="Roles">
              <TableHead>
                <TableRow>
                  <TableCell>Role</TableCell>
                  <TableCell>Access</TableCell>
                  <TableCell align="right">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {rolesQuery.data.map((role) => (
                  <TableRow key={role.id}>
                    <TableCell>
                      {role.name}
                      <br />
                      {role.code}
                    </TableCell>
                    <TableCell>
                      <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap' }}>
                        {role.systemRole ? <Chip size="small" label="System role" /> : <Chip size="small" label="Custom role" variant="outlined" />}
                        {role.requiresMfa ? <Chip size="small" label="Authenticator" /> : null}
                        {role.unrestrictedBranches ? <Chip size="small" label="All branches" /> : null}
                      </Stack>
                    </TableCell>
                    <TableCell align="right">
                      <Button component={RouterLink} to={`/staff/roles/${role.id}`} size="small" aria-label={`Edit ${role.name}`}>
                        Edit
                      </Button>
                      {role.systemRole ? null : (
                        <Button size="small" color="error" aria-label={`Delete ${role.name}`} onClick={() => setPendingDelete({ id: role.id, name: role.name })}>
                          Delete
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Stack>
        ) : null}
        <Stack component="form" spacing={2} onSubmit={form.handleSubmit(onCreate)} noValidate sx={{ maxWidth: 720 }}>
          <FormSection title="New role" description="The code is stored in uppercase. Choose the permissions this role grants.">
            <RhfTextField name="code" control={form.control} label="Code" autoComplete="off" />
            <RhfTextField name="name" control={form.control} label="Name" autoComplete="off" />
            <RhfTextField name="description" control={form.control} label="Description" autoComplete="off" />
            <Controller
              name="requiresMfa"
              control={form.control}
              render={({ field }) => (
                <FormControlLabel control={<Switch checked={field.value} onChange={(_event, checked) => field.onChange(checked)} />} label="Require an authenticator" />
              )}
            />
            <Controller
              name="unrestrictedBranches"
              control={form.control}
              render={({ field }) => (
                <FormControlLabel
                  control={<Switch checked={field.value} onChange={(_event, checked) => field.onChange(checked)} />}
                  label="Unrestricted branch access"
                />
              )}
            />
            {permissions ? (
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
                    error={fieldState.error?.message}
                    onChange={field.onChange}
                  />
                )}
              />
            ) : null}
            {permissionsQuery.isError ? (
              <Alert severity="warning">{formErrorMessage(permissionsQuery.error, 'Permissions could not be listed')}</Alert>
            ) : null}
          </FormSection>
          <FormActions submitLabel="Create role" loading={form.formState.isSubmitting} />
        </Stack>
      </Stack>
      <ConfirmDialog
        open={pendingDelete !== null}
        title="Delete this role"
        description={pendingDelete ? `${pendingDelete.name} can be deleted only when it is not a system role and nobody still has it.` : ''}
        confirmLabel="Delete role"
        destructive
        loading={deleting}
        onClose={() => setPendingDelete(null)}
        onConfirm={() => void removeRole()}
      />
    </>
  )
}
