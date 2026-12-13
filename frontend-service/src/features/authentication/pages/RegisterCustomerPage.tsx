import { Alert, Link as MuiLink, MenuItem, Stack, TextField } from '@mui/material'
import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { Link as RouterLink, useNavigate } from 'react-router'
import { FormActions } from '../../../components/forms/FormActions'
import { FormSection } from '../../../components/forms/FormSection'
import { RhfTextField } from '../../../components/forms/RhfTextField'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { applyApiFieldErrors, formErrorMessage } from '../../../utils/forms'
import { AuthCard } from '../components/AuthCard'
import { PasswordField } from '../components/PasswordField'
import { useAuth } from '../hooks/useAuth'
import { registerSchema, type RegisterValues } from '../schemas/authSchemas'

export function RegisterCustomerPage() {
  useDocumentTitle('Create an account')
  const { registerCustomer } = useAuth()
  const navigate = useNavigate()
  const [formError, setFormError] = useState<string | null>(null)
  const [customerType, setCustomerType] = useState<RegisterValues['customerType']>('INDIVIDUAL')
  const form = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      customerType: 'INDIVIDUAL',
      fullName: '',
      email: '',
      phoneNumber: '',
      password: '',
      confirmPassword: '',
      businessName: '',
    },
  })

  async function onSubmit(values: RegisterValues) {
    setFormError(null)
    try {
      const response = await registerCustomer({
        customerType: values.customerType,
        fullName: values.fullName,
        email: values.email,
        phoneNumber: values.phoneNumber,
        password: values.password,
        businessName: values.customerType === 'SME' ? values.businessName : undefined,
      })
      navigate('/customer/verify', {
        state: { identifier: values.email, purposes: response.verificationRequired },
      })
    } catch (error) {
      applyApiFieldErrors(error, form.setError)
      setFormError(formErrorMessage(error, 'The account could not be created'))
    }
  }

  return (
    <AuthCard title="Create an account" subtitle="Register as an individual or an SME. You will verify your email and phone number before signing in.">
      <Stack component="form" spacing={2} onSubmit={form.handleSubmit(onSubmit)} noValidate>
        {formError ? <Alert severity="error">{formError}</Alert> : null}
        <FormSection title="Account">
          <Controller
            name="customerType"
            control={form.control}
            render={({ field }) => (
              <TextField
                select
                label="Customer type"
                name={field.name}
                value={field.value}
                onBlur={field.onBlur}
                inputRef={field.ref}
                onChange={(event) => {
                  const next = event.target.value as RegisterValues['customerType']
                  field.onChange(next)
                  setCustomerType(next)
                }}
              >
                <MenuItem value="INDIVIDUAL">Individual</MenuItem>
                <MenuItem value="SME">SME</MenuItem>
              </TextField>
            )}
          />
          <RhfTextField name="fullName" control={form.control} label="Full name" autoComplete="name" />
          {customerType === 'SME' ? (
            <RhfTextField name="businessName" control={form.control} label="Business name" autoComplete="organization" />
          ) : null}
          <RhfTextField name="email" control={form.control} label="Email" type="email" autoComplete="email" />
          <RhfTextField name="phoneNumber" control={form.control} label="Phone number" autoComplete="tel" inputMode="tel" />
          <PasswordField name="password" control={form.control} label="Password" autoComplete="new-password" showStrength />
          <PasswordField name="confirmPassword" control={form.control} label="Confirm password" autoComplete="new-password" />
        </FormSection>
        <FormActions submitLabel="Create account" loading={form.formState.isSubmitting} />
        <MuiLink component={RouterLink} to="/customer/login">
          Already registered? Sign in
        </MuiLink>
      </Stack>
    </AuthCard>
  )
}
