import { Alert, Stack } from '@mui/material'
import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useNavigate } from 'react-router'
import { FormActions } from '../../../components/forms/FormActions'
import { RhfTextField } from '../../../components/forms/RhfTextField'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { formErrorMessage } from '../../../utils/forms'
import { AuthCard } from '../components/AuthCard'
import { useAuth } from '../hooks/useAuth'
import { forgotPasswordSchema, type ForgotPasswordValues } from '../schemas/authSchemas'
import type { PrincipalType } from '../../../types/auth'

type ForgotPasswordPageProps = {
  portal?: PrincipalType
}

export function ForgotPasswordPage({ portal = 'CUSTOMER' }: ForgotPasswordPageProps) {
  useDocumentTitle('Forgot password')
  const { forgotPassword } = useAuth()
  const navigate = useNavigate()
  const [formError, setFormError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const loginPath = portal === 'STAFF' ? '/staff/login' : '/customer/login'
  const resetPath = portal === 'STAFF' ? '/staff/reset-password' : '/customer/reset-password'
  const form = useForm<ForgotPasswordValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { identifier: '' },
  })

  async function onSubmit(values: ForgotPasswordValues) {
    setFormError(null)
    setSuccess(null)
    try {
      const message = await forgotPassword(values.identifier)
      setSuccess(message)
    } catch (error) {
      setFormError(formErrorMessage(error, 'The reset request could not be sent'))
    }
  }

  return (
    <AuthCard
      title="Forgot password"
      subtitle="If an account matches, the bank sends a reset code. The response does not reveal whether the account exists."
    >
      <Stack component="form" spacing={2} onSubmit={form.handleSubmit(onSubmit)} noValidate>
        {formError ? <Alert severity="error">{formError}</Alert> : null}
        {success ? <Alert severity="success">{success}</Alert> : null}
        <RhfTextField name="identifier" control={form.control} label="Email or phone number" autoComplete="username" />
        <FormActions
          submitLabel={success ? 'Send another code' : 'Send code'}
          loading={form.formState.isSubmitting}
          onCancel={() => navigate(success ? resetPath : loginPath, { state: { identifier: form.getValues('identifier') } })}
          cancelLabel={success ? 'Enter the code' : 'Back to sign in'}
        />
      </Stack>
    </AuthCard>
  )
}
