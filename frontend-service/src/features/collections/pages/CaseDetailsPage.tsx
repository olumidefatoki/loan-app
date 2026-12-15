import { Alert, Button, Stack, Typography } from '@mui/material'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link as RouterLink } from 'react-router'
import { FormActions } from '../../../components/forms/FormActions'
import { applyApiFieldErrors, formErrorMessage } from '../../../utils/forms'
import { restructuringPath } from '../access'
import { CaseSection } from '../components/CaseSection'
import { CollectionSelect, CollectionTextField } from '../components/Fields'
import { FactList } from '../components/FactList'
import { caseFigures, caseMoney, escalationFigures, formatDate, recoveryFigures, textOr } from '../display'
import { useCaseWorkspace } from '../hooks/case-context'
import { labelOf } from '../labels'
import { closePayload, escalatePayload, recoveryPayload } from '../payload'
import { closeSchema, reasonSchema, recoverySchema, type CloseValues, type ReasonValues, type RecoveryValues } from '../schemas'
import { closeCase, escalateCase, recordRecovery } from '../services/collectionsApi'
import { CLOSURE_OUTCOMES } from '../types'

function manageMessage(canManage: boolean, closed: boolean): string | null {
  if (!canManage) {
    return 'Your role can view this case. Changes need collection management, and the bank still checks the assignment.'
  }
  if (closed) {
    return 'This case is closed. The bank rejects further collection activity on it.'
  }
  return null
}

export function CaseDetailsPage() {
  const workspace = useCaseWorkspace()
  const { detail, loan, customer, canManage, closed, refresh, caseId } = workspace
  const currency = loan?.currencyCode ?? null
  const blocked = manageMessage(canManage, closed)
  const loanId = detail.collectionCase.loanAccountId

  return (
    <CaseSection
      title="Collection case"
      description="Customer, loan, and case figures come from the records the bank returned. Recovery records a posted repayment. It does not collect cash or change that repayment."
    >
      <FactList group="collection-case" figures={caseFigures(detail.collectionCase, currency)} />
      <Typography variant="h3" component="h2">
        Customer
      </Typography>
      {workspace.customerLoading ? <Typography>Loading the customer.</Typography> : null}
      {workspace.customerError ? <Alert severity="warning">{workspace.customerError}</Alert> : null}
      {customer ? (
        <FactList
          group="collection-customer"
          figures={[
            { label: 'Customer', value: textOr(customer.displayName) },
            { label: 'Customer reference', value: textOr(customer.customerReference) },
            { label: 'Email', value: textOr(customer.email) },
            { label: 'Phone', value: textOr(customer.phoneNumber) },
            { label: 'Customer status', value: labelOf(customer.status) },
          ]}
        />
      ) : null}
      <Typography variant="h3" component="h2">
        Loan
      </Typography>
      {workspace.loanLoading ? <Typography>Loading the loan account.</Typography> : null}
      {workspace.loanError ? <Alert severity="warning">{workspace.loanError}</Alert> : null}
      {loan ? (
        <FactList
          group="collection-loan"
          figures={[
            { label: 'Account number', value: textOr(loan.reference) },
            { label: 'Loan status', value: labelOf(loan.status) },
            { label: 'Currency', value: textOr(loan.currencyCode) },
            { label: 'Outstanding principal', value: caseMoney(loan.outstandingPrincipal, currency) },
            { label: 'Outstanding interest', value: caseMoney(loan.outstandingInterest, currency) },
            { label: 'Total outstanding', value: caseMoney(loan.totalOutstanding, currency) },
            { label: 'Maturity', value: formatDate(loan.maturityDate) },
          ]}
        />
      ) : null}
      {loanId ? (
        <Button component={RouterLink} to={restructuringPath(loanId)} variant="outlined" sx={{ alignSelf: 'flex-start' }}>
          Restructuring for this loan
        </Button>
      ) : null}
      <Typography variant="h3" component="h2">
        Escalations
      </Typography>
      {detail.escalations.length === 0 ? <Typography>No escalations were returned.</Typography> : null}
      {detail.escalations.map((escalation, index) => (
        <FactList key={escalation.id ?? `escalation-${index}`} group={`escalation-${escalation.id ?? index}`} figures={escalationFigures(escalation)} />
      ))}
      <EscalateForm caseId={caseId} blocked={blocked} onDone={refresh} />
      <Typography variant="h3" component="h2">
        Recoveries
      </Typography>
      <Alert severity="info">A recovery points at a repayment the bank has already posted. It does not post cash or reduce the loan balance.</Alert>
      {detail.recoveries.length === 0 ? <Typography>No recoveries were returned.</Typography> : null}
      {detail.recoveries.map((recovery, index) => (
        <FactList key={recovery.id ?? `recovery-${index}`} group={`recovery-${recovery.id ?? index}`} figures={recoveryFigures(recovery, currency)} />
      ))}
      <RecoveryForm caseId={caseId} blocked={blocked} onDone={refresh} />
      <Typography variant="h3" component="h2">
        Close case
      </Typography>
      <CloseForm caseId={caseId} blocked={blocked} onDone={refresh} />
    </CaseSection>
  )
}

