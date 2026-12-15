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
import { labelOf } from '../labels'
import { manageBlock } from '../rules'
import { noteSchema, type NoteValues } from '../schemas'
import { recordNote } from '../services/complianceApi'

export function InvestigationNotesPage() {
  const workspace = useComplianceCase()
  const notes = workspace.detail.activities.filter((item) => item.activityType === 'NOTE')
  const blocked = manageBlock(workspace.open, workspace.canManage)
  const sending = useRef(false)
  const [error, setError] = useState<string | null>(null)
  const form = useForm<NoteValues>({ resolver: zodResolver(noteSchema), defaultValues: { note: '' } })
  const mutation = useMutation({ mutationFn: (values: NoteValues) => recordNote(workspace.caseId, { note: values.note.trim() }) })

  return (
    <CaseSection
      title="Investigation notes"
      description="Notes are kept with the case. This screen adds a note. It does not edit or delete one."
    >
      {notes.length === 0 ? <Typography>No investigation notes have been recorded.</Typography> : null}
      {notes.map((note) => (
        <Stack key={note.id} spacing={0.5}>
          <Typography sx={{ fontWeight: 600 }}>{safeText(note.note)}</Typography>
          <Typography color="text.secondary">
            {textOr(note.actorName, 'Officer')} · {formatWhen(note.createdAt)} · {labelOf(note.activityType)}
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
                  setError(formErrorMessage(submitError, 'The note could not be recorded.'))
                }
              } finally {
                sending.current = false
              }
            })(event)
          }}
        >
          {error ? <Alert severity="error">{error}</Alert> : null}
          <ComplianceTextField name="note" control={form.control} label="Investigation note" multiline helperText="Do not enter a BVN, NIN, or account number." />
          <FormActions submitLabel="Record note" loading={mutation.isPending} />
        </Stack>
      )}
    </CaseSection>
  )
}
