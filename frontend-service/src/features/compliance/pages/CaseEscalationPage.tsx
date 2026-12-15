import { Alert, Stack, Typography } from '@mui/material'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { FormActions } from '../../../components/forms/FormActions'
import { applyApiFieldErrors, formErrorMessage } from '../../../utils/forms'
import { CaseSection } from '../components/CaseSection'
import { ComplianceTextField } from '../components/Fields'
import { formatWhen, safeText, textOr } from '../display'
import { useComplianceCase } from '../hooks/case-context'
import { manageBlock } from '../rules'
import { reasonSchema, type ReasonValues } from '../schemas'
import { escalateCase } from '../services/complianceApi'

export function CaseEscalationPage() {
  const workspace = useComplianceCase()
  const escalations = workspace.detail.activities.filter((item) => item.activityType === 'ESCALATION')
  const blocked = manageBlock(workspace.open, workspace.canManage)
  const sending = useRef(false)
  const [error, setError] = useState<string | null>(null)
  const form = useForm<ReasonValues>({ resolver: zodResolver(reasonSchema), defaultValues: { reason: '' } })
  const mutation = useMutation({
    mutationFn: (values: ReasonValues) => escalateCase(workspace.caseId, { reason: values.reason.trim() }),
  })

  return (
    <CaseSection
      title="Case escalation"
      description="Escalation is stored on the case and kept in the activity history. The compliance service records the audit event."
    >
      {escalations.length === 0 ? <Typography>This case has not been escalated.</Typography> : null}
      {escalations.map((item) => (
        <Stack key={item.id} spacing={0.5}>
          <Typography sx={{ fontWeight: 600 }}>{safeText(item.note)}</Typography>
          <Typography color="text.secondary">
            {textOr(item.actorName, 'Officer')} · {formatWhen(item.createdAt)}
          </Typography>
        </Stack>
      ))}
      {blocked ? <Alert severity="info">{blocked}</Alert> : null}
      {blocked ? null : (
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
                  setError(formErrorMessage(submitError, 'The case could not be escalated.'))
                }
              } finally {
                sending.current = false
              }
            })(event)
          }}
        >
          {error ? <Alert severity="error">{error}</Alert> : null}
          <ComplianceTextField name="reason" control={form.control} label="Escalation reason" multiline />
          <FormActions submitLabel="Escalate case" loading={mutation.isPending} />
        </Stack>
      )}
    </CaseSection>
  )
}
