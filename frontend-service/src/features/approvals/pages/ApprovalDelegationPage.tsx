import { Alert, Button, MenuItem, Stack, Table, TableBody, TableCell, TableHead, TableRow, TextField } from '@mui/material'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { ConfirmDialog } from '../../../components/feedback/ConfirmDialog'
import { StatusChip } from '../../../components/feedback/StatusChip'
import { FormActions } from '../../../components/forms/FormActions'
import { FormSection } from '../../../components/forms/FormSection'
import { RhfTextField } from '../../../components/forms/RhfTextField'
import { PageHeader } from '../../../components/navigation/PageHeader'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { applyApiFieldErrors, formErrorMessage } from '../../../utils/forms'
import { formatWhen, moneyText, stageLabel, textOr, yesNo } from '../display'
import { toInstant } from '../payload'
import { APPROVAL_STAGES, delegationSchema, type DelegationFormValues } from '../schemas'
import { grantDelegation, listDelegations, revokeDelegation } from '../services/approvalApi'

export function ApprovalDelegationPage() {
  useDocumentTitle('Approval delegation')
  const queryClient = useQueryClient()
  const [userFilter, setUserFilter] = useState('')
  const [appliedFilter, setAppliedFilter] = useState('')
  const [revokeId, setRevokeId] = useState<string | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const [revokeError, setRevokeError] = useState<string | null>(null)
  const form = useForm<DelegationFormValues>({
    resolver: zodResolver(delegationSchema),
    defaultValues: {
      userId: '',
      roleCode: '',
      stage: 'LOAN_OFFICER',
      branchId: '',
      maxAmount: '',
      validFrom: '',
      validUntil: '',
      reason: '',
    },
  })
  const delegationsQuery = useQuery({
    queryKey: ['approval-delegations', appliedFilter || 'all'],
    queryFn: () => listDelegations(appliedFilter || undefined),
  })
  const grantMutation = useMutation({
    mutationFn: (values: DelegationFormValues) =>
      grantDelegation({
        userId: values.userId.trim(),
        roleCode: values.roleCode.trim().toUpperCase(),
        stage: values.stage,
        branchId: values.branchId.trim() || null,
        maxAmount: values.maxAmount.trim(),
        validFrom: toInstant(values.validFrom),
        validUntil: values.validUntil.trim() ? toInstant(values.validUntil) : null,
        reason: values.reason.trim(),
      }),
    onSuccess: () => {
      form.reset({
        userId: '',
        roleCode: '',
        stage: 'LOAN_OFFICER',
        branchId: '',
        maxAmount: '',
        validFrom: '',
        validUntil: '',
        reason: '',
      })
      void queryClient.invalidateQueries({ queryKey: ['approval-delegations'] })
    },
  })
  const revokeMutation = useMutation({
    mutationFn: (id: string) => revokeDelegation(id),
    onSuccess: () => {
      setRevokeId(null)
      void queryClient.invalidateQueries({ queryKey: ['approval-delegations'] })
    },
  })

  async function onGrant(values: DelegationFormValues) {
    setFormError(null)
    try {
      await grantMutation.mutateAsync(values)
    } catch (error) {
      applyApiFieldErrors(error, form.setError)
      setFormError(formErrorMessage(error, 'The delegated limit could not be saved'))
    }
  }

  async function onRevoke() {
    if (!revokeId) {
      return
    }
    setRevokeError(null)
    try {
      await revokeMutation.mutateAsync(revokeId)
    } catch (error) {
      setRevokeId(null)
      setRevokeError(formErrorMessage(error, 'The delegated limit could not be revoked'))
    }
  }

  const rows = delegationsQuery.data ?? []

  return (
    <>
      <PageHeader
        title="Approval delegation"
        description="Delegated limits are the approval authority. A user with no active delegation cannot approve. A branch, when set, restricts that limit to the branch."
        breadcrumbs={[{ label: 'Approvals', to: '/staff/approvals' }, { label: 'Delegated limits' }]}
      />
      <Stack spacing={2}>
        {revokeError ? <Alert severity="error">{revokeError}</Alert> : null}
        <FormSection title="Grant a limit" description="The limit applies to one user, role, and stage. The approval service checks that the user holds the role.">
          <Stack component="form" spacing={2} onSubmit={form.handleSubmit(onGrant)} noValidate>
            {formError ? <Alert severity="error">{formError}</Alert> : null}
            <RhfTextField name="userId" control={form.control} label="User id" />
            <RhfTextField name="roleCode" control={form.control} label="Role code" />
            <Controller
              name="stage"
              control={form.control}
              render={({ field, fieldState }) => (
                <TextField {...field} select label="Stage" error={Boolean(fieldState.error)} helperText={fieldState.error?.message}>
                  {APPROVAL_STAGES.map((stage) => (
                    <MenuItem key={stage} value={stage}>
                      {stageLabel(stage)}
                    </MenuItem>
                  ))}
                </TextField>
              )}
            />
            <RhfTextField name="branchId" control={form.control} label="Branch id" />
            <RhfTextField name="maxAmount" control={form.control} label="Maximum amount" />
            <RhfTextField name="validFrom" control={form.control} label="Valid from" type="datetime-local" />
            <RhfTextField name="validUntil" control={form.control} label="Valid until" type="datetime-local" />
            <RhfTextField name="reason" control={form.control} label="Comment" />
            <FormActions submitLabel="Grant limit" loading={form.formState.isSubmitting} />
          </Stack>
        </FormSection>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
          <TextField label="User id" value={userFilter} onChange={(event) => setUserFilter(event.target.value)} />
          <Button
            variant="outlined"
            onClick={() => setAppliedFilter(userFilter.trim())}
          >
            Filter
          </Button>
          <Button
            variant="text"
            onClick={() => {
              setUserFilter('')
              setAppliedFilter('')
            }}
          >
            Show every delegation
          </Button>
        </Stack>
        {delegationsQuery.isLoading ? <Alert severity="info">Loading delegated limits</Alert> : null}
        {delegationsQuery.error ? (
          <Alert severity="error">{formErrorMessage(delegationsQuery.error, 'Delegated limits could not be loaded')}</Alert>
        ) : null}
        <Table aria-label="Delegated approval limits">
          <TableHead>
            <TableRow>
              <TableCell>User</TableCell>
              <TableCell>Role</TableCell>
              <TableCell>Stage</TableCell>
              <TableCell>Limit</TableCell>
              <TableCell>Active</TableCell>
              <TableCell>Valid from</TableCell>
              <TableCell>Valid until</TableCell>
              <TableCell>Action</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8}>No delegated limit was returned.</TableCell>
              </TableRow>
            ) : (
              rows.map((row) => (
                <TableRow key={row.id}>
                  <TableCell>{textOr(row.userId)}</TableCell>
                  <TableCell>{textOr(row.roleCode)}</TableCell>
                  <TableCell>{stageLabel(row.stage)}</TableCell>
                  <TableCell>{moneyText(row.maxAmount, row.currencyCode ?? 'NGN')}</TableCell>
                  <TableCell>{row.active ? <StatusChip status="ACTIVE" /> : yesNo(row.active)}</TableCell>
                  <TableCell>{formatWhen(row.validFrom)}</TableCell>
                  <TableCell>{formatWhen(row.validUntil)}</TableCell>
                  <TableCell>
                    {row.active ? (
                      <Button onClick={() => setRevokeId(row.id)}>Revoke</Button>
                    ) : (
                      'Revoked'
                    )}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </Stack>
      <ConfirmDialog
        open={revokeId != null}
        title="Revoke this delegated limit?"
        description="The user can no longer approve with this limit. The approval service keeps the record inactive."
        confirmLabel="Revoke limit"
        destructive
        loading={revokeMutation.isPending}
        onConfirm={() => {
          void onRevoke()
        }}
        onClose={() => setRevokeId(null)}
      />
    </>
  )
}
