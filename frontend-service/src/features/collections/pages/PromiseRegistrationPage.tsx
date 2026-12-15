import { Alert, Stack } from '@mui/material'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { useNavigate } from 'react-router'
import { FormActions } from '../../../components/forms/FormActions'
import { applyApiFieldErrors, formErrorMessage } from '../../../utils/forms'
import { casePath } from '../access'
import { CaseSection } from '../components/CaseSection'
import { CollectionTextField } from '../components/Fields'
import { useCaseWorkspace } from '../hooks/case-context'
import { promisePayload } from '../payload'
import { promiseSchema, type PromiseValues } from '../schemas'
import { registerPromise } from '../services/collectionsApi'

export function PromiseRegistrationPage() {
  const { caseId, canManage, closed, refresh } = useCaseWorkspace()
  const navigate = useNavigate()
  const sending = useRef(false)
  const [error, setError] = useState<string | null>(null)
  const form = useForm<PromiseValues>({ resolver: zodResolver(promiseSchema), defaultValues: { amount: '', promiseDate: '', note: '' } })
  const mutation = useMutation({ mutationFn: (values: PromiseValues) => registerPromise(caseId, promisePayload(values)) })
  const blocked = !canManage
    ? 'Your role can view promises. Registering one needs collection management.'
    : closed
      ? 'This case is closed. The bank rejects a new promise on it.'
      : null

  return (
    <CaseSection
      title="Register promise to pay"
      description="The promise is stored as a new record. It does not post a repayment, and the amount and date cannot be edited afterwards."
    >
      {blocked ? <Alert severity="info">{blocked}</Alert> : null}
      {blocked ? null : (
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
                void navigate(casePath(caseId, '/promises'))
              } catch (submitError) {
                if (!applyApiFieldErrors(submitError, form.setError)) {
                  setError(formErrorMessage(submitError, 'The promise could not be recorded.'))
                }
              } finally {
                sending.current = false
              }
            })(event)
          }}
        >
          {error ? <Alert severity="error">{error}</Alert> : null}
          <CollectionTextField name="amount" control={form.control} label="Amount" helperText="The amount the customer committed to pay." />
          <CollectionTextField name="promiseDate" control={form.control} label="Promise date" type="date" helperText="The bank rejects a date before its business date." />
          <CollectionTextField name="note" control={form.control} label="Note" multiline helperText="Optional. Do not enter an identity number." />
          <FormActions submitLabel="Register promise" loading={mutation.isPending} />
        </Stack>
      )}
    </CaseSection>
  )
}
