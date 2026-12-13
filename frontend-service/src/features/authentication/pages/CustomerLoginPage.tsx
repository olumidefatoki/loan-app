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

export function CustomerLoginPage() {
  useDocumentTitle('Customer sign in')
  const { loginCustomer } = useAuth()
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
      await loginCustomer(values)
      const from = typeof location.state === 'object' && location.state && 'from' in location.state ? location.state.from : undefined
      navigate(safeReturnPath(from, 'CUSTOMER'), { replace: true })
    } catch (error) {
      applyApiFieldErrors(error, form.setError)
      setFormError(formErrorMessage(error, 'Sign in failed'))
      setErrorCode(error instanceof ApiRequestError ? error.code : null)
    }
  }

  return (
    <AuthCard title="Customer sign in" subtitle="Individual and SME customers use this sign in.">
      <Stack component="form" spacing={2} onSubmit={form.handleSubmit(onSubmit)} noValidate>
        {notice ? <Alert severity="success">{notice}</Alert> : null}
        {formError ? <Alert severity="error">{formError}</Alert> : null}
        {errorCode === 'ACCOUNT_NOT_VERIFIED' ? (
          <MuiLink component={RouterLink} to="/customer/verify">
            Verify your email or phone number
          </MuiLink>
        ) : null}
        {errorCode === 'PASSWORD_EXPIRED' ? (
          <MuiLink component={RouterLink} to="/customer/forgot-password">
            Reset your password
          </MuiLink>
        ) : null}
        <RhfTextField name="identifier" control={form.control} label="Email or phone number" autoComplete="username" />
        <PasswordField name="password" control={form.control} label="Password" autoComplete="current-password" />
        <FormActions submitLabel="Sign in" loading={form.formState.isSubmitting} />
        <Stack direction="row" spacing={2}>
          <MuiLink component={RouterLink} to="/customer/register">
            Create an account
          </MuiLink>
          <MuiLink component={RouterLink} to="/customer/forgot-password">
            Forgot password
          </MuiLink>
        </Stack>
        <MuiLink component={RouterLink} to="/staff/login">
          Staff sign in
        </MuiLink>
      </Stack>
    </AuthCard>
  )
}
