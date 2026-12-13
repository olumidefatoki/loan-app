import { Alert, Stack } from '@mui/material'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { FormActions } from '../../../components/forms/FormActions'
import { FormSection } from '../../../components/forms/FormSection'
import { RhfTextField } from '../../../components/forms/RhfTextField'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { applyApiFieldErrors, formErrorMessage } from '../../../utils/forms'
import { RhfSelect } from '../components/RhfSelect'
import { useCustomerBundle, useInvalidateCustomer } from '../hooks/useCustomerBundle'
import { updatePayload } from '../payload'
import { updateCustomerSchema, type UpdateCustomerFormValues } from '../schemas'
import { updateCustomer } from '../services/customerApi'
import type { Customer } from '../types'

function editValues(customer: Customer): UpdateCustomerFormValues {
  return {
    displayName: customer.displayName,
    email: customer.email,
    phoneNumber: customer.phoneNumber,
    category: customer.category,
    branchId: customer.branchId ?? '',
    status: customer.status,
    blacklistReason: customer.blacklistReason ?? '',
    riskClassification: customer.riskClassification ?? '',
    kycVerified: customer.kycStatus === 'VERIFIED',
  }
}

function CustomerEditForm({ customer }: { customer: Customer }) {
  const invalidate = useInvalidateCustomer()
  const [formError, setFormError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)
  const form = useForm<UpdateCustomerFormValues>({
    resolver: zodResolver(updateCustomerSchema),
    defaultValues: editValues(customer),
  })
  const status = form.watch('status')
  const mutation = useMutation({
    mutationFn: (values: UpdateCustomerFormValues) => updateCustomer(customer.id, updatePayload(values)),
  })

  return (
    <Stack
      component="form"
      spacing={2}
      noValidate
      sx={{ maxWidth: 720 }}
      onSubmit={form.handleSubmit(async (values) => {
        setFormError(null)
        setSaved(false)
        try {
          await mutation.mutateAsync(values)
          setSaved(true)
          invalidate(customer.id)
        } catch (error) {
          applyApiFieldErrors(error, form.setError)
          setFormError(formErrorMessage(error, 'The customer could not be updated'))
        }
      })}
    >
      {formError ? <Alert severity="error">{formError}</Alert> : null}
      {saved ? <Alert severity="success">Customer updated.</Alert> : null}
      <FormSection title="Profile" description="Activation is rejected by the bank until KYC is verified.">
        <RhfTextField name="displayName" control={form.control} label="Display name" />
        <RhfTextField name="email" control={form.control} label="Email" autoComplete="email" />
        <RhfTextField name="phoneNumber" control={form.control} label="Phone number" autoComplete="tel" />
        <RhfSelect
          name="category"
          control={form.control}
          label="Category"
          options={[
            { value: 'RETAIL', label: 'Retail' },
            { value: 'MICRO', label: 'Micro' },
            { value: 'SMALL', label: 'Small' },
            { value: 'MEDIUM', label: 'Medium' },
            { value: 'CORPORATE', label: 'Corporate' },
          ]}
        />
        <RhfTextField name="branchId" control={form.control} label="Branch id" />
        <RhfSelect
          name="status"
          control={form.control}
          label="Status"
          options={[
            { value: 'PENDING', label: 'Pending' },
            { value: 'ACTIVE', label: 'Active' },
            { value: 'INACTIVE', label: 'Inactive' },
            { value: 'BLACKLISTED', label: 'Blacklisted' },
          ]}
        />
        {status === 'BLACKLISTED' ? <RhfTextField name="blacklistReason" control={form.control} label="Blacklist reason" /> : null}
        <RhfSelect
          name="riskClassification"
          control={form.control}
          label="Risk classification"
          options={[
            { value: '', label: 'Leave unchanged' },
            { value: 'LOW', label: 'Low' },
            { value: 'MEDIUM', label: 'Medium' },
            { value: 'HIGH', label: 'High' },
            { value: 'UNACCEPTABLE', label: 'Unacceptable' },
          ]}
        />
      </FormSection>
      <FormActions submitLabel="Save customer" loading={mutation.isPending} />
    </Stack>
  )
}

export function CustomerEditPage() {
  useDocumentTitle('Edit customer')
  const bundle = useCustomerBundle()
  if (!bundle.customer) {
    return null
  }
  if (!bundle.canWrite) {
    return <Alert severity="info">Editing a customer requires permission to create customers.</Alert>
  }
  return <CustomerEditForm key={`${bundle.customer.id}:${bundle.customer.updatedAt}`} customer={bundle.customer} />
}
