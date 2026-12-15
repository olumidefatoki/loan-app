import { Alert, MenuItem, TextField } from '@mui/material'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { useRef, useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { useNavigate } from 'react-router'
import { FormActions } from '../../../components/forms/FormActions'
import { applyApiFieldErrors, formErrorMessage } from '../../../utils/forms'
import { loanPath } from '../access'
import { ServicingSection } from '../components/ServicingSection'
import { moneyText } from '../display'
import { useLoanWorkspace } from '../hooks/loan-context'
import { REPAYMENT_CHANNELS, labelOf } from '../labels'
import { repaymentPayload } from '../payload'
import { repaymentSchema, type RepaymentValues } from '../schemas'
import { recordRepayment } from '../services/servicingApi'
import type { PaymentAttempt } from '../workflow'
import { attemptFor, paymentFingerprint } from '../workflow'

export function RecordRepaymentPage() {
  const { loanId, account, portal, canProcess, refresh } = useLoanWorkspace()
  const navigate = useNavigate()
  const attemptRef = useRef<PaymentAttempt | null>(null)
  const sending = useRef(false)
  const [error, setError] = useState<string | null>(null)
  const form = useForm<RepaymentValues>({
    resolver: zodResolver(repaymentSchema),
    defaultValues: { amount: '', channel: 'BANK_TRANSFER', valueDate: '', externalReference: '' },
  })
  const mutation = useMutation({
    mutationFn: recordRepayment,
  })

  return (
    <ServicingSection
      title="Record repayment"
      description="A repayment is collected by the bank. The loan balance changes only after the cash is confirmed. Retrying the same repayment keeps one request key so it is not posted twice. A posted repayment cannot be edited."
    >
      <Alert severity="info">
        Total outstanding on this account is {moneyText(account.totalOutstanding, account.currencyCode)}. That figure is shown as returned and is not a limit calculated here.
      </Alert>
      {account.status === 'CLOSED' ? (
        <Alert severity="info">This account is closed on the loan account record. The bank decides whether another repayment can be recorded.</Alert>
      ) : null}
      {canProcess ? (
        <form
          onSubmit={(event) => {
            void form.handleSubmit(async (values) => {
              if (sending.current || mutation.isPending) {
                return
              }
              sending.current = true
              setError(null)
              const fingerprint = paymentFingerprint([loanId, values.amount, values.channel, values.valueDate, values.externalReference])
              const attempt = attemptFor(attemptRef.current, fingerprint, () => crypto.randomUUID())
              attemptRef.current = attempt
              try {
                const repayment = await mutation.mutateAsync(repaymentPayload(loanId, values, attempt.key))
                attemptRef.current = null
                refresh()
                if (repayment.id) {
                  void navigate(loanPath(portal, loanId, `/repayments/${repayment.id}`))
                }
              } catch (submitError) {
                if (!applyApiFieldErrors(submitError, form.setError)) {
                  setError(formErrorMessage(submitError, 'The repayment could not be recorded.'))
                }
              } finally {
                sending.current = false
              }
            })(event)
          }}
        >
          {error ? <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert> : null}
          <Controller
            name="amount"
            control={form.control}
            render={({ field, fieldState }) => (
              <TextField
                {...field}
                label="Amount"
                fullWidth
                error={Boolean(fieldState.error)}
                helperText={fieldState.error?.message ?? 'Send the amount you intend to collect. It is not calculated from the balance.'}
                sx={{ mb: 2 }}
              />
            )}
          />
          <Controller
            name="channel"
            control={form.control}
            render={({ field, fieldState }) => (
              <TextField
                {...field}
                select
                label="Channel"
                fullWidth
                error={Boolean(fieldState.error)}
                helperText={fieldState.error?.message}
                sx={{ mb: 2 }}
              >
                {REPAYMENT_CHANNELS.map((channel) => (
                  <MenuItem key={channel} value={channel}>
                    {labelOf(channel)}
                  </MenuItem>
                ))}
              </TextField>
            )}
          />
          <Controller
            name="valueDate"
            control={form.control}
            render={({ field, fieldState }) => (
              <TextField
                {...field}
                type="date"
                label="Value date"
                fullWidth
                error={Boolean(fieldState.error)}
                helperText={fieldState.error?.message ?? 'Optional. Leave blank to let the bank use its value date.'}
                slotProps={{ inputLabel: { shrink: true } }}
                sx={{ mb: 2 }}
              />
            )}
          />
          <Controller
            name="externalReference"
            control={form.control}
            render={({ field, fieldState }) => (
              <TextField
                {...field}
                label="External reference"
                fullWidth
                error={Boolean(fieldState.error)}
                helperText={fieldState.error?.message ?? 'Optional reference from the paying channel.'}
                sx={{ mb: 2 }}
              />
            )}
          />
          <FormActions submitLabel="Record repayment" loading={mutation.isPending} />
        </form>
      ) : (
        <Alert severity="warning">You do not have permission to record a repayment. You can still read the account, schedule, and history.</Alert>
      )}
    </ServicingSection>
  )
}
