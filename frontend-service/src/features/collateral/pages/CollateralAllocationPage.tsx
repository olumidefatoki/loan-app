import { Alert, Card, CardContent, FormControlLabel, Stack, Switch, Typography } from '@mui/material'
import { zodResolver } from '@hookform/resolvers/zod'
import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { FormActions } from '../../../components/forms/FormActions'
import { FormSection } from '../../../components/forms/FormSection'
import { RhfTextField } from '../../../components/forms/RhfTextField'
import { StatusChip } from '../../../components/feedback/StatusChip'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { FactList } from '../components/FactList'
import { moneyText, textOr, yesNo } from '../display'
import { applyCollateralFieldErrors, collateralErrorText } from '../formErrors'
import { useCollateralWorkspace } from '../hooks/collateral-context'
import { labelOf } from '../labels'
import { toAllocate } from '../payload'
import { allocateSchema, type AllocateValues } from '../schemas'
import { allocateCollateral, listApplicationCollaterals } from '../services/collateralApi'

export function CollateralAllocationPage() {
  useDocumentTitle('Collateral allocation')
  const workspace = useCollateralWorkspace()
  const collateral = workspace.detail.collateral
  const currency = collateral.currencyCode ?? undefined
  const allocations = workspace.detail.allocations ?? []
  const approved = collateral.verificationStatus === 'APPROVED'
  const [formError, setFormError] = useState<string | null>(null)
  const [applicationId, setApplicationId] = useState<string | null>(null)
  const form = useForm<AllocateValues>({
    resolver: zodResolver(allocateSchema),
    defaultValues: { applicationId: '', allocatedAmount: '', sharedSecurity: false },
  })
  const coverage = useQuery({
    queryKey: ['application-collaterals', applicationId],
    queryFn: () => listApplicationCollaterals(applicationId ?? ''),
    enabled: applicationId != null,
  })

  return (
    <Stack spacing={2}>
      <Typography color="text.secondary">
        Only approved collateral can be allocated. Shared security is allowed only when every active pledge is shared, and the pledged amount cannot exceed eligible value. The collateral service rejects over-allocation.
      </Typography>
      <FactList
        group="allocation-position"
        figures={[
          { label: 'Verification status', value: labelOf(collateral.verificationStatus) },
          { label: 'Eligible lending value', value: moneyText(collateral.eligibleLendingValue, currency) },
          { label: 'Allocated amount', value: moneyText(collateral.allocatedAmount, currency) },
          { label: 'Available amount', value: moneyText(collateral.availableAmount, currency) },
        ]}
      />
      {allocations.length === 0 ? <Typography>This collateral has no allocations.</Typography> : null}
      {allocations.map((allocation) => (
        <Card key={allocation.id}>
          <CardContent>
            <Stack spacing={1.5}>
              <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                <Typography sx={{ fontWeight: 600 }}>{textOr(allocation.applicationId, 'Application')}</Typography>
                {allocation.status ? <StatusChip status={allocation.status} /> : null}
              </Stack>
              <FactList
                group={`allocation-${allocation.id}`}
                figures={[
                  { label: 'Allocated amount', value: moneyText(allocation.allocatedAmount, currency) },
                  { label: 'Shared security', value: yesNo(allocation.sharedSecurity) },
                  { label: 'Allocated at', value: textOr(allocation.allocatedAt) },
                  { label: 'Released at', value: textOr(allocation.releasedAt) },
                ]}
              />
            </Stack>
          </CardContent>
        </Card>
      ))}
      {!approved ? (
        <Alert severity="warning">Only verified collateral can be allocated. This record is {labelOf(collateral.verificationStatus).toLowerCase()}.</Alert>
      ) : null}
      {approved && workspace.canManage ? (
        <Stack
          component="form"
          spacing={2}
          onSubmit={form.handleSubmit(async (values) => {
            setFormError(null)
            try {
              await allocateCollateral(values.applicationId.trim(), toAllocate(workspace.collateralId, values))
              setApplicationId(values.applicationId.trim())
              workspace.refresh()
              form.reset({ applicationId: values.applicationId, allocatedAmount: '', sharedSecurity: values.sharedSecurity })
            } catch (error) {
              if (!applyCollateralFieldErrors(error, form.setError)) {
                setFormError(collateralErrorText(error, 'Collateral could not be allocated.'))
              }
            }
          })}
        >
          <FormSection title="Allocate to a loan application">
            <RhfTextField name="applicationId" control={form.control} label="Loan application id" />
            <RhfTextField name="allocatedAmount" control={form.control} label="Amount to allocate" inputMode="numeric" />
            <Controller
              name="sharedSecurity"
              control={form.control}
              render={({ field }) => (
                <FormControlLabel
                  control={<Switch checked={field.value} onChange={(_event, checked) => field.onChange(checked)} />}
                  label="Shared security"
                />
              )}
            />
          </FormSection>
          {formError ? (
            <Alert severity="error" role="alert">
              {formError}
            </Alert>
          ) : null}
          <FormActions submitLabel="Allocate collateral" loading={form.formState.isSubmitting} />
        </Stack>
      ) : null}
      {approved && !workspace.canManage ? (
        <Typography color="text.secondary">Allocating collateral requires permission to manage collateral.</Typography>
      ) : null}
      {coverage.data ? (
        <Card>
          <CardContent>
            <Stack spacing={1.5}>
              <Typography variant="h3" component="h2">
                Application coverage
              </Typography>
              <FactList
                group="application-coverage"
                figures={[
                  { label: 'Facility amount', value: moneyText(coverage.data.facilityAmount, currency) },
                  { label: 'Total allocated', value: moneyText(coverage.data.totalAllocated, currency) },
                  { label: 'Coverage ratio', value: textOr(coverage.data.coverageRatio == null ? null : String(coverage.data.coverageRatio)) },
                ]}
              />
            </Stack>
          </CardContent>
        </Card>
      ) : null}
      {coverage.isError ? <Alert severity="error">{collateralErrorText(coverage.error, 'Application allocations could not be loaded.')}</Alert> : null}
    </Stack>
  )
}
