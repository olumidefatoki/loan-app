import { Alert, Stack, Typography } from '@mui/material'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { FormActions } from '../../../components/forms/FormActions'
import { applyApiFieldErrors, formErrorMessage } from '../../../utils/forms'
import { CaseSection } from '../components/CaseSection'
import { CollectionTextField } from '../components/Fields'
import { formatWhen, textOr } from '../display'
import { useCaseWorkspace } from '../hooks/case-context'
import { assignPayload } from '../payload'
import { assignSchema, type AssignValues } from '../schemas'
import { assignCase } from '../services/collectionsApi'

export function AssignmentPage() {
  const { detail, caseId, canManage, closed, refresh } = useCaseWorkspace()
  const sending = useRef(false)
  const [error, setError] = useState<string | null>(null)
  const form = useForm<AssignValues>({ resolver: zodResolver(assignSchema), defaultValues: { officerId: '', branchId: '' } })
  const mutation = useMutation({ mutationFn: (values: AssignValues) => assignCase(caseId, assignPayload(values)) })
  const blocked = !canManage
    ? 'Your role can see who is assigned. Changing the officer needs collection management, and the bank checks that the officer can collect.'
    : closed
      ? 'This case is closed. The bank rejects a new assignment.'
      : null

  return (
    <CaseSection
      title="Assignment"
      description="Assignments are the officer and branch records stored on this case. An officer outside your branches cannot be given the case from here."
    >
      {detail.assignments.length === 0 ? <Typography>No assignments were returned.</Typography> : null}
      {detail.assignments.map((assignment, index) => (
        <Stack key={assignment.id ?? `assignment-${index}`} spacing={0.5}>
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
            <Typography sx={{ fontWeight: 600 }}>Officer {textOr(assignment.officerId)}</Typography>
            <Typography color="text.secondary">{assignment.active ? 'Active' : 'Previous'}</Typography>
          </Stack>
          <Typography color="text.secondary">
            Branch {textOr(assignment.branchId)} · Assigned by {textOr(assignment.assignedBy)} · {formatWhen(assignment.assignedAt)}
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
                refresh()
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
          <CollectionTextField name="officerId" control={form.control} label="Officer id" />
          <CollectionTextField name="branchId" control={form.control} label="Branch id" />
          <FormActions submitLabel="Assign officer" loading={mutation.isPending} />
        </Stack>
      )}
    </CaseSection>
  )
}
