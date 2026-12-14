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
import { yesNo } from '../display'
import { applyCollateralFieldErrors, collateralErrorText } from '../formErrors'
import { useGuarantorWorkspace } from '../hooks/guarantor-context'
import { GUARANTEE_DECISIONS, GUARANTOR_DECISIONS, labelOf } from '../labels'
import { toGuaranteeDecision, toGuarantorDecision } from '../payload'
import { guaranteeDecisionSchema, guarantorDecisionSchema, type GuaranteeDecisionValues, type GuarantorDecisionValues } from '../schemas'
import { acceptGuarantee, verifyGuarantor } from '../services/collateralApi'

export function GuarantorVerificationPage() {
  useDocumentTitle('Guarantor verification')
  const workspace = useGuarantorWorkspace()
  const guarantor = workspace.guarantor
  const [verifyError, setVerifyError] = useState<string | null>(null)
  const [acceptError, setAcceptError] = useState<string | null>(null)
  const verifyForm = useForm<GuarantorDecisionValues>({
    resolver: zodResolver(guarantorDecisionSchema),
    defaultValues: { decision: 'VERIFY', notes: '' },
  })
  const acceptForm = useForm<GuaranteeDecisionValues>({
    resolver: zodResolver(guaranteeDecisionSchema),
    defaultValues: { decision: 'ACCEPT', notes: '' },
  })

  return (
    <Stack spacing={2}>
      <Typography color="text.secondary">
        Verification records the identity check. It does not make the guarantor approved security. Acceptance requires a different officer, recorded consent, and a guarantee agreement.
      </Typography>
      <FactList
        group="guarantor-verification"
        figures={[
          { label: 'Verification status', value: labelOf(guarantor.verificationStatus) },
          { label: 'Acceptance status', value: labelOf(guarantor.acceptanceStatus) },
          { label: 'Consent recorded', value: yesNo(guarantor.consentRecorded) },
          { label: 'Approved security', value: yesNo(guarantor.approvedSecurity) },
        ]}
      />
      {!workspace.canVerify ? (
        <ErrorState title="You do not have access" message="Verifying a guarantor requires guarantor verification permission." />
      ) : (
        <>
          <Stack
            component="form"
            spacing={2}
            onSubmit={verifyForm.handleSubmit(async (values) => {
              setVerifyError(null)
              try {
                await verifyGuarantor(workspace.guarantorId, toGuarantorDecision(values))
                workspace.refresh()
              } catch (error) {
                if (!applyCollateralFieldErrors(error, verifyForm.setError)) {
                  setVerifyError(collateralErrorText(error, 'The verification could not be recorded.'))
                }
              }
            })}
          >
            <FormSection title="Identity verification">
              <RhfSelect name="decision" control={verifyForm.control} label="Decision" options={GUARANTOR_DECISIONS} />
              <RhfTextField name="notes" control={verifyForm.control} label="Notes" />
            </FormSection>
            {verifyError ? (
              <Alert severity="error" role="alert">
                {verifyError}
              </Alert>
            ) : null}
            <FormActions submitLabel="Record verification" loading={verifyForm.formState.isSubmitting} />
          </Stack>
          <Stack
            component="form"
            spacing={2}
            onSubmit={acceptForm.handleSubmit(async (values) => {
              setAcceptError(null)
              try {
                await acceptGuarantee(workspace.guarantorId, toGuaranteeDecision(values))
                workspace.refresh()
              } catch (error) {
                if (!applyCollateralFieldErrors(error, acceptForm.setError)) {
                  setAcceptError(collateralErrorText(error, 'The guarantee decision could not be recorded.'))
                }
              }
            })}
          >
            <FormSection title="Guarantee acceptance" description="The officer who verified this guarantor cannot accept the guarantee.">
              <RhfSelect name="decision" control={acceptForm.control} label="Acceptance" options={GUARANTEE_DECISIONS} />
              <RhfTextField name="notes" control={acceptForm.control} label="Notes" />
            </FormSection>
            {acceptError ? (
              <Alert severity="error" role="alert">
                {acceptError}
              </Alert>
            ) : null}
            <FormActions submitLabel="Record acceptance" loading={acceptForm.formState.isSubmitting} />
          </Stack>
        </>
      )}
    </Stack>
  )
}
