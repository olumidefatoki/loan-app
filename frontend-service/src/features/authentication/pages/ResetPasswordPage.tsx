import { Alert, Stack } from '@mui/material'
import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useLocation, useNavigate } from 'react-router'
import { FormActions } from '../../../components/forms/FormActions'
import { RhfTextField } from '../../../components/forms/RhfTextField'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { ApiRequestError } from '../../../services/apiError'
import { applyApiFieldErrors, formErrorMessage } from '../../../utils/forms'
import { AuthCard } from '../components/AuthCard'
import { useAuth } from '../hooks/useAuth'
import { resetPasswordSchema, type ResetPasswordValues } from '../schemas/authSchemas'

function readIdentifier(state: unknown): string {
  if (typeof state === 'object' && state !== null && 'identifier' in state && typeof state.identifier === 'string') {
    return state.identifier
  }
  return ''
}

export function ResetPasswordPage() {
  useDocumentTitle('Reset password')
  const { resetPassword } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [formError, setFormError] = useState<string | null>(null)
  const form = useForm<ResetPasswordValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: {
      identifier: readIdentifier(location.state),
      code: '',
      newPassword: '',
      confirmPassword: '',
    },
  })

  async function onSubmit(values: ResetPasswordValues) {
    setFormError(null)
    try {
      await resetPassword({
        identifier: values.identifier,
        code: values.code,
        newPassword: values.newPassword,
      })
      navigate('/customer/login', { replace: true })
    } catch (error) {
      if (error instanceof ApiRequestError) {
        const fieldErrors = error.fieldErrors.map((violation) =>
          violation.field === 'password' ? { ...violation, field: 'newPassword' } : violation,
        )
        applyApiFieldErrors(
          new ApiRequestError(error.message, error.status, error.code, fieldErrors, error.correlationId, error.path),
          form.setError,
        )
      }
      setFormError(formErrorMessage(error, 'The password could not be reset'))
    }
  }

  return (
    <AuthCard title="Reset password" subtitle="Use the code from your email or phone. This signs you out of other sessions.">
      <Stack component="form" spacing={2} onSubmit={form.handleSubmit(onSubmit)} noValidate>
        {formError ? <Alert severity="error">{formError}</Alert> : null}
        <RhfTextField name="identifier" control={form.control} label="Email or phone number" autoComplete="username" />
        <RhfTextField name="code" control={form.control} label="Reset code" autoComplete="one-time-code" inputMode="numeric" />
        <RhfTextField name="newPassword" control={form.control} label="New password" type="password" autoComplete="new-password" />
        <RhfTextField name="confirmPassword" control={form.control} label="Confirm password" type="password" autoComplete="new-password" />
        <FormActions submitLabel="Reset password" loading={form.formState.isSubmitting} onCancel={() => navigate('/customer/login')} />
      </Stack>
    </AuthCard>
  )
}
