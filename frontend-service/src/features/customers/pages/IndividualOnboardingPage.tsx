import { Alert, Stack } from '@mui/material'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Navigate } from 'react-router'
import { ErrorState } from '../../../components/feedback/ErrorState'
import { LoadingState } from '../../../components/feedback/LoadingState'
import { FormActions } from '../../../components/forms/FormActions'
import { FormSection } from '../../../components/forms/FormSection'
import { RhfTextField } from '../../../components/forms/RhfTextField'
import { PageHeader } from '../../../components/navigation/PageHeader'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { applyApiFieldErrors, formErrorMessage } from '../../../utils/forms'
import { AddressFields } from '../components/AddressFields'
import { ConsentFields } from '../components/ConsentFields'
import { DocumentManager } from '../components/DocumentManager'
import { RhfDateField } from '../components/RhfDateField'
import { RhfSelect } from '../components/RhfSelect'
import { WorkflowSteps } from '../components/WorkflowSteps'
import { useCustomerBundle, useInvalidateCustomer } from '../hooks/useCustomerBundle'
import { individualPayload } from '../payload'
import { individualProfileSchema, type IndividualFormValues } from '../schemas'
import { saveIndividualProfile } from '../services/customerApi'
import { workflowLinks } from '../workflow'

const defaults: IndividualFormValues = {
  firstName: '',
  middleName: '',
  lastName: '',
  dateOfBirth: '',
  phoneNumber: '',
  email: '',
  bvn: '',
  nin: '',
  line1: '',
  line2: '',
  lga: '',
  state: 'Lagos',
  postalCode: '',
  employmentStatus: 'EMPLOYED',
  employerName: '',
  occupation: '',
  monthlyIncome: '',
  monthlyExpenses: '',
  kinName: '',
  kinRelationship: '',
  kinPhone: '',
  kinAddress: '',
  dataProcessing: false,
  identityVerification: false,
}

