import { Alert, Link as MuiLink, Stack } from '@mui/material'
import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link as RouterLink, useLocation, useNavigate } from 'react-router'
import { FormActions } from '../../../components/forms/FormActions'
import { RhfTextField } from '../../../components/forms/RhfTextField'
import { readStateString } from '../../../utils/locationState'
import { PasswordField } from '../components/PasswordField'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { ApiRequestError } from '../../../services/apiError'
import { applyApiFieldErrors, formErrorMessage } from '../../../utils/forms'
import { safeReturnPath } from '../../../utils/redirect'
import { AuthCard } from '../components/AuthCard'
import { useAuth } from '../hooks/useAuth'
import { loginSchema, type LoginValues } from '../schemas/authSchemas'

export function StaffLoginPage() {
  useDocumentTitle('Staff sign in')
  const { loginStaff } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [formError, setFormError] = useState<string | null>(null)
  const [errorCode, setErrorCode] = useState<string | null>(null)
  const notice = readStateString(location.state, 'notice')
  const form = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { identifier: '', password: '' },
  })

  async function onSubmit(values: LoginValues) {
    setFormError(null)
    setErrorCode(null)
    try {
      const result = await loginStaff(values)
      if (result.status === 'mfa') {
        navigate('/staff/mfa', { state: { mfaToken: result.mfaToken } })
        return
      }
      const from = typeof location.state === 'object' && location.state && 'from' in location.state ? location.state.from : undefined
      navigate(safeReturnPath(from, 'STAFF'), { replace: true })
    } catch (error) {
      applyApiFieldErrors(error, form.setError)
      setFormError(formErrorMessage(error, 'Sign in failed'))
      setErrorCode(error instanceof ApiRequestError ? error.code : null)
    }
  }

  return (
    <AuthCard title="Staff sign in" subtitle="Use your staff email or phone number. Privileged roles continue with an authenticator code.">
      <Stack component="form" spacing={2} onSubmit={form.handleSubmit(onSubmit)} noValidate>
        {notice ? <Alert severity="success">{notice}</Alert> : null}
        {formError ? <Alert severity="error">{formError}</Alert> : null}
        {errorCode === 'PASSWORD_EXPIRED' ? (
          <MuiLink component={RouterLink} to="/staff/forgot-password">
            Reset your password
          </MuiLink>
        ) : null}
        <RhfTextField name="identifier" control={form.control} label="Email or phone number" autoComplete="username" />
        <PasswordField name="password" control={form.control} label="Password" autoComplete="current-password" />
        <FormActions submitLabel="Sign in" loading={form.formState.isSubmitting} />
        <MuiLink component={RouterLink} to="/staff/forgot-password">
          Forgot password
        </MuiLink>
        <MuiLink component={RouterLink} to="/customer/login">
          Customer sign in
        </MuiLink>
      </Stack>
    </AuthCard>
  )
}
