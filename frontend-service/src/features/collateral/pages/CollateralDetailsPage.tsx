import { Alert, Card, CardContent, Stack, Typography } from '@mui/material'
import { zodResolver } from '@hookform/resolvers/zod'
import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { FormActions } from '../../../components/forms/FormActions'
import { FormSection } from '../../../components/forms/FormSection'
import { RhfTextField } from '../../../components/forms/RhfTextField'
import { StatusChip } from '../../../components/feedback/StatusChip'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { FactList } from '../components/FactList'
import { RhfDateField } from '../components/RhfDateField'
import { applyCollateralFieldErrors, collateralErrorText } from '../formErrors'
import { moneyText, textOr, yesNo } from '../display'
import { COLLATERAL_TYPES, labelOf, optionLabel } from '../labels'
import { useCollateralWorkspace } from '../hooks/collateral-context'
import { toUpdateCollateral } from '../payload'
import { updateCollateralSchema, type UpdateCollateralValues } from '../schemas'
import { getCustomer } from '../../customers/services/customerApi'
import { updateCollateral } from '../services/collateralApi'

export function CollateralDetailsPage() {
  useDocumentTitle('Collateral details')
  const workspace = useCollateralWorkspace()
  const collateral = workspace.detail.collateral
  const currency = collateral.currencyCode ?? undefined
  const customerQuery = useQuery({
    queryKey: ['collateral-customer', collateral.customerId],
    queryFn: () => getCustomer(collateral.customerId ?? ''),
    enabled: workspace.canViewCustomers && Boolean(collateral.customerId),
  })
  const [formError, setFormError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)
  const form = useForm<UpdateCollateralValues>({
    resolver: zodResolver(updateCollateralSchema),
    defaultValues: {
      description: collateral.description ?? '',
      ownerName: collateral.ownerName ?? '',
      ownerIdentifier: collateral.ownerIdentifier ?? '',
      identificationNumber: collateral.identificationNumber ?? '',
      location: collateral.location ?? '',
      insurerName: '',
      policyNumber: '',
      coverAmount: '',
      insuranceStartDate: '',
      insuranceExpiryDate: '',
    },
  })
  const insurance = workspace.detail.insurance
  const encumbrances = workspace.detail.encumbrances ?? []

  return (
    <Stack spacing={2}>
      <Card>
        <CardContent>
          <Stack spacing={2}>
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
              <Typography variant="h3" component="h2">
                Security
              </Typography>
              {collateral.verificationStatus ? <StatusChip status={collateral.verificationStatus} /> : null}
            </Stack>
            <FactList
              group="collateral-details"
              figures={[
                { label: 'Collateral reference', value: textOr(collateral.reference) },
                { label: 'Customer', value: customerQuery.data?.displayName ?? textOr(collateral.customerId) },
                { label: 'Asset description', value: textOr(collateral.description) },
                { label: 'Asset category', value: optionLabel(COLLATERAL_TYPES, collateral.collateralType) },
                { label: 'Owner', value: textOr(collateral.ownerName) },
                { label: 'Owner identifier', value: textOr(collateral.ownerIdentifier) },
                { label: 'Identification number', value: textOr(collateral.identificationNumber) },
                { label: 'Location', value: textOr(collateral.location) },
                { label: 'Estimated market value', value: moneyText(collateral.marketValue, currency) },
                { label: 'Forced sale value', value: moneyText(collateral.forcedSaleValue, currency) },
                { label: 'Eligible lending value', value: moneyText(collateral.eligibleLendingValue, currency) },
                { label: 'Lending ratio', value: textOr(collateral.lendingRatio == null ? null : String(collateral.lendingRatio)) },
                { label: 'Valuation date', value: textOr(collateral.valuationDate) },
                { label: 'Valuation expiry', value: textOr(collateral.valuationExpiresOn) },
                { label: 'Valuation expired', value: yesNo(collateral.valuationExpired) },
                { label: 'Valuation officer', value: textOr(collateral.valuerName) },
                { label: 'Valuer reference', value: textOr(collateral.valuerReference) },
                { label: 'Verification status', value: labelOf(collateral.verificationStatus) },
                { label: 'Ownership', value: labelOf(collateral.ownershipStatus) },
                { label: 'Documents', value: labelOf(collateral.documentStatus) },
                { label: 'Legal', value: labelOf(collateral.legalStatus) },
                { label: 'Insurance status', value: labelOf(collateral.insuranceStatus) },
                { label: 'Encumbrance status', value: labelOf(collateral.encumbranceStatus) },
                { label: 'Allocated amount', value: moneyText(collateral.allocatedAmount, currency) },
                { label: 'Available amount', value: moneyText(collateral.availableAmount, currency) },
              ]}
            />
          </Stack>
        </CardContent>
      </Card>
      <Card>
        <CardContent>
          <Stack spacing={2}>
            <Typography variant="h3" component="h2">
              Insurance
            </Typography>
            {insurance ? (
              <FactList
                group="collateral-insurance"
                figures={[
                  { label: 'Insurer', value: textOr(insurance.insurerName) },
                  { label: 'Policy number', value: textOr(insurance.policyNumber) },
                  { label: 'Cover amount', value: moneyText(insurance.coverAmount, insurance.currencyCode ?? currency) },
                  { label: 'Cover start', value: textOr(insurance.startDate) },
                  { label: 'Cover expiry', value: textOr(insurance.expiryDate) },
                ]}
              />
            ) : (
              <Typography>No insurance policy is on record.</Typography>
            )}
          </Stack>
        </CardContent>
      </Card>
      <Card>
        <CardContent>
          <Stack spacing={1.5}>
            <Typography variant="h3" component="h2">
              Existing encumbrances
            </Typography>
            {encumbrances.length === 0 ? <Typography>No encumbrances are on record.</Typography> : null}
            {encumbrances.map((item) => (
              <FactList
                key={item.id}
                group={`encumbrance-${item.id}`}
                figures={[
                  { label: 'Holder', value: textOr(item.holderName) },
                  { label: 'Reference', value: textOr(item.referenceNumber) },
                  { label: 'Amount', value: moneyText(item.amount, currency) },
                  { label: 'Source', value: labelOf(item.source) },
                  { label: 'Status', value: labelOf(item.status) },
                ]}
              />
            ))}
          </Stack>
        </CardContent>
      </Card>
      {workspace.canManage ? (
        <Stack
          component="form"
          spacing={2}
          onSubmit={form.handleSubmit(async (values) => {
            setFormError(null)
            setSaved(false)
            try {
              await updateCollateral(workspace.collateralId, toUpdateCollateral(values))
              workspace.refresh()
              setSaved(true)
              form.reset({ ...values, insurerName: '', policyNumber: '', coverAmount: '', insuranceStartDate: '', insuranceExpiryDate: '' })
            } catch (error) {
              if (!applyCollateralFieldErrors(error, form.setError)) {
                setFormError(collateralErrorText(error, 'Collateral could not be updated.'))
              }
            }
          })}
        >
          <FormSection title="Update details" description="Value changes go through a valuation. Replacing insurance or a verified identity returns the collateral for review.">
            <RhfTextField name="description" control={form.control} label="Asset description" />
            <RhfTextField name="ownerName" control={form.control} label="Owner" />
            <RhfTextField name="ownerIdentifier" control={form.control} label="Owner identifier" />
            <RhfTextField name="identificationNumber" control={form.control} label="Identification or registration number" />
            <RhfTextField name="location" control={form.control} label="Location" />
            <RhfTextField name="insurerName" control={form.control} label="Replacement insurer" />
            <RhfTextField name="policyNumber" control={form.control} label="Replacement policy number" />
            <RhfTextField name="coverAmount" control={form.control} label="Replacement cover amount" inputMode="numeric" />
            <RhfDateField name="insuranceStartDate" control={form.control} label="Replacement cover start" />
            <RhfDateField name="insuranceExpiryDate" control={form.control} label="Replacement cover expiry" />
          </FormSection>
          {formError ? (
            <Alert severity="error" role="alert">
              {formError}
            </Alert>
          ) : null}
          {saved ? <Alert severity="success">The collateral service saved this update.</Alert> : null}
          <FormActions submitLabel="Save details" loading={form.formState.isSubmitting} />
        </Stack>
      ) : (
        <Typography color="text.secondary">Updating collateral requires permission to manage collateral.</Typography>
      )}
    </Stack>
  )
}
