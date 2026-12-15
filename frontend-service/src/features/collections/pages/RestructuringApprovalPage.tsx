import { Alert, Stack, Typography } from '@mui/material'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { useNavigate } from 'react-router'
import { FormActions } from '../../../components/forms/FormActions'
import { applyApiFieldErrors, formErrorMessage } from '../../../utils/forms'
import { restructuringPath } from '../access'
import { CollectionTextField } from '../components/Fields'
import { FactList } from '../components/FactList'
import { QueryState } from '../components/QueryState'
import { RestructuringSection } from '../components/RestructuringSection'
import { restructuringFigures } from '../display'
import { useRestructuringWorkspace } from '../hooks/restructuring-context'
import { approvePayload, rejectPayload } from '../payload'
import { optionalReasonSchema, reasonSchema, type OptionalReasonValues, type ReasonValues } from '../schemas'
import { approveRestructuring, rejectRestructuring } from '../services/collectionsApi'
import { pendingRestructuring } from '../workflow'

export function RestructuringApprovalPage() {
  const workspace = useRestructuringWorkspace()
  const { loanId, account, history, historyLoading, historyError, canApprove, refresh } = workspace
  const pending = pendingRestructuring(history)
  const currency = account?.currencyCode ?? null

  return (
    <RestructuringSection
      title="Restructuring approval"
      description="Approval keeps the previous repayment schedule and does not clear accrued interest, fees, or penalties. Rejection leaves the schedule and the accrued amounts unchanged. Neither decision edits a historical repayment."
    >
      <QueryState
        isLoading={historyLoading}
        error={historyError}
        onRetry={refresh}
        loadingLabel="Loading the restructuring request"
        title="The restructuring request could not be loaded"
      >
        {pending == null || pending.id == null ? <Typography>No restructuring is waiting for approval.</Typography> : null}
        {pending && pending.id ? (
          <>
            <FactList group="approval-request" figures={restructuringFigures(pending, currency)} />
            {canApprove ? (
              <DecisionForms restructuringId={pending.id} loanId={loanId} onDone={refresh} />
            ) : (
              <Alert severity="info">Your role does not include restructuring approval. The bank also rejects a decision by the officer who requested it.</Alert>
            )}
          </>
        ) : null}
      </QueryState>
    </RestructuringSection>
  )
}

function DecisionForms({ restructuringId, loanId, onDone }: { restructuringId: string; loanId: string; onDone: () => void }) {
  const navigate = useNavigate()
  const sending = useRef(false)
  const [error, setError] = useState<string | null>(null)
  const approveForm = useForm<OptionalReasonValues>({ resolver: zodResolver(optionalReasonSchema), defaultValues: { reason: '' } })
  const rejectForm = useForm<ReasonValues>({ resolver: zodResolver(reasonSchema), defaultValues: { reason: '' } })
  const approve = useMutation({ mutationFn: (values: OptionalReasonValues) => approveRestructuring(restructuringId, approvePayload(values)) })
  const reject = useMutation({ mutationFn: (values: ReasonValues) => rejectRestructuring(restructuringId, rejectPayload(values)) })

  return (
    <Stack spacing={3}>
      {error ? <Alert severity="error">{error}</Alert> : null}
      <Stack
        component="form"
        spacing={2}
        onSubmit={(event) => {
          void approveForm.handleSubmit(async (values) => {
            if (sending.current) {
              return
            }
            sending.current = true
            setError(null)
            try {
              await approve.mutateAsync(values)
              onDone()
              void navigate(restructuringPath(loanId, '/schedule'))
            } catch (submitError) {
              if (!applyApiFieldErrors(submitError, approveForm.setError)) {
                setError(formErrorMessage(submitError, 'The restructuring could not be approved.'))
              }
            } finally {
              sending.current = false
            }
          })(event)
        }}
      >
        <Typography variant="h3" component="h2">
          Approve
        </Typography>
        <CollectionTextField name="reason" control={approveForm.control} label="Approval note" multiline helperText="Optional." />
        <FormActions submitLabel="Approve restructuring" loading={approve.isPending} />
      </Stack>
      <Stack
        component="form"
        spacing={2}
        onSubmit={(event) => {
          void rejectForm.handleSubmit(async (values) => {
            if (sending.current) {
              return
            }
            sending.current = true
            setError(null)
            try {
              await reject.mutateAsync(values)
              onDone()
              void navigate(restructuringPath(loanId, '/history'))
            } catch (submitError) {
              if (!applyApiFieldErrors(submitError, rejectForm.setError)) {
                setError(formErrorMessage(submitError, 'The restructuring could not be rejected.'))
              }
            } finally {
              sending.current = false
            }
          })(event)
        }}
      >
        <Typography variant="h3" component="h2">
          Reject
        </Typography>
        <CollectionTextField name="reason" control={rejectForm.control} label="Rejection reason" multiline />
        <FormActions submitLabel="Reject restructuring" loading={reject.isPending} />
      </Stack>
    </Stack>
  )
}
