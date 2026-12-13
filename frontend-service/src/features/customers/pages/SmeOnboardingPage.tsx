import { Alert, Button, Stack, Typography } from '@mui/material'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import { useFieldArray, useForm } from 'react-hook-form'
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
import { PartyManager } from '../components/PartyManager'
import { RhfSelect } from '../components/RhfSelect'
import { WorkflowSteps } from '../components/WorkflowSteps'
import { useCustomerBundle, useInvalidateCustomer } from '../hooks/useCustomerBundle'
import { incorporationDateFromYears } from '../labels'
import { smePayload } from '../payload'
import { smeProfileSchema, type SmeFormValues } from '../schemas'
import { saveSmeProfile } from '../services/customerApi'
import { workflowLinks } from '../workflow'

const emptyRepresentative = { fullName: '', phoneNumber: '', email: '', position: '' }

const defaults: SmeFormValues = {
  registeredBusinessName: '',
  tradingName: '',
  cacRegistrationNumber: '',
  businessType: 'LIMITED_LIABILITY',
  businessSector: '',
  yearsInOperation: '',
  line1: '',
  line2: '',
  lga: '',
  state: 'Lagos',
  postalCode: '',
  annualTurnover: '',
  monthlyRevenue: '',
  operatingExpenses: '',
  taxIdentificationNumber: '',
  representatives: [emptyRepresentative],
  dataProcessing: false,
  identityVerification: false,
}

export function SmeOnboardingPage() {
  useDocumentTitle('SME onboarding')
  const bundle = useCustomerBundle({ documents: true })
  const invalidate = useInvalidateCustomer()
  const [formError, setFormError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)
  const form = useForm<SmeFormValues>({ resolver: zodResolver(smeProfileSchema), defaultValues: defaults })
  const representatives = useFieldArray({ control: form.control, name: 'representatives' })
  const years = form.watch('yearsInOperation')
  const mutation = useMutation({
    mutationFn: (values: SmeFormValues) => saveSmeProfile(bundle.customerId ?? '', smePayload(values)),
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
  if (bundle.customer.customerType === 'INDIVIDUAL') {
    return <Navigate to={`/staff/customers/${bundle.customerId}/onboarding/individual`} replace />
  }

  const customerId = bundle.customerId
  const steps = bundle.documentsQuery.isSuccess ? workflowLinks(customerId, bundle.customer, bundle.documents, bundle.kyc) : []
  const derivedDate = /^\d{1,3}$/.test(years) ? incorporationDateFromYears(Number(years)) : null

  return (
    <>
      <PageHeader
        title="SME onboarding"
        description={`${bundle.customer.displayName} · ${bundle.customer.customerReference}. The tax number is returned masked.`}
        breadcrumbs={[
          { label: 'Customers', to: '/staff/customers' },
          { label: bundle.customer.displayName, to: `/staff/customers/${customerId}` },
          { label: 'SME onboarding' },
        ]}
      />
      {steps.length > 0 ? <WorkflowSteps steps={steps} /> : null}
      <Stack spacing={3} sx={{ mt: 3, maxWidth: 800 }}>
        {bundle.customer.sme ? (
          <Alert severity="info">An SME profile is already stored. Saving again replaces it and keeps beneficial owners already added.</Alert>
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
                setFormError(formErrorMessage(error, 'The SME profile could not be saved'))
              }
            })}
          >
            {formError ? <Alert severity="error">{formError}</Alert> : null}
            {saved ? <Alert severity="success">Profile saved. Add directors, beneficial owners, and the CAC documents before verification.</Alert> : null}
            <FormSection title="Business">
              <RhfTextField name="registeredBusinessName" control={form.control} label="Registered business name" />
              <RhfTextField name="tradingName" control={form.control} label="Trading name" />
              <RhfTextField name="cacRegistrationNumber" control={form.control} label="CAC registration number" autoComplete="off" />
              <RhfSelect
                name="businessType"
                control={form.control}
                label="Business type"
                options={[
                  { value: 'SOLE_PROPRIETORSHIP', label: 'Sole proprietorship' },
                  { value: 'PARTNERSHIP', label: 'Partnership' },
                  { value: 'LIMITED_LIABILITY', label: 'Limited liability' },
                  { value: 'PUBLIC_LIMITED', label: 'Public limited' },
                  { value: 'INCORPORATED_TRUSTEE', label: 'Incorporated trustee' },
                  { value: 'COOPERATIVE', label: 'Cooperative' },
                ]}
              />
              <RhfTextField name="businessSector" control={form.control} label="Business sector" />
              <RhfTextField name="yearsInOperation" control={form.control} label="Years in operation" inputMode="numeric" />
              {derivedDate ? <Typography color="text.secondary">Recorded as incorporated on {derivedDate}.</Typography> : null}
            </FormSection>
            <FormSection title="Business address">
              <AddressFields control={form.control} line1="line1" line2="line2" lga="lga" state="state" postalCode="postalCode" />
            </FormSection>
            <FormSection title="Financials">
              <RhfTextField name="annualTurnover" control={form.control} label="Annual turnover (NGN)" inputMode="numeric" />
              <RhfTextField name="monthlyRevenue" control={form.control} label="Monthly revenue (NGN)" inputMode="numeric" />
              <RhfTextField name="operatingExpenses" control={form.control} label="Operating expenses (NGN)" inputMode="numeric" />
              <RhfTextField name="taxIdentificationNumber" control={form.control} label="Tax identification number" autoComplete="off" />
            </FormSection>
            <FormSection title="Authorised representatives">
              {representatives.fields.map((field, index) => (
                <Stack key={field.id} spacing={2}>
                  <RhfTextField name={`representatives.${index}.fullName`} control={form.control} label="Full name" />
                  <RhfTextField name={`representatives.${index}.phoneNumber`} control={form.control} label="Phone number" autoComplete="tel" />
                  <RhfTextField name={`representatives.${index}.email`} control={form.control} label="Email" autoComplete="email" />
                  <RhfTextField name={`representatives.${index}.position`} control={form.control} label="Position" />
                  {representatives.fields.length > 1 ? (
                    <Button type="button" onClick={() => representatives.remove(index)}>
                      Remove representative
                    </Button>
                  ) : null}
                </Stack>
              ))}
              <Button type="button" onClick={() => representatives.append(emptyRepresentative)}>
                Add representative
              </Button>
            </FormSection>
            <FormSection title="Consent">
              <ConsentFields control={form.control} dataProcessing="dataProcessing" identityVerification="identityVerification" />
            </FormSection>
            <FormActions submitLabel="Save SME profile" loading={mutation.isPending} />
          </Stack>
        ) : (
          <Alert severity="info">Saving a profile requires permission to create customers.</Alert>
        )}
        <PartyManager
          customerId={customerId}
          directors={bundle.customer.directors ?? []}
          owners={bundle.customer.beneficialOwners ?? []}
          canWrite={bundle.canWrite}
        />
        <DocumentManager
          customerId={customerId}
          customerType="SME"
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
