import { Alert, Stack } from '@mui/material'
import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useLocation, useNavigate } from 'react-router'
import { FormActions } from '../../../components/forms/FormActions'
import { RhfTextField } from '../../../components/forms/RhfTextField'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { ApiRequestError } from '../../../services/apiError'
import type { PrincipalType } from '../../../types/auth'
import { applyApiFieldErrors, formErrorMessage } from '../../../utils/forms'
import { readStateString } from '../../../utils/locationState'
import { AuthCard } from '../components/AuthCard'
import { OtpField } from '../components/OtpField'
import { PasswordField } from '../components/PasswordField'
import { ResendCodeButton } from '../components/ResendCodeButton'
import { useAuth } from '../hooks/useAuth'
import { useRetryCountdown } from '../hooks/useRetryCountdown'
import { resetPasswordSchema, type ResetPasswordValues } from '../schemas/authSchemas'

type ResetPasswordPageProps = {
  portal?: PrincipalType
}

export function ResetPasswordPage({ portal = 'CUSTOMER' }: ResetPasswordPageProps) {
  useDocumentTitle('Reset password')
  const { resetPassword, forgotPassword, discardLocalSession } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const loginPath = portal === 'STAFF' ? '/staff/login' : '/customer/login'
  const [formError, setFormError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [retryUntil, setRetryUntil] = useState<number | null>(null)
  const [resending, setResending] = useState(false)
  const remainingSeconds = useRetryCountdown(retryUntil)
  const form = useForm<ResetPasswordValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: {
      identifier: readStateString(location.state, 'identifier') ?? '',
      code: '',
      newPassword: '',
      confirmPassword: '',
    },
  })

  async function onSubmit(values: ResetPasswordValues) {
    setFormError(null)
    try {
      const message = await resetPassword({
        identifier: values.identifier,
        code: values.code,
        newPassword: values.newPassword,
      })
      discardLocalSession()
      navigate(loginPath, { replace: true, state: { notice: message } })
    } catch (error) {
      if (error instanceof ApiRequestError) {
        const fieldErrors = error.fieldErrors.map((violation) =>
          violation.field === 'password' ? { ...violation, field: 'newPassword' } : violation,
        )
        applyApiFieldErrors(
          new ApiRequestError(
            error.message,
            error.status,
            error.code,
            fieldErrors,
            error.correlationId,
            error.path,
            error.retryAfterSeconds,
          ),
          form.setError,
        )
      }
      setFormError(formErrorMessage(error, 'The password could not be reset'))
    }
  }

  async function resend() {
    const identifier = form.getValues('identifier').trim()
    if (!identifier) {
      form.setError('identifier', { message: 'Enter your email or phone number' })
      return
    }
    setResending(true)
    setFormError(null)
    setNotice(null)
    try {
      setNotice(await forgotPassword(identifier))
      setRetryUntil(null)
    } catch (error) {
      setFormError(formErrorMessage(error, 'Another code could not be sent'))
      if (error instanceof ApiRequestError && error.retryAfterSeconds) {
        setRetryUntil(Date.now() + error.retryAfterSeconds * 1000)
      }
    } finally {
      setResending(false)
    }
  }

  return (
    <AuthCard title="Reset password" subtitle="Use the code from your email or phone. Resetting the password signs every session out.">
      <Stack component="form" spacing={2} onSubmit={form.handleSubmit(onSubmit)} noValidate>
        {formError ? <Alert severity="error">{formError}</Alert> : null}
        {notice ? <Alert severity="success">{notice}</Alert> : null}
        <RhfTextField name="identifier" control={form.control} label="Email or phone number" autoComplete="username" />
        <OtpField name="code" control={form.control} label="Reset code" maxLength={8} />
        <PasswordField name="newPassword" control={form.control} label="New password" autoComplete="new-password" showStrength />
        <PasswordField name="confirmPassword" control={form.control} label="Confirm password" autoComplete="new-password" />
        <FormActions
          submitLabel="Reset password"
          loading={form.formState.isSubmitting}
          onCancel={() => navigate(loginPath)}
          extra={<ResendCodeButton remainingSeconds={remainingSeconds} loading={resending} onResend={() => void resend()} />}
        />
      </Stack>
    </AuthCard>
  )
}
