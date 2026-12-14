import { Alert, Checkbox, FormControlLabel, Stack } from '@mui/material'
import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { useNavigate } from 'react-router'
import { ErrorState } from '../../../components/feedback/ErrorState'
import { FormActions } from '../../../components/forms/FormActions'
import { FormSection } from '../../../components/forms/FormSection'
import { RhfTextField } from '../../../components/forms/RhfTextField'
import { PageHeader } from '../../../components/navigation/PageHeader'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { hasPermission } from '../../../utils/permissions'
import { useAuth } from '../../authentication/hooks/useAuth'
import { RhfSelect } from '../components/RhfSelect'
import { applyCollateralFieldErrors, collateralErrorText } from '../formErrors'
import { EMPLOYMENT_STATUSES, employerRequired } from '../labels'
import { toCreateGuarantor } from '../payload'
import { emptyGuarantor, registerGuarantorSchema, type RegisterGuarantorValues } from '../schemas'
import { createGuarantor } from '../services/collateralApi'

export function GuarantorRegisterPage() {
  useDocumentTitle('Register guarantor')
  const { user } = useAuth()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const canManage = hasPermission(user?.permissions, 'GUARANTOR_MANAGE')
  const [formError, setFormError] = useState<string | null>(null)
  const form = useForm<RegisterGuarantorValues>({
    resolver: zodResolver(registerGuarantorSchema),
    defaultValues: emptyGuarantor(),
  })
  const employment = form.watch('employmentStatus')

  if (!canManage) {
    return (
      <ErrorState title="You do not have access" message="Registering a guarantor requires permission to manage guarantors." />
    )
  }

  return (
    <>
      <PageHeader
        title="Register guarantor"
        description="Consent is recorded with the registration. The guarantor is not approved security until verification, a guarantee agreement, and acceptance by a different officer are complete. BVN and NIN are stored sealed and returned only in masked form."
        breadcrumbs={[{ label: 'Collateral', to: '/staff/collateral' }, { label: 'Register guarantor' }]}
      />
      <Stack
        component="form"
        spacing={2}
        onSubmit={form.handleSubmit(async (values) => {
          setFormError(null)
          try {
            const created = await createGuarantor(toCreateGuarantor(values))
            void queryClient.invalidateQueries({ queryKey: ['guarantor', created.id] })
            if (!created.id) {
              throw new Error('The guarantor service did not return a guarantor id')
            }
            await navigate(`/staff/collateral/guarantors/${created.id}`)
          } catch (error) {
            if (!applyCollateralFieldErrors(error, form.setError)) {
              setFormError(collateralErrorText(error, 'The guarantor could not be registered.'))
            }
          }
        })}
      >
        {formError ? (
          <Alert severity="error" role="alert">
            {formError}
          </Alert>
        ) : null}
        <FormSection title="Identity">
          <RhfTextField name="fullName" control={form.control} label="Full name" />
          <RhfTextField name="phoneNumber" control={form.control} label="Phone number" inputMode="tel" />
          <RhfTextField name="email" control={form.control} label="Email" type="email" />
          <RhfTextField name="addressLine" control={form.control} label="Address" />
          <RhfTextField name="bvn" control={form.control} label="BVN" inputMode="numeric" />
          <RhfTextField name="nin" control={form.control} label="NIN" inputMode="numeric" />
          <RhfTextField name="bvnVerificationReference" control={form.control} label="BVN verification reference" />
          <RhfTextField name="ninVerificationReference" control={form.control} label="NIN verification reference" />
        </FormSection>
        <FormSection title="Employment and obligations">
          <RhfSelect name="employmentStatus" control={form.control} label="Employment" options={EMPLOYMENT_STATUSES} />
          <RhfTextField name="employerName" control={form.control} label={employerRequired(employment) ? 'Employer' : 'Employer (optional)'} />
          <RhfTextField name="jobTitle" control={form.control} label="Job title" />
          <RhfTextField name="monthlyIncome" control={form.control} label="Monthly income" inputMode="numeric" />
          <RhfTextField name="monthlyObligations" control={form.control} label="Monthly obligations" inputMode="numeric" />
        </FormSection>
        <FormSection title="Consent" description="Consent must be recorded before the guarantor can be verified.">
          <RhfTextField name="consentStatement" control={form.control} label="Consent statement" />
          <Controller
            name="consentGiven"
            control={form.control}
            render={({ field, fieldState }) => (
              <FormControlLabel
                control={<Checkbox checked={field.value} onChange={(_event, checked) => field.onChange(checked)} />}
                label="The guarantor has given consent"
                sx={fieldState.error ? { color: 'error.main' } : undefined}
              />
            )}
          />
          {form.formState.errors.consentGiven ? (
            <Alert severity="error" role="alert">
              {form.formState.errors.consentGiven.message}
            </Alert>
          ) : null}
        </FormSection>
        <FormActions submitLabel="Register guarantor" loading={form.formState.isSubmitting} onCancel={() => void navigate('/staff/collateral')} />
      </Stack>
    </>
  )
}
