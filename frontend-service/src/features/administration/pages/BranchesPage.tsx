import { Alert, Button, MenuItem, Stack, TextField, Typography } from '@mui/material'
import { zodResolver } from '@hookform/resolvers/zod'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { ConfirmDialog } from '../../../components/feedback/ConfirmDialog'
import { StatusChip } from '../../../components/feedback/StatusChip'
import { PageHeader } from '../../../components/navigation/PageHeader'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { applyApiFieldErrors, formErrorMessage } from '../../../utils/forms'
import { textOr } from '../../loan-servicing/display'
import { useAuth } from '../../authentication/hooks/useAuth'
import { administrationHome, canConfigureSystem } from '../access'
import { AccessNotice } from '../components/RequireAdministrationAccess'
import { branchSchema, type BranchValues } from '../schemas'
import { listBranches, removeBranch, saveBranch } from '../services/adminApi'
import { BRANCH_STATUSES, type Branch } from '../types'

const EMPTY: BranchValues = {
  code: '',
  name: '',
  addressLine: '',
  city: '',
  state: '',
  countryCode: 'NG',
  phoneNumber: '',
  email: '',
  status: 'ACTIVE',
}

export function BranchesPage() {
  useDocumentTitle('Branches')
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const [notice, setNotice] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [editing, setEditing] = useState<Branch | null>(null)
  const [pendingDelete, setPendingDelete] = useState<Branch | null>(null)
  const allowed = canConfigureSystem(user?.permissions)
  const branches = useQuery({ queryKey: ['branches'], queryFn: () => listBranches(0, 50), enabled: allowed })
  const form = useForm<BranchValues>({ resolver: zodResolver(branchSchema), defaultValues: EMPTY })

  if (!allowed) {
    return <AccessNotice message="Branch management needs the system configuration permission." />
  }

  return (
    <>
      <PageHeader
        title="Branches"
        description="Branch records are created and updated through the administration service, which records the audit event. A branch that is still referenced cannot be removed."
        breadcrumbs={[{ label: 'Administration', to: administrationHome() }, { label: 'Branches' }]}
      />
      <Stack spacing={2}>
        {notice ? <Alert severity="success">{notice}</Alert> : null}
        {error ? <Alert severity="error">{error}</Alert> : null}
        {branches.isError ? <Alert severity="error">{formErrorMessage(branches.error, 'Branches could not be loaded')}</Alert> : null}
        {(branches.data?.items ?? []).length === 0 && !branches.isLoading ? <Typography>No branches were returned.</Typography> : null}
        {(branches.data?.items ?? []).map((branch) => (
          <Stack key={branch.id} direction={{ xs: 'column', sm: 'row' }} spacing={1} sx={{ justifyContent: 'space-between' }}>
            <Stack spacing={0.25}>
              <Typography sx={{ fontWeight: 600 }}>{textOr(branch.name)} · {textOr(branch.code)}</Typography>
              <Typography color="text.secondary">{[branch.city, branch.state, branch.countryCode].filter(Boolean).join(', ') || 'Address not supplied'}</Typography>
            </Stack>
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
              {branch.status ? <StatusChip status={branch.status} /> : null}
              <Button
                type="button"
                onClick={() => {
                  setEditing(branch)
                  form.reset({
                    code: branch.code ?? '',
                    name: branch.name ?? '',
                    addressLine: branch.addressLine ?? '',
                    city: branch.city ?? '',
                    state: branch.state ?? '',
                    countryCode: branch.countryCode ?? 'NG',
                    phoneNumber: branch.phoneNumber ?? '',
                    email: branch.email ?? '',
                    status: branch.status === 'INACTIVE' ? 'INACTIVE' : 'ACTIVE',
                  })
                }}
              >
                Change
              </Button>
              <Button type="button" color="inherit" onClick={() => setPendingDelete(branch)}>
                Remove branch
              </Button>
            </Stack>
          </Stack>
        ))}
        <Stack
          component="form"
          spacing={2}
          onSubmit={(event) => {
            void form.handleSubmit(async (values) => {
              setError(null)
              setNotice(null)
              try {
                await saveBranch(values, editing?.id)
                form.reset(EMPTY)
                setEditing(null)
                setNotice(editing ? 'The branch was updated.' : 'The branch was created.')
                void queryClient.invalidateQueries({ queryKey: ['branches'] })
              } catch (saveError) {
                if (!applyApiFieldErrors(saveError, form.setError)) {
                  setError(formErrorMessage(saveError, 'The branch could not be saved'))
                }
              }
            })(event)
          }}
        >
          <Typography variant="h3" component="h2">{editing ? 'Change branch' : 'Add a branch'}</Typography>
          <TextField label="Code" {...form.register('code')} error={Boolean(form.formState.errors.code)} helperText={form.formState.errors.code?.message} />
          <TextField label="Name" {...form.register('name')} error={Boolean(form.formState.errors.name)} helperText={form.formState.errors.name?.message} />
          <TextField label="Address" {...form.register('addressLine')} />
          <TextField label="City" {...form.register('city')} />
          <TextField label="State" {...form.register('state')} />
          <TextField label="Country" {...form.register('countryCode')} error={Boolean(form.formState.errors.countryCode)} helperText={form.formState.errors.countryCode?.message} />
          <TextField label="Phone" {...form.register('phoneNumber')} />
          <TextField label="Email" {...form.register('email')} error={Boolean(form.formState.errors.email)} helperText={form.formState.errors.email?.message} />
          <Controller
            name="status"
            control={form.control}
            render={({ field }) => (
              <TextField {...field} select label="Status">
                {BRANCH_STATUSES.map((item) => (
                  <MenuItem key={item} value={item}>{item === 'ACTIVE' ? 'Active' : 'Inactive'}</MenuItem>
                ))}
              </TextField>
            )}
          />
          <Button type="submit" variant="contained" sx={{ alignSelf: 'flex-start' }}>{editing ? 'Save branch' : 'Create branch'}</Button>
        </Stack>
      </Stack>
      <ConfirmDialog
        open={pendingDelete != null}
        title="Remove this branch?"
        description="The administration service removes a branch only when nothing else references it."
        confirmLabel="Remove branch"
        destructive
        onClose={() => setPendingDelete(null)}
        onConfirm={() => {
          if (!pendingDelete) {
            return
          }
          void (async () => {
            setError(null)
            try {
              await removeBranch(pendingDelete.id)
              setNotice('The branch was removed.')
              setPendingDelete(null)
              void queryClient.invalidateQueries({ queryKey: ['branches'] })
            } catch (removeError) {
              setPendingDelete(null)
              setError(formErrorMessage(removeError, 'The branch could not be removed'))
            }
          })()
        }}
      />
    </>
  )
}
