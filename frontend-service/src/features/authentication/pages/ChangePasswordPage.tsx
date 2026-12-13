import { Alert, Button, FormControlLabel, Radio, RadioGroup, Stack, Typography } from '@mui/material'
import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useNavigate } from 'react-router'
import { FormActions } from '../../../components/forms/FormActions'
import { PageHeader } from '../../../components/navigation/PageHeader'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { ApiRequestError } from '../../../services/apiError'
import type { PrincipalType } from '../../../types/auth'
import { applyApiFieldErrors, formErrorMessage } from '../../../utils/forms'
import { maskEmail, maskValue } from '../../../utils/mask'
import { OtpField } from '../components/OtpField'
import { PasswordField } from '../components/PasswordField'
import { ResendCodeButton } from '../components/ResendCodeButton'
import { useAuth } from '../hooks/useAuth'
import { useRetryCountdown } from '../hooks/useRetryCountdown'
import { resetPasswordSchema, type ResetPasswordValues } from '../schemas/authSchemas'

type ChangePasswordPageProps = {
  portal: PrincipalType
}

type IdentifierChoice = {
  value: string
  label: string
}

export function ChangePasswordPage({ portal }: ChangePasswordPageProps) {
  useDocumentTitle('Change password')
  const { user, forgotPassword, resetPassword, discardLocalSession } = useAuth()
  const navigate = useNavigate()
  const loginPath = portal === 'STAFF' ? '/staff/login' : '/customer/login'
  const choices: IdentifierChoice[] = []
  if (user?.email) {
    choices.push({ value: user.email, label: `Email ${maskEmail(user.email)}` })
  }
  if (user?.phoneNumber) {
    choices.push({ value: user.phoneNumber, label: `Phone ${maskValue(user.phoneNumber)}` })
  }
  const [identifier, setIdentifier] = useState(choices[0]?.value ?? '')
  const [sent, setSent] = useState<string | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const [sending, setSending] = useState(false)
  const [resending, setResending] = useState(false)
  const [retryUntil, setRetryUntil] = useState<number | null>(null)
  const remainingSeconds = useRetryCountdown(retryUntil)
  const form = useForm<ResetPasswordValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { identifier: choices[0]?.value ?? '', code: '', newPassword: '', confirmPassword: '' },
  })

  async function sendCode() {
    if (!identifier) {
      return
    }
    setSending(true)
    setFormError(null)
    try {
      const message = await forgotPassword(identifier)
      form.setValue('identifier', identifier)
      setSent(message)
      setRetryUntil(null)
    } catch (error) {
      setFormError(formErrorMessage(error, 'The reset code could not be sent'))
      if (error instanceof ApiRequestError && error.retryAfterSeconds) {
        setRetryUntil(Date.now() + error.retryAfterSeconds * 1000)
      }
    } finally {
      setSending(false)
    }
  }

  async function resend() {
    setResending(true)
    setFormError(null)
    try {
      setSent(await forgotPassword(identifier))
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

  async function onSubmit(values: ResetPasswordValues) {
    setFormError(null)
    try {
      const message = await resetPassword({
        identifier,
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
      setFormError(formErrorMessage(error, 'The password could not be changed'))
    }
  }

  if (!user) {
    return null
  }

  return (
    <>
      <PageHeader
        title="Change password"
        description="A reset code is sent to your email or phone. There is no separate change-password action. Saving the new password signs every session out, including this one."
      />
      <Stack spacing={2} sx={{ maxWidth: 560 }}>
        {formError ? <Alert severity="error">{formError}</Alert> : null}
        {choices.length === 0 ? (
          <Alert severity="error">This account has no email address or phone number that can receive a code.</Alert>
        ) : (
          <>
            <RadioGroup
              aria-label="Where to send the code"
              value={identifier}
              onChange={(event) => {
                setIdentifier(event.target.value)
                setSent(null)
              }}
            >
              {choices.map((choice) => (
                <FormControlLabel key={choice.label} value={choice.value} control={<Radio />} label={choice.label} />
              ))}
            </RadioGroup>
            {sent ? <Alert severity="success">{sent}</Alert> : null}
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
              <Button type="button" variant="text" onClick={() => navigate(portal === 'STAFF' ? '/staff/profile' : '/customer/profile')}>
                Back to profile
              </Button>
              {sent ? null : (
                <Button type="button" variant="contained" onClick={() => void sendCode()} disabled={sending || remainingSeconds > 0}>
                  {sending ? 'Please wait…' : remainingSeconds > 0 ? `Send code in ${remainingSeconds}s` : 'Send code'}
                </Button>
              )}
            </Stack>
            <Typography variant="body2" color="text.secondary">
              The code is requested with the forgot-password action. A countdown appears only when that response includes a retry delay.
            </Typography>
          </>
        )}
        {sent ? (
          <Stack component="form" spacing={2} onSubmit={form.handleSubmit(onSubmit)} noValidate>
            <OtpField name="code" control={form.control} label="Reset code" maxLength={8} />
            <PasswordField name="newPassword" control={form.control} label="New password" autoComplete="new-password" showStrength />
            <PasswordField name="confirmPassword" control={form.control} label="Confirm password" autoComplete="new-password" />
            <FormActions
              submitLabel="Change password"
              loading={form.formState.isSubmitting}
              extra={<ResendCodeButton remainingSeconds={remainingSeconds} loading={resending} onResend={() => void resend()} />}
            />
          </Stack>
        ) : null}
      </Stack>
    </>
  )
}
