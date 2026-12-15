import { Alert, Button, MenuItem, TextField } from '@mui/material'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { useRef, useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { useNavigate } from 'react-router'
import { FormActions } from '../../../components/forms/FormActions'
import { applyApiFieldErrors, formErrorMessage } from '../../../utils/forms'
import { loanPath } from '../access'
import { FactList } from '../components/FactList'
import { ServicingSection } from '../components/ServicingSection'
import { quoteFigures } from '../display'
import { useLoanWorkspace } from '../hooks/loan-context'
import { REPAYMENT_CHANNELS, labelOf } from '../labels'
import { settlementPayload } from '../payload'
import { settlementSchema, type SettlementValues } from '../schemas'
import { quoteSettlement, settleLoan } from '../services/servicingApi'
import type { SettlementQuote } from '../types'
import { attemptFor, paymentFingerprint, type PaymentAttempt } from '../workflow'

export function SettlementPage() {
  const { loanId, portal, canProcess, refresh } = useLoanWorkspace()
  const navigate = useNavigate()
  const attemptRef = useRef<PaymentAttempt | null>(null)
  const sending = useRef(false)
  const [quote, setQuote] = useState<SettlementQuote | null>(null)
  const [error, setError] = useState<string | null>(null)
  const form = useForm<SettlementValues>({
    resolver: zodResolver(settlementSchema),
    defaultValues: { channel: 'BANK_TRANSFER', valueDate: '', externalReference: '' },
  })
  const quoteMutation = useMutation({ mutationFn: (valueDate: string) => quoteSettlement(loanId, valueDate) })
  const settleMutation = useMutation({ mutationFn: (body: Parameters<typeof settleLoan>[1]) => settleLoan(loanId, body) })

  return (
    <ServicingSection
      title="Early settlement"
      description="Request a quote first. Settlement sends the quoted total due, without a different amount being typed or calculated here. Retrying the same settlement keeps one request key."
    >
      {canProcess ? (
        <form
          onSubmit={(event) => {
            void form.handleSubmit(async (values) => {
              if (sending.current || settleMutation.isPending) {
                return
              }
              if (!quote) {
                setError('Request a settlement quote before sending it.')
                return
              }
              const preview = settlementPayload(quote, values, 'pending')
              if (!preview) {
                setError('The quote did not include a total due, so it cannot be sent.')
                return
              }
              sending.current = true
              setError(null)
              const fingerprint = paymentFingerprint([
                loanId,
                preview.amount,
                preview.valueDate ?? '',
                values.channel,
                values.externalReference,
              ])
              const attempt = attemptFor(attemptRef.current, fingerprint, () => crypto.randomUUID())
              attemptRef.current = attempt
              const body = settlementPayload(quote, values, attempt.key)
              if (!body) {
                sending.current = false
                setError('The quote did not include a total due, so it cannot be sent.')
                return
              }
              try {
                const repayment = await settleMutation.mutateAsync(body)
                attemptRef.current = null
                refresh()
                if (repayment.id) {
                  void navigate(loanPath(portal, loanId, `/repayments/${repayment.id}`))
                }
              } catch (submitError) {
                if (!applyApiFieldErrors(submitError, form.setError)) {
                  setError(formErrorMessage(submitError, 'The settlement could not be requested.'))
                }
              } finally {
                sending.current = false
              }
            })(event)
          }}
        >
          {error ? <Alert severity="error">{error}</Alert> : null}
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
                helperText={fieldState.error?.message ?? 'Optional. Changing the date clears the current quote.'}
                slotProps={{ inputLabel: { shrink: true } }}
                onChange={(event) => {
                  field.onChange(event)
                  setQuote(null)
                  attemptRef.current = null
                }}
                sx={{ mb: 2 }}
              />
            )}
          />
          <Controller
            name="channel"
            control={form.control}
            render={({ field, fieldState }) => (
              <TextField {...field} select label="Channel" fullWidth error={Boolean(fieldState.error)} helperText={fieldState.error?.message} sx={{ mb: 2 }}>
                {REPAYMENT_CHANNELS.map((channel) => (
                  <MenuItem key={channel} value={channel}>
                    {labelOf(channel)}
                  </MenuItem>
                ))}
              </TextField>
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
                helperText={fieldState.error?.message}
                sx={{ mb: 2 }}
              />
            )}
          />
          <FormActions
            submitLabel="Request settlement"
            loading={settleMutation.isPending}
            extra={
              <Button
                type="button"
                variant="outlined"
                disabled={quoteMutation.isPending}
                onClick={() => {
                  setError(null)
                  const valueDate = form.getValues('valueDate')
                  void quoteMutation
                    .mutateAsync(valueDate)
                    .then((next) => {
                      setQuote(next)
                      attemptRef.current = null
                    })
                    .catch((quoteError: unknown) => {
                      setQuote(null)
                      setError(formErrorMessage(quoteError, 'The settlement quote could not be loaded.'))
                    })
                }}
              >
                {quoteMutation.isPending ? 'Requesting quote…' : 'Request quote'}
              </Button>
            }
          />
        </form>
      ) : (
        <Alert severity="warning">You do not have permission to request a settlement. You can still read the balance and the schedule.</Alert>
      )}
      {quote ? (
        <>
          <Alert severity="info">The settlement amount that will be sent is the total due below.</Alert>
          <FactList group="settlement-quote" figures={quoteFigures(quote)} />
        </>
      ) : null}
    </ServicingSection>
  )
}