export function IndividualOnboardingPage() {
  useDocumentTitle('Individual onboarding')
  const bundle = useCustomerBundle({ documents: true })
  const invalidate = useInvalidateCustomer()
  const [formError, setFormError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)
  const form = useForm<IndividualFormValues>({ resolver: zodResolver(individualProfileSchema), defaultValues: defaults })
  const employment = form.watch('employmentStatus')
  const showWork = employment === 'EMPLOYED' || employment === 'SELF_EMPLOYED'
  const mutation = useMutation({
    mutationFn: (values: IndividualFormValues) => saveIndividualProfile(bundle.customerId ?? '', individualPayload(values)),
  })

  if (!bundle.customerId) {
    return <ErrorState title="Customer not found" message="The customer id is not valid." />
  }
  if (bundle.customerQuery.isLoading) {
    return <LoadingState label="Loading the customer" />
  }
  if (bundle.customerQuery.isError || !bundle.customer) {
    return (
      <ErrorState
        title="The customer could not be loaded"
        message={formErrorMessage(bundle.customerQuery.error, 'Try again in a moment.')}
        onRetry={() => void bundle.customerQuery.refetch()}
      />
    )
  }
  if (bundle.customer.customerType === 'SME') {
    return <Navigate to={`/staff/customers/${bundle.customerId}/onboarding/sme`} replace />
  }

  const customerId = bundle.customerId
  const steps = bundle.documentsQuery.isSuccess ? workflowLinks(customerId, bundle.customer, bundle.documents, bundle.kyc) : []

  return (
    <>
      <PageHeader
        title="Individual onboarding"
        description={`${bundle.customer.displayName} · ${bundle.customer.customerReference}. BVN and NIN are submitted once and returned masked.`}
        breadcrumbs={[
          { label: 'Customers', to: '/staff/customers' },
          { label: bundle.customer.displayName, to: `/staff/customers/${customerId}` },
          { label: 'Individual onboarding' },
        ]}
      />
      {steps.length > 0 ? <WorkflowSteps steps={steps} /> : null}
      <Stack spacing={3} sx={{ mt: 3, maxWidth: 800 }}>
        {bundle.customer.individual ? (
          <Alert severity="info">A profile is already stored. Saving again replaces the individual profile. Identity numbers must be entered again because the bank does not return them.</Alert>
        ) : (
          <Alert severity="info">This customer is still in draft onboarding until the profile is saved.</Alert>
        )}
        {bundle.canWrite ? (
          <Stack
            component="form"
            spacing={2}
            noValidate
            onSubmit={form.handleSubmit(async (values) => {
              setFormError(null)
              setSaved(false)
              try {
                await mutation.mutateAsync(values)
                form.reset(defaults)
                setSaved(true)
                invalidate(customerId)
              } catch (error) {
                applyApiFieldErrors(error, form.setError)
                setFormError(formErrorMessage(error, 'The individual profile could not be saved'))
              }
            })}
          >
            {formError ? <Alert severity="error">{formError}</Alert> : null}
            {saved ? <Alert severity="success">Profile saved. Continue with the required documents.</Alert> : null}
            <FormSection title="Customer information">
              <RhfTextField name="firstName" control={form.control} label="First name" autoComplete="given-name" />
              <RhfTextField name="middleName" control={form.control} label="Middle name" autoComplete="additional-name" />
              <RhfTextField name="lastName" control={form.control} label="Last name" autoComplete="family-name" />
              <RhfDateField name="dateOfBirth" control={form.control} label="Date of birth" />
              <RhfTextField name="phoneNumber" control={form.control} label="Phone number" autoComplete="tel" />
              <RhfTextField name="email" control={form.control} label="Email" autoComplete="email" />
              <RhfTextField name="bvn" control={form.control} label="BVN" inputMode="numeric" autoComplete="off" />
              <RhfTextField name="nin" control={form.control} label="NIN" inputMode="numeric" autoComplete="off" />
            </FormSection>
            <FormSection title="Residential address">
              <AddressFields
                control={form.control}
                line1="line1"
                line2="line2"
                lga="lga"
                state="state"
                postalCode="postalCode"
              />
            </FormSection>
            <FormSection title="Employment and income">
              <RhfSelect
                name="employmentStatus"
                control={form.control}
                label="Employment"
                options={[
                  { value: 'EMPLOYED', label: 'Employed' },
                  { value: 'SELF_EMPLOYED', label: 'Self-employed' },
                  { value: 'UNEMPLOYED', label: 'Unemployed' },
                  { value: 'STUDENT', label: 'Student' },
                  { value: 'RETIRED', label: 'Retired' },
                ]}
              />
              {showWork ? (
                <>
                  <RhfTextField name="employerName" control={form.control} label="Employer" />
                  <RhfTextField name="occupation" control={form.control} label="Occupation" />
                </>
              ) : null}
              <RhfTextField name="monthlyIncome" control={form.control} label="Monthly income (NGN)" inputMode="numeric" />
              <RhfTextField name="monthlyExpenses" control={form.control} label="Monthly expenses (NGN)" inputMode="numeric" />
            </FormSection>
            <FormSection title="Next of kin">
              <RhfTextField name="kinName" control={form.control} label="Full name" />
              <RhfTextField name="kinRelationship" control={form.control} label="Relationship" />
              <RhfTextField name="kinPhone" control={form.control} label="Phone number" autoComplete="tel" />
              <RhfTextField name="kinAddress" control={form.control} label="Address" />
            </FormSection>
            <FormSection title="Consent">
              <ConsentFields control={form.control} dataProcessing="dataProcessing" identityVerification="identityVerification" />
            </FormSection>
            <FormActions submitLabel="Save individual profile" loading={mutation.isPending} />
          </Stack>
        ) : (
          <Alert severity="info">Saving a profile requires permission to create customers.</Alert>
        )}
        <DocumentManager
          customerId={customerId}
          customerType="INDIVIDUAL"
          documents={bundle.documents}
          loading={bundle.documentsQuery.isLoading}
          error={bundle.documentsQuery.error}
          onRetry={() => void bundle.documentsQuery.refetch()}
          canWrite={bundle.canWrite}
        />
      </Stack>
    </>
  )
}
