import { Alert, MenuItem, Stack, TextField, Typography } from '@mui/material'
import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { useLocation, useNavigate } from 'react-router'
import { FormActions } from '../../../components/forms/FormActions'
import { RhfTextField } from '../../../components/forms/RhfTextField'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { applyApiFieldErrors, formErrorMessage } from '../../../utils/forms'
import { AuthCard } from '../components/AuthCard'
import { OtpField } from '../components/OtpField'
import { useAuth } from '../hooks/useAuth'
import { verifyOtpSchema, type VerifyOtpValues } from '../schemas/authSchemas'

const PURPOSE_LABELS = {
  EMAIL_VERIFICATION: 'Email verification',
  PHONE_VERIFICATION: 'Phone verification',
} as const

function readIdentifier(state: unknown): string {
  if (typeof state === 'object' && state !== null && 'identifier' in state && typeof state.identifier === 'string') {
    return state.identifier
  }
  return ''
}

export function VerifyOtpPage() {
  useDocumentTitle('Verify your account')
  const { verifyOtp } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [formError, setFormError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const form = useForm<VerifyOtpValues>({
    resolver: zodResolver(verifyOtpSchema),
    defaultValues: {
      identifier: readIdentifier(location.state),
      purpose: 'EMAIL_VERIFICATION',
      code: '',
    },
  })

  async function onSubmit(values: VerifyOtpValues) {
    setFormError(null)
    setSuccess(null)
    try {
      const message = await verifyOtp(values)
      setSuccess(message)
      form.setValue('code', '')
    } catch (error) {
      applyApiFieldErrors(error, form.setError)
      setFormError(formErrorMessage(error, 'The code could not be verified'))
    }
  }

  return (
    <AuthCard title="Verify your account" subtitle="Enter the code sent to your email or phone. You can sign in after both are verified.">
      <Stack component="form" spacing={2} onSubmit={form.handleSubmit(onSubmit)} noValidate>
        {formError ? <Alert severity="error">{formError}</Alert> : null}
        {success ? <Alert severity="success">{success}</Alert> : null}
        <RhfTextField name="identifier" control={form.control} label="Email or phone number" autoComplete="username" />
        <Controller
          name="purpose"
          control={form.control}
          render={({ field, fieldState }) => (
            <TextField {...field} select label="Code type" error={Boolean(fieldState.error)} helperText={fieldState.error?.message}>
              {Object.entries(PURPOSE_LABELS).map(([value, label]) => (
                <MenuItem key={value} value={value}>
                  {label}
                </MenuItem>
              ))}
            </TextField>
          )}
        />
        <OtpField name="code" control={form.control} label="Verification code" maxLength={8} />
        <Typography variant="body2" color="text.secondary">
          Registration is the only action that issues an email or phone verification code. This screen cannot request another one.
        </Typography>
        <FormActions
          submitLabel="Verify"
          loading={form.formState.isSubmitting}
          onCancel={() => navigate('/customer/login')}
          cancelLabel="Back to sign in"
        />
      </Stack>
    </AuthCard>
  )
}
