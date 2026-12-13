import { Alert, Link as MuiLink, Stack } from '@mui/material'
import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link as RouterLink, useLocation, useNavigate } from 'react-router'
import { FormActions } from '../../../components/forms/FormActions'
import { RhfTextField } from '../../../components/forms/RhfTextField'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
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
  const form = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { identifier: '', password: '' },
  })

  async function onSubmit(values: LoginValues) {
    setFormError(null)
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
    }
  }

  return (
    <AuthCard title="Staff sign in" subtitle="Use your staff email or phone number. Privileged roles continue with an authenticator code.">
      <Stack component="form" spacing={2} onSubmit={form.handleSubmit(onSubmit)} noValidate>
        {formError ? <Alert severity="error">{formError}</Alert> : null}
        <RhfTextField name="identifier" control={form.control} label="Email or phone number" autoComplete="username" />
        <RhfTextField name="password" control={form.control} label="Password" type="password" autoComplete="current-password" />
        <FormActions submitLabel="Sign in" loading={form.formState.isSubmitting} />
        <MuiLink component={RouterLink} to="/customer/login">
          Customer sign in
        </MuiLink>
      </Stack>
    </AuthCard>
  )
}
