import { Alert, MenuItem, Stack, TextField } from '@mui/material'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { useNavigate } from 'react-router'
import { FormActions } from '../../../components/forms/FormActions'
import { PageHeader } from '../../../components/navigation/PageHeader'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { applyApiFieldErrors, formErrorMessage } from '../../../utils/forms'
import { COMPLAINT_CATEGORIES, complaintPath, complaintsHome } from '../access'
import { labelOf } from '../labels'
import { submitComplaintSchema, type SubmitComplaintValues } from '../schemas'
import { submitComplaint } from '../services/complaintApi'

const EMPTY: SubmitComplaintValues = {
  category: 'SERVICE',
  subject: '',
  description: '',
}

export function SubmitComplaintPage() {
  useDocumentTitle('New complaint')
  const navigate = useNavigate()
  const [error, setError] = useState<string | null>(null)
  const form = useForm<SubmitComplaintValues>({ resolver: zodResolver(submitComplaintSchema), defaultValues: EMPTY })
  const mutation = useMutation({
    mutationFn: submitComplaint,
    onSuccess: (complaint) => {
      navigate(complaintPath('CUSTOMER', complaint.id))
    },
    onError: (submitError) => {
      if (!applyApiFieldErrors(submitError, form.setError)) {
        setError(formErrorMessage(submitError, 'The complaint could not be submitted'))
      }
    },
  })

  return (
    <>
      <PageHeader
        title="New complaint"
        description="This is filed against your own customer record. Do not include passwords, tokens, or full identity numbers."
        breadcrumbs={[{ label: 'Complaints', to: complaintsHome('CUSTOMER') }, { label: 'New complaint' }]}
      />
      <Stack
        component="form"
        spacing={2}
        sx={{ maxWidth: 720 }}
        onSubmit={form.handleSubmit((values) => {
          setError(null)
          mutation.mutate({
            category: values.category,
            subject: values.subject.trim(),
            description: values.description.trim(),
          })
        })}
      >
        {error ? <Alert severity="error">{error}</Alert> : null}
        <Controller
          name="category"
          control={form.control}
          render={({ field, fieldState }) => (
            <TextField
              {...field}
              select
              label="Category"
              error={Boolean(fieldState.error)}
              helperText={fieldState.error?.message}
            >
              {COMPLAINT_CATEGORIES.map((category) => (
                <MenuItem key={category} value={category}>
                  {labelOf(category)}
                </MenuItem>
              ))}
            </TextField>
          )}
        />
        <Controller
          name="subject"
          control={form.control}
          render={({ field, fieldState }) => (
            <TextField
              {...field}
              label="Subject"
              error={Boolean(fieldState.error)}
              helperText={fieldState.error?.message}
            />
          )}
        />
        <Controller
          name="description"
          control={form.control}
          render={({ field, fieldState }) => (
            <TextField
              {...field}
              label="Description"
              multiline
              minRows={4}
              error={Boolean(fieldState.error)}
              helperText={fieldState.error?.message ?? 'Describe what happened. Leave out card numbers and identity numbers.'}
            />
          )}
        />
        <FormActions submitLabel="Submit complaint" loading={mutation.isPending} />
      </Stack>
    </>
  )
}
