import { Alert, Stack } from '@mui/material'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { FormActions } from '../../../components/forms/FormActions'
import { applyApiFieldErrors, formErrorMessage } from '../../../utils/forms'
import { activityPayload, type ActivityDraft } from '../payload'
import { activitySchema, type ActivityValues } from '../schemas'
import { recordActivity } from '../services/collectionsApi'
import { ACTIVITY_TYPES, CONTACT_CHANNELS, type ActivityType } from '../types'
import { labelOf } from '../labels'
import { CollectionSelect, CollectionTextField } from './Fields'

type ActivityFormProps = {
  caseId: string
  types: readonly ActivityType[]
  disabled: boolean
  disabledMessage: string
  onRecorded: () => void
}

export function ActivityForm({ caseId, types, disabled, disabledMessage, onRecorded }: ActivityFormProps) {
  const sending = useRef(false)
  const [error, setError] = useState<string | null>(null)
  const form = useForm<ActivityValues>({
    resolver: zodResolver(activitySchema),
    defaultValues: { activityType: types[0] ?? 'NOTE', channel: 'PHONE', summary: '' },
  })
  const mutation = useMutation({ mutationFn: (body: ActivityDraft) => recordActivity(caseId, activityPayload(body)) })
  const typeOptions = ACTIVITY_TYPES.filter((type) => types.includes(type)).map((type) => ({ value: type, label: labelOf(type) }))

  if (disabled) {
    return <Alert severity="info">{disabledMessage}</Alert>
  }

  return (
    <Stack
      component="form"
      spacing={2}
      onSubmit={(event) => {
        void form.handleSubmit(async (values) => {
          if (sending.current || mutation.isPending) {
            return
          }
          sending.current = true
          setError(null)
          try {
            await mutation.mutateAsync(values)
            form.reset({ ...values, summary: '' })
            onRecorded()
          } catch (submitError) {
            if (!applyApiFieldErrors(submitError, form.setError)) {
              setError(formErrorMessage(submitError, 'The activity could not be recorded.'))
            }
          } finally {
            sending.current = false
          }
        })(event)
      }}
    >
      {error ? <Alert severity="error">{error}</Alert> : null}
      <CollectionSelect name="activityType" control={form.control} label="Activity" options={typeOptions} />
      <CollectionSelect
        name="channel"
        control={form.control}
        label="Channel"
        options={CONTACT_CHANNELS.map((channel) => ({ value: channel, label: labelOf(channel) }))}
      />
      <CollectionTextField
        name="summary"
        control={form.control}
        label="Summary"
        multiline
        helperText="Record what happened. Do not type a BVN, NIN, or other identity number."
      />
      <FormActions submitLabel="Record activity" loading={mutation.isPending} />
    </Stack>
  )
}
