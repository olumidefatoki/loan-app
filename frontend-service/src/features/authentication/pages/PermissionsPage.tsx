import { Alert, Button, Stack, Table, TableBody, TableCell, TableHead, TableRow, TextField } from '@mui/material'
import { zodResolver } from '@hookform/resolvers/zod'
import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { ConfirmDialog } from '../../../components/feedback/ConfirmDialog'
import { ErrorState } from '../../../components/feedback/ErrorState'
import { LoadingState } from '../../../components/feedback/LoadingState'
import { FormActions } from '../../../components/forms/FormActions'
import { FormSection } from '../../../components/forms/FormSection'
import { RhfTextField } from '../../../components/forms/RhfTextField'
import { PageHeader } from '../../../components/navigation/PageHeader'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { createPermission, deletePermission, listPermissions, updatePermission } from '../../../services/userAdminService'
import { applyApiFieldErrors, formErrorMessage } from '../../../utils/forms'
import { createPermissionSchema, type CreatePermissionValues } from '../schemas/adminSchemas'

export function PermissionsPage() {
  useDocumentTitle('Permissions')
  const query = useQuery({ queryKey: ['admin', 'permissions'], queryFn: listPermissions })
  const [formError, setFormError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [description, setDescription] = useState('')
  const [saving, setSaving] = useState(false)
  const [pendingDelete, setPendingDelete] = useState<{ id: string; code: string } | null>(null)
  const [deleting, setDeleting] = useState(false)
  const form = useForm<CreatePermissionValues>({
    resolver: zodResolver(createPermissionSchema),
    defaultValues: { code: '', description: '' },
  })

  async function onCreate(values: CreatePermissionValues) {
    setFormError(null)
    setNotice(null)
    try {
      await createPermission({ code: values.code.trim().toUpperCase(), description: values.description })
      form.reset()
      setNotice('Permission created')
      await query.refetch()
    } catch (error) {
      applyApiFieldErrors(error, form.setError)
      setFormError(formErrorMessage(error, 'The permission could not be created'))
    }
  }

  async function saveDescription() {
    if (!editingId || description.trim().length === 0) {
      return
    }
    setSaving(true)
    setFormError(null)
    try {
      await updatePermission(editingId, description.trim())
      setNotice('Permission updated')
      setEditingId(null)
      await query.refetch()
    } catch (error) {
      setFormError(formErrorMessage(error, 'The permission could not be updated'))
    } finally {
      setSaving(false)
    }
  }

  async function removePermission() {
    if (!pendingDelete) {
      return
    }
    setDeleting(true)
    setFormError(null)
    try {
      await deletePermission(pendingDelete.id)
      setNotice('Permission deleted')
      setPendingDelete(null)
      await query.refetch()
    } catch (error) {
      setFormError(formErrorMessage(error, 'The permission could not be deleted'))
    } finally {
      setDeleting(false)
    }
  }

  return (
    <>
      <PageHeader
        title="Permissions"
        description="Permissions are assigned through roles. A system permission cannot be deleted, and its code cannot be renamed."
        breadcrumbs={[
          { label: 'Roles', to: '/staff/roles' },
          { label: 'Permissions' },
        ]}
      />
      <Stack spacing={3}>
        {formError ? <Alert severity="error">{formError}</Alert> : null}
        {notice ? <Alert severity="success">{notice}</Alert> : null}
        {query.isLoading ? <LoadingState label="Loading permissions" /> : null}
        {query.isError ? (
          <ErrorState
            title="Permissions could not be loaded"
            message={formErrorMessage(query.error, 'The permission list failed')}
            onRetry={() => void query.refetch()}
          />
        ) : null}
        {query.data ? (
          <Stack sx={{ overflowX: 'auto' }}>
            <Table size="small" aria-label="Permissions">
              <TableHead>
                <TableRow>
                  <TableCell>Code</TableCell>
                  <TableCell>Description</TableCell>
                  <TableCell align="right">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {query.data.map((permission) => (
                  <TableRow key={permission.id}>
                    <TableCell>{permission.code}</TableCell>
                    <TableCell>
                      {editingId === permission.id ? (
                        <TextField
                          label="Description"
                          value={description}
                          onChange={(event) => setDescription(event.target.value)}
                          fullWidth
                        />
                      ) : (
                        permission.description
                      )}
                    </TableCell>
                    <TableCell align="right">
                      {editingId === permission.id ? (
                        <Button size="small" onClick={() => void saveDescription()} disabled={saving}>
                          Save
                        </Button>
                      ) : (
                        <Button
                          size="small"
                          aria-label={`Edit ${permission.code}`}
                          onClick={() => {
                            setEditingId(permission.id)
                            setDescription(permission.description)
                          }}
                        >
                          Edit
                        </Button>
                      )}
                      {permission.systemPermission ? null : (
                        <Button
                          size="small"
                          color="error"
                          aria-label={`Delete ${permission.code}`}
                          onClick={() => setPendingDelete({ id: permission.id, code: permission.code })}
                        >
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
          <FormSection title="New permission" description="Use an uppercase code. People receive it only after it is added to a role.">
            <RhfTextField name="code" control={form.control} label="Code" autoComplete="off" />
            <RhfTextField name="description" control={form.control} label="Description" autoComplete="off" />
          </FormSection>
          <FormActions submitLabel="Create permission" loading={form.formState.isSubmitting} />
        </Stack>
      </Stack>
      <ConfirmDialog
        open={pendingDelete !== null}
        title="Delete this permission"
        description={pendingDelete ? `${pendingDelete.code} will be removed from the catalog.` : ''}
        confirmLabel="Delete permission"
        destructive
        loading={deleting}
        onClose={() => setPendingDelete(null)}
        onConfirm={() => void removePermission()}
      />
    </>
  )
}