function EscalateForm({ caseId, blocked, onDone }: { caseId: string; blocked: string | null; onDone: () => void }) {
  const sending = useRef(false)
  const [error, setError] = useState<string | null>(null)
  const form = useForm<ReasonValues>({ resolver: zodResolver(reasonSchema), defaultValues: { reason: '' } })
  const mutation = useMutation({ mutationFn: (values: ReasonValues) => escalateCase(caseId, escalatePayload(values)) })
  if (blocked) {
    return <Alert severity="info">{blocked}</Alert>
  }
  return (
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
            onDone()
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
      <CollectionTextField name="reason" control={form.control} label="Escalation reason" multiline helperText="Do not enter an identity number." />
      <FormActions submitLabel="Escalate case" loading={mutation.isPending} />
    </Stack>
  )
}

function RecoveryForm({ caseId, blocked, onDone }: { caseId: string; blocked: string | null; onDone: () => void }) {
  const sending = useRef(false)
  const [error, setError] = useState<string | null>(null)
  const form = useForm<RecoveryValues>({ resolver: zodResolver(recoverySchema), defaultValues: { amount: '', repaymentId: '', note: '' } })
  const mutation = useMutation({ mutationFn: (values: RecoveryValues) => recordRecovery(caseId, recoveryPayload(values)) })
  if (blocked) {
    return null
  }
  return (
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
            onDone()
          } catch (submitError) {
            if (!applyApiFieldErrors(submitError, form.setError)) {
              setError(formErrorMessage(submitError, 'The recovery could not be recorded.'))
            }
          } finally {
            sending.current = false
          }
        })(event)
      }}
    >
      {error ? <Alert severity="error">{error}</Alert> : null}
      <CollectionTextField name="amount" control={form.control} label="Amount" helperText="Cannot be more than the posted repayment. The repayment itself is left unchanged." />
      <CollectionTextField name="repaymentId" control={form.control} label="Posted repayment id" />
      <CollectionTextField name="note" control={form.control} label="Note" multiline />
      <FormActions submitLabel="Record recovery" loading={mutation.isPending} />
    </Stack>
  )
}

function CloseForm({ caseId, blocked, onDone }: { caseId: string; blocked: string | null; onDone: () => void }) {
  const sending = useRef(false)
  const [error, setError] = useState<string | null>(null)
  const form = useForm<CloseValues>({
    resolver: zodResolver(closeSchema),
    defaultValues: { outcome: 'RECOVERED', note: '', recoveryAmount: '', repaymentId: '' },
  })
  const mutation = useMutation({ mutationFn: (values: CloseValues) => closeCase(caseId, closePayload(values)) })
  const outcome = form.watch('outcome')
  if (blocked) {
    return null
  }
  return (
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
            onDone()
          } catch (submitError) {
            if (!applyApiFieldErrors(submitError, form.setError)) {
              setError(formErrorMessage(submitError, 'The case could not be closed.'))
            }
          } finally {
            sending.current = false
          }
        })(event)
      }}
    >
      <Alert severity="info">Closing a case as restructured or uncollectible does not erase accrued amounts.</Alert>
      {error ? <Alert severity="error">{error}</Alert> : null}
      <CollectionSelect
        name="outcome"
        control={form.control}
        label="Outcome"
        options={CLOSURE_OUTCOMES.map((item) => ({ value: item, label: labelOf(item) }))}
      />
      <CollectionTextField name="note" control={form.control} label="Note" multiline />
      {outcome === 'RECOVERED' || outcome === 'PARTIAL_RECOVERY' ? (
        <>
          <CollectionTextField name="recoveryAmount" control={form.control} label="Recovery amount" />
          <CollectionTextField name="repaymentId" control={form.control} label="Posted repayment id" />
        </>
      ) : null}
      <FormActions submitLabel="Close case" loading={mutation.isPending} />
    </Stack>
  )
}
