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
import { textOr } from '../display'
import { applyCollateralFieldErrors, collateralErrorText } from '../formErrors'
import { useCollateralWorkspace } from '../hooks/collateral-context'
import { labelOf } from '../labels'
import { toRelease } from '../payload'
import { releaseSchema, type ReleaseValues } from '../schemas'
import { releaseCollateral } from '../services/collateralApi'

export function CollateralReleasePage() {
  useDocumentTitle('Collateral release')
  const workspace = useCollateralWorkspace()
  const collateral = workspace.detail.collateral
  const releases = workspace.detail.releases ?? []
  const approved = collateral.verificationStatus === 'APPROVED'
  const [formError, setFormError] = useState<string | null>(null)
  const form = useForm<ReleaseValues>({
    resolver: zodResolver(releaseSchema),
    defaultValues: { settlementReference: '', dischargeReference: '', reason: '' },
  })

  return (
    <Stack spacing={2}>
      <Typography color="text.secondary">
        Release needs a settlement reference, a discharge reference, and an officer other than the one who approved the collateral. Active pledges must already be settled. The collateral service authorises the release.
      </Typography>
      <FactList
        group="release-status"
        figures={[
          { label: 'Verification status', value: labelOf(collateral.verificationStatus) },
          { label: 'Approved by', value: textOr(collateral.approvedBy) },
        ]}
      />
      {releases.length === 0 ? <Typography>This collateral has not been released.</Typography> : null}
      {releases.map((release) => (
        <FactList
          key={release.id}
          group={`release-${release.id}`}
          figures={[
            { label: 'Settlement reference', value: textOr(release.settlementReference) },
            { label: 'Discharge reference', value: textOr(release.dischargeReference) },
            { label: 'Reason', value: textOr(release.reason) },
            { label: 'Released by', value: textOr(release.releasedBy) },
            { label: 'Released at', value: textOr(release.releasedAt) },
          ]}
        />
      ))}
      {!workspace.canRelease ? (
        <ErrorState
          title="You do not have access"
          message="Collateral cannot be released without permission to authorise a release."
        />
      ) : null}
      {workspace.canRelease && !approved ? (
        <Alert severity="warning">Only approved collateral can be released. This record is {labelOf(collateral.verificationStatus).toLowerCase()}.</Alert>
      ) : null}
      {workspace.canRelease && approved ? (
        <Stack
          component="form"
          spacing={2}
          onSubmit={form.handleSubmit(async (values) => {
            setFormError(null)
            try {
              await releaseCollateral(workspace.collateralId, toRelease(values))
              workspace.refresh()
              form.reset()
            } catch (error) {
              if (!applyCollateralFieldErrors(error, form.setError)) {
                setFormError(collateralErrorText(error, 'Collateral could not be released.'))
              }
            }
          })}
        >
          <FormSection title="Request release">
            <RhfTextField name="settlementReference" control={form.control} label="Settlement reference" />
            <RhfTextField name="dischargeReference" control={form.control} label="Discharge reference" />
            <RhfTextField name="reason" control={form.control} label="Reason" />
          </FormSection>
          {formError ? (
            <Alert severity="error" role="alert">
              {formError}
            </Alert>
          ) : null}
          <FormActions submitLabel="Release collateral" loading={form.formState.isSubmitting} />
        </Stack>
      ) : null}
    </Stack>
  )
}
