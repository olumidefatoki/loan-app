import { Alert, Stack, Table, TableBody, TableCell, TableHead, TableRow } from '@mui/material'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { EmptyState } from '../../../components/feedback/EmptyState'
import { StatusChip } from '../../../components/feedback/StatusChip'
import { FormActions } from '../../../components/forms/FormActions'
import { FormSection } from '../../../components/forms/FormSection'
import { RhfTextField } from '../../../components/forms/RhfTextField'
import { applyApiFieldErrors, formErrorMessage } from '../../../utils/forms'
import { useInvalidateCustomer } from '../hooks/useCustomerBundle'
import { BANKS, formatWhen } from '../labels'
import { accountPayload } from '../payload'
import { accountSchema, type AccountFormValues } from '../schemas'
import { verifyBankAccount } from '../services/customerApi'
import type { BankAccount } from '../types'
import { RhfSelect } from './RhfSelect'

type AccountVerifierProps = {
  customerId: string
  accounts: BankAccount[]
  canWrite: boolean
}

const defaults: AccountFormValues = {
  bankCode: '',
  otherBankCode: '',
  accountNumber: '',
}

export function AccountVerifier({ customerId, accounts, canWrite }: AccountVerifierProps) {
  const invalidate = useInvalidateCustomer()
  const [formError, setFormError] = useState<string | null>(null)
  const form = useForm<AccountFormValues>({ resolver: zodResolver(accountSchema), defaultValues: defaults })
  const bankCode = form.watch('bankCode')
  const mutation = useMutation({
    mutationFn: (values: AccountFormValues) => verifyBankAccount(customerId, accountPayload(values)),
    onSuccess: () => {
      form.reset(defaults)
      setFormError(null)
      invalidate(customerId)
    },
  })

  return (
    <Stack spacing={2}>
      {accounts.length === 0 ? (
        <EmptyState title="No verified accounts" description="Account numbers are stored masked after the bank verifies them." />
      ) : (
        <Table size="small" aria-label="Bank accounts">
          <TableHead>
            <TableRow>
              <TableCell>Bank</TableCell>
              <TableCell>Account</TableCell>
              <TableCell>Name</TableCell>
              <TableCell>Status</TableCell>
              <TableCell>Verified</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {accounts.map((account) => (
              <TableRow key={account.id}>
                <TableCell>
                  {account.bankName} ({account.bankCode})
                </TableCell>
                <TableCell>{account.accountNumberMasked}</TableCell>
                <TableCell>{account.accountName || '—'}</TableCell>
                <TableCell>
                  <StatusChip status={account.verificationStatus} />
                </TableCell>
                <TableCell>{formatWhen(account.verifiedAt)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
      {canWrite ? (
        <FormSection title="Verify a bank account" description="Submit the account number once. The response returns only the masked number.">
          <Stack
            component="form"
            spacing={2}
            noValidate
            onSubmit={form.handleSubmit(async (values) => {
              setFormError(null)
              try {
                await mutation.mutateAsync(values)
              } catch (error) {
                applyApiFieldErrors(error, form.setError)
                setFormError(formErrorMessage(error, 'The account could not be verified'))
              }
            })}
          >
            {formError ? <Alert severity="error">{formError}</Alert> : null}
            <RhfSelect
              name="bankCode"
              control={form.control}
              label="Bank"
              options={[
                ...BANKS.map((bank) => ({ value: bank.code, label: `${bank.name} (${bank.code})` })),
                { value: 'OTHER', label: 'Other bank code' },
              ]}
            />
            {bankCode === 'OTHER' ? (
              <RhfTextField name="otherBankCode" control={form.control} label="Bank code" inputMode="numeric" autoComplete="off" />
            ) : null}
            <RhfTextField name="accountNumber" control={form.control} label="Account number" inputMode="numeric" autoComplete="off" />
            <FormActions submitLabel="Verify account" loading={mutation.isPending} />
          </Stack>
        </FormSection>
      ) : (
        <Alert severity="info">Account verification requires permission to create customers.</Alert>
      )}
    </Stack>
  )
}
