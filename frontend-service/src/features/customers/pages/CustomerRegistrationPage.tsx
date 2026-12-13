import { Alert, Button, Stack } from '@mui/material'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useNavigate } from 'react-router'
import { ErrorState } from '../../../components/feedback/ErrorState'
import { FormActions } from '../../../components/forms/FormActions'
import { FormSection } from '../../../components/forms/FormSection'
import { RhfTextField } from '../../../components/forms/RhfTextField'
import { PageHeader } from '../../../components/navigation/PageHeader'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { applyApiFieldErrors, formErrorMessage } from '../../../utils/forms'
import { hasPermission } from '../../../utils/permissions'
import { useAuth } from '../../authentication/hooks/useAuth'
import { ConsentFields } from '../components/ConsentFields'
import { RhfSelect } from '../components/RhfSelect'
import { useInvalidateCustomer } from '../hooks/useCustomerBundle'
import { registrationPayload } from '../payload'
import { registrationSchema, type RegistrationFormValues } from '../schemas'
import { createCustomer } from '../services/customerApi'

const DRAFT_KEY = 'mfb.customerRegistrationDraft'

const emptyValues: RegistrationFormValues = {
  customerType: 'INDIVIDUAL',
  category: '',
  branchId: '',
  firstName: '',
  middleName: '',
  lastName: '',
  businessName: '',
  email: '',
  phoneNumber: '',
  dataProcessing: false,
  identityVerification: false,
}

function readDraft(branchId: string): RegistrationFormValues {
  try {
    const raw = sessionStorage.getItem(DRAFT_KEY)
    if (!raw) {
      return { ...emptyValues, branchId }
    }
    const parsed = JSON.parse(raw) as Partial<RegistrationFormValues>
    return {
      ...emptyValues,
      ...parsed,
      branchId: typeof parsed.branchId === 'string' && parsed.branchId.length > 0 ? parsed.branchId : branchId,
      dataProcessing: parsed.dataProcessing === true,
      identityVerification: parsed.identityVerification === true,
    }
  } catch {
    return { ...emptyValues, branchId }
  }
}

export function CustomerRegistrationPage() {
  useDocumentTitle('Register customer')
  const { user } = useAuth()
  const canCreate = hasPermission(user?.permissions, 'CUSTOMER_CREATE')
  const navigate = useNavigate()
  const invalidate = useInvalidateCustomer()
  const branches = user?.branchIds ?? []
  const [formError, setFormError] = useState<string | null>(null)
  const [draftSaved, setDraftSaved] = useState(false)
  const form = useForm<RegistrationFormValues>({
    resolver: zodResolver(registrationSchema),
    defaultValues: readDraft(branches[0] ?? ''),
  })
  const customerType = form.watch('customerType')
  const mutation = useMutation({
    mutationFn: (values: RegistrationFormValues) => createCustomer(registrationPayload(values)),
  })

  if (!canCreate) {
    return (
      <ErrorState
        title="You do not have access"
        message="Registering a customer requires permission to create customers."
      />
    )
  }

  return (
    <>
      <PageHeader
        title="Register customer"
        description="This creates the customer record. Profile, documents, and verification continue on the onboarding workflow."
        breadcrumbs={[
          { label: 'Customers', to: '/staff/customers' },
          { label: 'Register' },
        ]}
      />
      <Stack
        component="form"
        spacing={2}
        noValidate
        sx={{ maxWidth: 720 }}
        onSubmit={form.handleSubmit(async (values) => {
          setFormError(null)
          setDraftSaved(false)
          try {
            const created = await mutation.mutateAsync(values)
            sessionStorage.removeItem(DRAFT_KEY)
            invalidate(created.id)
            const path =
              created.customerType === 'SME'
                ? `/staff/customers/${created.id}/onboarding/sme`
                : `/staff/customers/${created.id}/onboarding/individual`
            await navigate(path)
          } catch (error) {
            applyApiFieldErrors(error, form.setError)
            setFormError(formErrorMessage(error, 'The customer could not be registered'))
          }
        })}
      >
        {formError ? <Alert severity="error">{formError}</Alert> : null}
        {draftSaved ? <Alert severity="success">Draft saved in this browser session.</Alert> : null}
        <FormSection title="Customer">
          <RhfSelect
            name="customerType"
            control={form.control}
            label="Customer type"
            options={[
              { value: 'INDIVIDUAL', label: 'Individual' },
              { value: 'SME', label: 'SME' },
            ]}
          />
          <RhfSelect
            name="category"
            control={form.control}
            label="Category"
            options={[
              { value: '', label: 'Leave unset' },
              { value: 'RETAIL', label: 'Retail' },
              { value: 'MICRO', label: 'Micro' },
              { value: 'SMALL', label: 'Small' },
              { value: 'MEDIUM', label: 'Medium' },
              { value: 'CORPORATE', label: 'Corporate' },
            ]}
          />
          {branches.length > 0 ? (
            <RhfSelect
              name="branchId"
              control={form.control}
              label="Branch"
              options={branches.map((branchId) => ({ value: branchId, label: branchId }))}
            />
          ) : (
            <RhfTextField name="branchId" control={form.control} label="Branch id" />
          )}
        </FormSection>
        {customerType === 'INDIVIDUAL' ? (
          <FormSection title="Name">
            <RhfTextField name="firstName" control={form.control} label="First name" autoComplete="given-name" />
            <RhfTextField name="middleName" control={form.control} label="Middle name" autoComplete="additional-name" />
            <RhfTextField name="lastName" control={form.control} label="Last name" autoComplete="family-name" />
          </FormSection>
        ) : (
          <FormSection title="Business">
            <RhfTextField name="businessName" control={form.control} label="Registered business name" />
          </FormSection>
        )}
        <FormSection title="Contact">
          <RhfTextField name="phoneNumber" control={form.control} label="Phone number" autoComplete="tel" />
          <RhfTextField name="email" control={form.control} label="Email" autoComplete="email" />
        </FormSection>
        <FormSection title="Consent">
          <ConsentFields control={form.control} dataProcessing="dataProcessing" identityVerification="identityVerification" />
        </FormSection>
        <FormActions
          submitLabel="Register customer"
          loading={mutation.isPending}
          extra={
              <Button
              type="button"
              variant="text"
              onClick={() => {
                try {
                  sessionStorage.setItem(DRAFT_KEY, JSON.stringify(form.getValues()))
                  setDraftSaved(true)
                } catch {
                  setFormError('The draft could not be saved in this browser.')
                }
              }}
            >
              Save draft
            </Button>
          }
        />
      </Stack>
    </>
  )
}
