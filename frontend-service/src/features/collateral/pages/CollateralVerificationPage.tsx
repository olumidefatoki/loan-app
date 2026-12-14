import { Alert, Stack, Typography } from '@mui/material'
import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { ErrorState } from '../../../components/feedback/ErrorState'
import { FormActions } from '../../../components/forms/FormActions'
import { FormSection } from '../../../components/forms/FormSection'
import { RhfTextField } from '../../../components/forms/RhfTextField'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { FactList } from '../components/FactList'
import { RhfSelect } from '../components/RhfSelect'
import { applyCollateralFieldErrors, collateralErrorText } from '../formErrors'
import { useCollateralWorkspace } from '../hooks/collateral-context'
import { CHECK_OUTCOMES, COLLATERAL_CHECKS, labelOf } from '../labels'
import { toVerifyCollateral } from '../payload'
import { verifyCollateralSchema, type VerifyCollateralValues } from '../schemas'
import { verifyCollateral } from '../services/collateralApi'

export function CollateralVerificationPage() {
  useDocumentTitle('Collateral verification')
  const workspace = useCollateralWorkspace()
  const collateral = workspace.detail.collateral
  const [formError, setFormError] = useState<string | null>(null)
  const form = useForm<VerifyCollateralValues>({
    resolver: zodResolver(verifyCollateralSchema),
    defaultValues: {
      check: 'OWNERSHIP',
      outcome: '',
      notes: '',
      encumbranceHolder: '',
      encumbranceReference: '',
      encumbranceAmount: '',
    },
  })
  const check = form.watch('check')
  const outcome = form.watch('outcome')
  const outcomes = CHECK_OUTCOMES[check] ?? []

  if (!workspace.canVerify) {
    return (
      <Stack spacing={2}>
        <FactList
          group="verification-status"
          figures={[
            { label: 'Verification status', value: labelOf(collateral.verificationStatus) },
            { label: 'Ownership', value: labelOf(collateral.ownershipStatus) },
            { label: 'Documents', value: labelOf(collateral.documentStatus) },
            { label: 'Legal', value: labelOf(collateral.legalStatus) },
            { label: 'Insurance', value: labelOf(collateral.insuranceStatus) },
            { label: 'Encumbrance', value: labelOf(collateral.encumbranceStatus) },
          ]}
        />
        <ErrorState
          title="You do not have access"
          message="Approving or rejecting collateral requires a collateral officer with verification permission."
        />
      </Stack>
    )
  }

  return (
    <Stack spacing={2}>
      <Typography color="text.secondary">
        Approval is accepted only when ownership, documents, legal, insurance, and encumbrance checks are complete, a current approved valuation is on record, and the encumbrance position is clear. The collateral service enforces that.
      </Typography>
      <FactList
        group="verification-status"
        figures={[
          { label: 'Verification status', value: labelOf(collateral.verificationStatus) },
          { label: 'Ownership', value: labelOf(collateral.ownershipStatus) },
          { label: 'Documents', value: labelOf(collateral.documentStatus) },
          { label: 'Legal', value: labelOf(collateral.legalStatus) },
          { label: 'Insurance', value: labelOf(collateral.insuranceStatus) },
          { label: 'Encumbrance', value: labelOf(collateral.encumbranceStatus) },
        ]}
      />
      <Stack
        component="form"
        spacing={2}
        onSubmit={form.handleSubmit(async (values) => {
          setFormError(null)
          try {
            await verifyCollateral(workspace.collateralId, toVerifyCollateral(values))
            workspace.refresh()
          } catch (error) {
            if (!applyCollateralFieldErrors(error, form.setError)) {
              setFormError(collateralErrorText(error, 'The verification could not be recorded.'))
            }
          }
        })}
      >
        <FormSection title="Record a check">
          <RhfSelect name="check" control={form.control} label="Check" options={COLLATERAL_CHECKS} />
          {outcomes.length > 0 ? <RhfSelect name="outcome" control={form.control} label="Outcome" options={outcomes} /> : null}
          <RhfTextField name="notes" control={form.control} label="Notes" />
          {check === 'ENCUMBRANCE' && outcome === 'ENCUMBERED' ? (
            <>
              <RhfTextField name="encumbranceHolder" control={form.control} label="Encumbrance holder" />
              <RhfTextField name="encumbranceReference" control={form.control} label="Encumbrance reference" />
              <RhfTextField name="encumbranceAmount" control={form.control} label="Encumbrance amount" inputMode="numeric" />
            </>
          ) : null}
        </FormSection>
        {formError ? (
          <Alert severity="error" role="alert">
            {formError}
          </Alert>
        ) : null}
        <FormActions submitLabel={check === 'APPROVE' || check === 'REJECT' ? 'Submit decision' : 'Record check'} loading={form.formState.isSubmitting} />
      </Stack>
    </Stack>
  )
}
