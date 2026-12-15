import { Alert, Stack } from '@mui/material'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { FormActions } from '../../../components/forms/FormActions'
import { applyApiFieldErrors, formErrorMessage } from '../../../utils/forms'
import { CaseSection } from '../components/CaseSection'
import { ComplianceTextField } from '../components/Fields'
import { FactList } from '../components/FactList'
import { caseFigures } from '../display'
import { useComplianceCase } from '../hooks/case-context'
import { manageBlock } from '../rules'
import { assignSchema, type AssignValues } from '../schemas'
import { assignCase } from '../services/complianceApi'

export function CaseDetailsPage() {
  const workspace = useComplianceCase()
  const blocked = manageBlock(workspace.open, workspace.canManage)
  const sending = useRef(false)
  const [error, setError] = useState<string | null>(null)
  const form = useForm<AssignValues>({ resolver: zodResolver(assignSchema), defaultValues: { assigneeId: '' } })
  const mutation = useMutation({
    mutationFn: (values: AssignValues) => assignCase(workspace.caseId, { assigneeId: values.assigneeId.trim() }),
  })

  return (
    <CaseSection
      title="Compliance case"
      description="The case, customer, and alert identifiers are the values returned for this case. Assignment is sent to the compliance service, which accepts an active compliance officer."
    >
      <FactList group="compliance-case" figures={caseFigures(workspace.detail.complianceCase)} />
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
                  setError(formErrorMessage(submitError, 'The case could not be assigned.'))
                }
              } finally {
                sending.current = false
              }
            })(event)
          }}
        >
          {error ? <Alert severity="error">{error}</Alert> : null}
          <ComplianceTextField
            name="assigneeId"
            control={form.control}
            label="Officer id"
            helperText="The bank checks that this officer can work compliance cases."
          />
          <FormActions submitLabel="Assign officer" loading={mutation.isPending} />
        </Stack>
      )}
    </CaseSection>
  )
}
