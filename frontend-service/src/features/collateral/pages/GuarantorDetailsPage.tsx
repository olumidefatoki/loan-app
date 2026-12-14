import { Alert, Card, CardContent, Stack, Typography } from '@mui/material'
import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { StatusChip } from '../../../components/feedback/StatusChip'
import { FormActions } from '../../../components/forms/FormActions'
import { FormSection } from '../../../components/forms/FormSection'
import { RhfTextField } from '../../../components/forms/RhfTextField'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { FactList } from '../components/FactList'
import { moneyText, textOr, yesNo } from '../display'
import { applyCollateralFieldErrors, collateralErrorText } from '../formErrors'
import { useGuarantorWorkspace } from '../hooks/guarantor-context'
import { labelOf } from '../labels'
import { toLinkGuarantor } from '../payload'
import { linkGuarantorSchema, type LinkGuarantorValues } from '../schemas'
import { linkGuarantor } from '../services/collateralApi'
import type { LoanGuarantor } from '../types'

export function GuarantorDetailsPage() {
  useDocumentTitle('Guarantor details')
  const workspace = useGuarantorWorkspace()
  const guarantor = workspace.guarantor
  const [formError, setFormError] = useState<string | null>(null)
  const [linked, setLinked] = useState<LoanGuarantor | null>(null)
  const form = useForm<LinkGuarantorValues>({
    resolver: zodResolver(linkGuarantorSchema),
    defaultValues: { applicationId: '', relationship: '' },
  })

  return (
    <Stack spacing={2}>
      <Card>
        <CardContent>
          <Stack spacing={2}>
            <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap', alignItems: 'center' }}>
              {guarantor.verificationStatus ? <StatusChip status={guarantor.verificationStatus} /> : null}
              {guarantor.acceptanceStatus ? <StatusChip status={guarantor.acceptanceStatus} /> : null}
            </Stack>
            <FactList
              group="guarantor-details"
              figures={[
                { label: 'Reference', value: textOr(guarantor.reference) },
                { label: 'Full name', value: textOr(guarantor.fullName) },
                { label: 'Phone', value: textOr(guarantor.phoneNumber) },
                { label: 'Email', value: textOr(guarantor.email) },
                { label: 'Address', value: textOr(guarantor.addressLine) },
                { label: 'BVN', value: textOr(guarantor.bvnMasked) },
                { label: 'NIN', value: textOr(guarantor.ninMasked) },
                { label: 'BVN verification reference', value: textOr(guarantor.bvnVerificationReference) },
                { label: 'NIN verification reference', value: textOr(guarantor.ninVerificationReference) },
                { label: 'Employment', value: labelOf(guarantor.employmentStatus) },
                { label: 'Employer', value: textOr(guarantor.employerName) },
                { label: 'Job title', value: textOr(guarantor.jobTitle) },
                { label: 'Monthly income', value: moneyText(guarantor.monthlyIncome) },
                { label: 'Monthly obligations', value: moneyText(guarantor.monthlyObligations) },
                { label: 'Verification status', value: labelOf(guarantor.verificationStatus) },
                { label: 'Acceptance status', value: labelOf(guarantor.acceptanceStatus) },
                { label: 'Consent recorded', value: yesNo(guarantor.consentRecorded) },
                { label: 'Approved security', value: yesNo(guarantor.approvedSecurity) },
                { label: 'Rejection reason', value: textOr(guarantor.rejectionReason) },
              ]}
            />
          </Stack>
        </CardContent>
      </Card>
      {workspace.canManage ? (
        <Stack
          component="form"
          spacing={2}
          onSubmit={form.handleSubmit(async (values) => {
            setFormError(null)
            try {
              const result = await linkGuarantor(values.applicationId.trim(), toLinkGuarantor(workspace.guarantorId, values))
              setLinked(result)
              form.reset({ applicationId: '', relationship: '' })
            } catch (error) {
              if (!applyCollateralFieldErrors(error, form.setError)) {
                setFormError(collateralErrorText(error, 'The guarantor could not be linked.'))
              }
            }
          })}
        >
          <FormSection title="Link to a loan application" description="A linked guarantor stays unapproved security until verification and guarantee acceptance are complete.">
            <RhfTextField name="applicationId" control={form.control} label="Loan application id" />
            <RhfTextField name="relationship" control={form.control} label="Relationship to the applicant" />
          </FormSection>
          {formError ? (
            <Alert severity="error" role="alert">
              {formError}
            </Alert>
          ) : null}
          <FormActions submitLabel="Link guarantor" loading={form.formState.isSubmitting} />
        </Stack>
      ) : (
        <Typography color="text.secondary">Linking a guarantor requires permission to manage guarantors.</Typography>
      )}
      {linked ? (
        <Alert severity="success">
          {textOr(linked.fullName, 'Guarantor')} is linked. Consent recorded: {yesNo(linked.consentRecorded)}. Approved security: {yesNo(linked.approvedSecurity)}.
        </Alert>
      ) : null}
    </Stack>
  )
}
