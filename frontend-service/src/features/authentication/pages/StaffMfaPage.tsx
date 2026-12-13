import { Alert, Button, Stack } from '@mui/material'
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
import { mfaSchema, type MfaValues } from '../schemas/authSchemas'

function readMfaToken(state: unknown): string | null {
  if (typeof state !== 'object' || state === null || !('mfaToken' in state)) {
    return null
  }
  const token = state.mfaToken
  return typeof token === 'string' && token.length > 0 ? token : null
}

function readFrom(state: unknown): unknown {
  if (typeof state !== 'object' || state === null || !('from' in state)) {
    return undefined
  }
  return state.from
}

export function StaffMfaPage() {
  useDocumentTitle('Authentication code')
  const { verifyStaffMfa } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const mfaToken = readMfaToken(location.state)
  const [formError, setFormError] = useState<string | null>(null)
  const form = useForm<MfaValues>({
    resolver: zodResolver(mfaSchema),
    defaultValues: { code: '' },
  })

  if (!mfaToken) {
    return (
      <AuthCard title="Authentication code" subtitle="Your sign-in challenge is no longer available. Sign in again to receive a new one.">
        <Button component={RouterLink} to="/staff/login" variant="contained">
          Return to sign in
        </Button>
      </AuthCard>
    )
  }

  async function onSubmit(values: MfaValues) {
    if (!mfaToken) {
      return
    }
    setFormError(null)
    try {
      await verifyStaffMfa({ mfaToken, code: values.code })
      navigate(safeReturnPath(readFrom(location.state), 'STAFF'), { replace: true })
    } catch (error) {
      applyApiFieldErrors(error, form.setError)
      setFormError(formErrorMessage(error, 'The authentication code could not be verified'))
    }
  }

  return (
    <AuthCard title="Authentication code" subtitle="Enter the 6 digit code from your authenticator.">
      <Stack component="form" spacing={2} onSubmit={form.handleSubmit(onSubmit)} noValidate>
        {formError ? <Alert severity="error">{formError}</Alert> : null}
        <RhfTextField name="code" control={form.control} label="Authentication code" autoComplete="one-time-code" inputMode="numeric" />
        <FormActions submitLabel="Continue" loading={form.formState.isSubmitting} />
      </Stack>
    </AuthCard>
  )
}
