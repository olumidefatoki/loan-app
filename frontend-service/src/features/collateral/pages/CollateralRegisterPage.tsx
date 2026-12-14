import { Alert, Stack } from '@mui/material'
import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useNavigate } from 'react-router'
import { ErrorState } from '../../../components/feedback/ErrorState'
import { FormActions } from '../../../components/forms/FormActions'
import { FormSection } from '../../../components/forms/FormSection'
import { RhfTextField } from '../../../components/forms/RhfTextField'
import { PageHeader } from '../../../components/navigation/PageHeader'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { hasPermission } from '../../../utils/permissions'
import { useAuth } from '../../authentication/hooks/useAuth'
import { CustomerField } from '../components/CustomerField'
import { RhfDateField } from '../components/RhfDateField'
import { RhfSelect } from '../components/RhfSelect'
import { applyCollateralFieldErrors, collateralErrorText } from '../formErrors'
import { COLLATERAL_TYPES, insuranceOptional, POLICY_LENDING_RATIO } from '../labels'
import { toCreateCollateral } from '../payload'
import { emptyRegisterCollateral, registerCollateralSchema, type RegisterCollateralValues } from '../schemas'
import { createCollateral } from '../services/collateralApi'

export function CollateralRegisterPage() {
  useDocumentTitle('Register collateral')
  const { user } = useAuth()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const canManage = hasPermission(user?.permissions, 'COLLATERAL_MANAGE')
  const [formError, setFormError] = useState<string | null>(null)
  const form = useForm<RegisterCollateralValues>({
    resolver: zodResolver(registerCollateralSchema),
    defaultValues: emptyRegisterCollateral(),
  })
  const collateralType = form.watch('collateralType')

  if (!canManage) {
    return (
      <ErrorState
        title="You do not have access"
        message="Registering collateral requires permission to manage collateral."
      />
    )
  }

  return (
    <>
      <PageHeader
        title="Register collateral"
        description="The initial valuation stays pending until a different collateral officer approves it. Eligible value cannot be pledged until the collateral itself is approved."
        breadcrumbs={[{ label: 'Collateral', to: '/staff/collateral' }, { label: 'Register' }]}
      />
      <Stack
        component="form"
        spacing={2}
        onSubmit={form.handleSubmit(async (values) => {
          setFormError(null)
          try {
            const created = await createCollateral(toCreateCollateral(values))
            void queryClient.invalidateQueries({ queryKey: ['collaterals'] })
            void queryClient.invalidateQueries({ queryKey: ['collateral-dashboard-counts'] })
            const id = created.collateral?.id
            if (!id) {
              throw new Error('The collateral service did not return a collateral id')
            }
            await navigate(`/staff/collateral/${id}`)
          } catch (error) {
            if (!applyCollateralFieldErrors(error, form.setError)) {
              setFormError(collateralErrorText(error, 'Collateral could not be registered.'))
            }
          }
        })}
      >
        {formError ? (
          <Alert severity="error" role="alert">
            {formError}
          </Alert>
        ) : null}
        <FormSection title="Customer" description="The security is registered to this customer.">
          <CustomerField
            customerId={form.watch('customerId')}
            onChange={(customerId) => form.setValue('customerId', customerId, { shouldValidate: true })}
            error={form.formState.errors.customerId?.message}
          />
        </FormSection>
        <FormSection title="Asset" description="Category, description, and where the asset is held.">
          <RhfSelect name="collateralType" control={form.control} label="Asset category" options={COLLATERAL_TYPES} />
          <RhfTextField name="description" control={form.control} label="Asset description" />
          <RhfTextField name="location" control={form.control} label="Location" />
          <Alert severity="info">
            Policy lending ratio for this category is {POLICY_LENDING_RATIO[collateralType]}. Leave the ratio blank to use that policy value. The collateral service calculates eligible lending value.
            {insuranceOptional(collateralType) ? ' Insurance is optional for this category.' : ' Insurance is required for this category.'}
          </Alert>
        </FormSection>
        <FormSection title="Ownership">
          <RhfTextField name="ownerName" control={form.control} label="Owner" />
          <RhfTextField name="ownerIdentifier" control={form.control} label="Owner identifier" />
          <RhfTextField name="identificationNumber" control={form.control} label="Identification or registration number" />
        </FormSection>
        <FormSection title="Initial valuation" description="Estimated value is recorded here. A second officer approves the valuation.">
          <RhfTextField name="marketValue" control={form.control} label="Market value" inputMode="numeric" />
          <RhfTextField name="forcedSaleValue" control={form.control} label="Forced sale value" inputMode="numeric" />
          <RhfTextField name="eligibleLendingValue" control={form.control} label="Stated eligible value (optional)" inputMode="numeric" />
          <RhfTextField name="lendingRatio" control={form.control} label="Lending ratio (optional)" inputMode="numeric" />
          <RhfDateField name="valuationDate" control={form.control} label="Valuation date" />
          <RhfDateField name="expiryDate" control={form.control} label="Valuation expiry" />
          <RhfTextField name="valuerName" control={form.control} label="Valuation officer" />
          <RhfTextField name="valuerReference" control={form.control} label="Valuer reference" />
        </FormSection>
        <FormSection title="Insurance">
          <RhfTextField name="insurerName" control={form.control} label="Insurer" />
          <RhfTextField name="policyNumber" control={form.control} label="Policy number" />
          <RhfTextField name="coverAmount" control={form.control} label="Cover amount" inputMode="numeric" />
          <RhfDateField name="insuranceStartDate" control={form.control} label="Cover start" />
          <RhfDateField name="insuranceExpiryDate" control={form.control} label="Cover expiry" />
        </FormSection>
        <FormActions submitLabel="Register collateral" loading={form.formState.isSubmitting} onCancel={() => void navigate('/staff/collateral')} />
      </Stack>
    </>
  )
}
