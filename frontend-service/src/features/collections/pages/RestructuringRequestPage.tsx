import { Alert, Stack } from '@mui/material'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { useNavigate } from 'react-router'
import { FormActions } from '../../../components/forms/FormActions'
import { applyApiFieldErrors, formErrorMessage } from '../../../utils/forms'
import { restructuringPath } from '../access'
import { CollectionSelect, CollectionTextField } from '../components/Fields'
import { RestructuringSection } from '../components/RestructuringSection'
import { useRestructuringWorkspace } from '../hooks/restructuring-context'
import { labelOf } from '../labels'
import { restructuringPayload } from '../payload'
import { restructuringSchema, type RestructuringValues } from '../schemas'
import { requestRestructuring } from '../services/collectionsApi'
import { HOLIDAY_RULES, REPAYMENT_FREQUENCIES, RESTRUCTURING_TYPES } from '../types'

const EMPTY: RestructuringValues = {
  type: 'TENOR_EXTENSION',
  justification: '',
  tenure: '',
  interestRate: '',
  repaymentFrequency: '',
  repaymentDayOfMonth: '',
  holidayRule: '',
  revisedInstalment: '',
  moratoriumDays: '',
  partialSettlementAmount: '',
  revisedMaturity: '',
  valueDate: '',
}

export function RestructuringRequestPage() {
  const { loanId, canRequest, refresh } = useRestructuringWorkspace()
  const navigate = useNavigate()
  const sending = useRef(false)
  const [error, setError] = useState<string | null>(null)
  const form = useForm<RestructuringValues>({ resolver: zodResolver(restructuringSchema), defaultValues: EMPTY })
  const mutation = useMutation({ mutationFn: (values: RestructuringValues) => requestRestructuring(loanId, restructuringPayload(values)) })
  const type = form.watch('type')

  return (
    <RestructuringSection
      title="Restructuring request"
      description="The reason is stored with the request. Submitting it sends the request for assessment. It stays pending until a different officer approves it, and it does not alter a historical repayment."
    >
      {canRequest ? null : (
        <Alert severity="info">Your role can review restructuring. Submitting a request needs collection management.</Alert>
      )}
      {canRequest ? (
        <Stack
          component="form"
          spacing={2}
          onSubmit={(event) => {
            void form.handleSubmit(async (values) => {
              if (sending.current) {
                return
              }
              sending.current = true
              setError(null)
              try {
                await mutation.mutateAsync(values)
                refresh()
                void navigate(restructuringPath(loanId, '/assessment'))
              } catch (submitError) {
                if (!applyApiFieldErrors(submitError, form.setError)) {
                  setError(formErrorMessage(submitError, 'The restructuring request could not be submitted.'))
                }
              } finally {
                sending.current = false
              }
            })(event)
          }}
        >
          {error ? <Alert severity="error">{error}</Alert> : null}
          <CollectionSelect
            name="type"
            control={form.control}
            label="Restructuring type"
            options={RESTRUCTURING_TYPES.map((item) => ({ value: item, label: labelOf(item) }))}
          />
          <CollectionTextField
            name="justification"
            control={form.control}
            label="Reason"
            multiline
            helperText="At least 15 characters. Do not enter an identity number."
          />
          {type === 'MATURITY_REVISION' ? null : (
            <CollectionTextField name="tenure" control={form.control} label="Tenure in instalments" helperText="Required for a tenor extension, frequency change, or revised instalment." />
          )}
          {type === 'INTEREST_RESTRUCTURE' ? <CollectionTextField name="interestRate" control={form.control} label="Interest rate" /> : null}
          {type === 'FREQUENCY_CHANGE' ? (
            <CollectionSelect
              name="repaymentFrequency"
              control={form.control}
              label="Repayment frequency"
              options={REPAYMENT_FREQUENCIES.map((item) => ({ value: item, label: labelOf(item) }))}
            />
          ) : null}
          {type === 'REVISED_AMOUNT' ? <CollectionTextField name="revisedInstalment" control={form.control} label="Revised instalment" /> : null}
          {type === 'MORATORIUM' ? <CollectionTextField name="moratoriumDays" control={form.control} label="Moratorium days" /> : null}
          {type === 'PARTIAL_SETTLEMENT' ? (
            <CollectionTextField name="partialSettlementAmount" control={form.control} label="Partial settlement amount" />
          ) : null}
          {type === 'MATURITY_REVISION' ? (
            <CollectionTextField name="revisedMaturity" control={form.control} label="Revised maturity" type="date" />
          ) : null}
          <CollectionTextField name="repaymentDayOfMonth" control={form.control} label="Repayment day" helperText="Optional. Use a day from 1 to 28." />
          <CollectionSelect
            name="holidayRule"
            control={form.control}
            label="Holiday rule"
            allowEmpty
            options={HOLIDAY_RULES.map((item) => ({ value: item, label: labelOf(item) }))}
          />
          <CollectionTextField name="valueDate" control={form.control} label="Value date" type="date" helperText="Optional. The bank rejects a future value date." />
          <FormActions submitLabel="Submit for assessment" loading={mutation.isPending} />
        </Stack>
      ) : null}
    </RestructuringSection>
  )
}
