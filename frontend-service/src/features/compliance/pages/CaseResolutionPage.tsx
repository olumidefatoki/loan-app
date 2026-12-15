import { Alert, Stack } from '@mui/material'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { FormActions } from '../../../components/forms/FormActions'
import { applyApiFieldErrors, formErrorMessage } from '../../../utils/forms'
import { CaseSection } from '../components/CaseSection'
import { ComplianceSelect, ComplianceTextField } from '../components/Fields'
import { useComplianceCase } from '../hooks/case-context'
import { labelOf } from '../labels'
import { resolutionBlock } from '../rules'
import { resolveSchema, type ResolveValues } from '../schemas'
import { resolveCase } from '../services/complianceApi'
import { DECISIONS, RISK_CLASSIFICATIONS, type RiskClassification } from '../types'

export function CaseResolutionPage() {
  const workspace = useComplianceCase()
  const block = resolutionBlock({
    status: workspace.detail.complianceCase.status,
    caseType: workspace.detail.complianceCase.caseType,
    openedBy: workspace.detail.complianceCase.openedBy ?? null,
    actorId: workspace.actorId,
    activities: workspace.detail.activities,
    canDecide: workspace.canDecide,
  })
  const sending = useRef(false)
  const [error, setError] = useState<string | null>(null)
  const form = useForm<ResolveValues>({
    resolver: zodResolver(resolveSchema),
    defaultValues: { decision: 'CLEARED', reason: '', riskClassification: '' },
  })
  const mutation = useMutation({
    mutationFn: (values: ResolveValues) =>
      resolveCase(workspace.caseId, {
        decision: values.decision,
        reason: values.reason.trim(),
        riskClassification: values.riskClassification ? (values.riskClassification as RiskClassification) : undefined,
      }),
  })

  return (
    <CaseSection
      title="Case resolution"
      description="Clearing or rejecting a case is decided by the compliance service. Sanctions, PEP, and AML cases need an investigation note first, and the officer who opened the case cannot decide it. The note and the decision stay on the case."
    >
      {block ? <Alert severity="info">{block}</Alert> : null}
      {block ? null : (
        <Stack
          component="form"
          spacing={2}
          onSubmit={(event) => {
            void form.handleSubmit(async (values) => {
              if (sending.current) {
                return
              }
              sending.current = true
              setError(null)
              try {
                await mutation.mutateAsync(values)
                form.reset()
                workspace.refresh()
              } catch (submitError) {
                if (!applyApiFieldErrors(submitError, form.setError)) {
                  setError(formErrorMessage(submitError, 'The case could not be decided.'))
                }
              } finally {
                sending.current = false
              }
            })(event)
          }}
        >
          {error ? <Alert severity="error">{error}</Alert> : null}
          <ComplianceSelect
            name="decision"
            control={form.control}
            label="Decision"
            options={DECISIONS.map((item) => ({ value: item, label: labelOf(item) }))}
          />
          <ComplianceSelect
            name="riskClassification"
            control={form.control}
            label="Risk classification"
            allowEmpty
            emptyLabel="Leave unchanged"
            options={RISK_CLASSIFICATIONS.map((item) => ({ value: item, label: labelOf(item) }))}
          />
          <ComplianceTextField name="reason" control={form.control} label="Decision reason" multiline />
          <FormActions submitLabel="Record decision" loading={mutation.isPending} />
        </Stack>
      )}
    </CaseSection>
  )
}
