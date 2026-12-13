import { Alert, Button, Dialog, DialogActions, DialogContent, DialogTitle, Stack, TextField, Typography } from '@mui/material'
import { useState } from 'react'
import { ConfirmDialog } from '../../../components/feedback/ConfirmDialog'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { formErrorMessage } from '../../../utils/forms'
import { textOr, whenLabel } from '../display'
import { useProductWorkspace } from '../hooks/product-context'
import { termsFromVersion } from '../payload'
import {
  activateLoanProduct,
  approveLoanProduct,
  deactivateLoanProduct,
  submitLoanProduct,
  suspendLoanProduct,
  updateLoanProduct,
} from '../services'
import { productActions } from '../workflow'
import type { LoanProductVersion } from '../types'

type PendingAction = 'submit' | 'approve' | 'return' | 'activate' | 'suspend' | 'deactivate' | null

function findVersion(versions: LoanProductVersion[], status: string, pendingId?: string | null): LoanProductVersion | undefined {
  if (pendingId) {
    const pending = versions.find((version) => version.id === pendingId && version.status === status)
    if (pending) {
      return pending
    }
  }
  return versions.find((version) => version.status === status)
}

export function ProductApprovalPage() {
  useDocumentTitle('Product approval')
  const workspace = useProductWorkspace()
  const { product, versions, canManage, canApprove, actorId, refresh } = workspace
  const actions = productActions({ product, versions, canManage, canApprove, actorId })
  const [pending, setPending] = useState<PendingAction>(null)
  const [reason, setReason] = useState('')
  const [effectiveFrom, setEffectiveFrom] = useState('')
  const [actionError, setActionError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const productId = product.id ?? ''
  const draft = findVersion(versions, 'DRAFT', product.pendingVersionId)
  const awaiting = findVersion(versions, 'PENDING_APPROVAL', product.pendingVersionId) ?? (product.currentVersion?.status === 'PENDING_APPROVAL' ? product.currentVersion : undefined)

  function close() {
    if (!busy) {
      setPending(null)
      setReason('')
      setEffectiveFrom('')
    }
  }

  async function run(action: () => Promise<unknown>) {
    setBusy(true)
    setActionError(null)
    try {
      await action()
      setPending(null)
      setReason('')
      setEffectiveFrom('')
      refresh()
    } catch (error) {
      setActionError(formErrorMessage(error, 'The product service rejected this action'))
    } finally {
      setBusy(false)
    }
  }

  const reasonReady = reason.trim().length > 0 && reason.trim().length <= 500

  return (
    <Stack spacing={2}>
      <Typography variant="h3" component="h2">Product approval</Typography>
      <Typography color="text.secondary">
        A draft is submitted by an officer who can manage products. A different officer who can approve products must approve it, then activate it. Activation is what makes the product selectable for a new application.
      </Typography>
      {actionError ? <Alert severity="error">{actionError}</Alert> : null}
      {!canApprove ? (
        <Alert severity="info">Approval, activation, suspension, and deactivation require loan product approval permission.</Alert>
      ) : null}
      <Stack spacing={0.5}>
        <Typography>Product status: {textOr(product.status)}</Typography>
        <Typography>Unpublished version: {textOr(product.pendingVersionStatus)}</Typography>
        <Typography>Submitted by: {textOr(awaiting?.submittedBy ?? draft?.submittedBy)}</Typography>
        <Typography>Submitted at: {whenLabel(awaiting?.submittedAt ?? draft?.submittedAt)}</Typography>
        <Typography>Approved by: {textOr(product.currentVersion?.approvedBy)}</Typography>
        <Typography>Approved at: {whenLabel(product.currentVersion?.approvedAt)}</Typography>
      </Stack>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} useFlexGap sx={{ flexWrap: 'wrap' }}>
        {actions.submit ? <Button variant="contained" onClick={() => setPending('submit')}>Submit for approval</Button> : null}
        {actions.approve ? <Button variant="contained" onClick={() => setPending('approve')}>Approve</Button> : null}
        {actions.returnToDraft ? <Button variant="outlined" onClick={() => setPending('return')}>Return to draft</Button> : null}
        {actions.activate ? <Button variant="contained" onClick={() => setPending('activate')}>Activate</Button> : null}
        {actions.suspend ? <Button variant="outlined" onClick={() => setPending('suspend')}>Suspend</Button> : null}
        {actions.deactivate ? <Button color="error" variant="outlined" onClick={() => setPending('deactivate')}>Deactivate</Button> : null}
      </Stack>
      <ConfirmDialog
        open={pending === 'submit'}
        title="Submit this draft?"
        description="The draft is frozen for review. You cannot approve a version you submitted."
        confirmLabel="Submit"
        loading={busy}
        onClose={close}
        onConfirm={() => {
          void run(() => submitLoanProduct(productId))
        }}
      />
      <ConfirmDialog
        open={pending === 'approve'}
        title="Approve this version?"
        description="Approval does not offer the product yet. Activate it after approval. Loans already booked stay on their current version."
        confirmLabel="Approve"
        loading={busy}
        onClose={close}
        onConfirm={() => {
          void run(() => approveLoanProduct(productId))
        }}
      />
      <ConfirmDialog
        open={pending === 'return'}
        title="Return this submission to draft?"
        description="The product service lets the submitting officer revise a version that is awaiting approval. That returns it to draft and leaves any version already in force unchanged."
        confirmLabel="Return to draft"
        loading={busy}
        onClose={close}
        onConfirm={() => {
          if (!awaiting) {
            return
          }
          void run(() => updateLoanProduct(productId, termsFromVersion(awaiting)))
        }}
      />
      <Dialog open={pending === 'activate' || pending === 'suspend' || pending === 'deactivate'} onClose={close} fullWidth maxWidth="sm">
        <DialogTitle>
          {pending === 'activate' ? 'Activate product' : pending === 'suspend' ? 'Suspend product' : 'Deactivate product'}
        </DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            <Typography color="text.secondary">
              {pending === 'activate'
                ? 'The approved version becomes the one offered to new applications. The previous live version stays readable for loans already booked.'
                : 'Booked loans keep the version they were opened on. This product cannot be selected for a new application while it is inactive.'}
            </Typography>
            {pending === 'activate' ? (
              <TextField
                label="Effective from"
                type="datetime-local"
                value={effectiveFrom}
                onChange={(event) => setEffectiveFrom(event.target.value)}
                helperText="Leave blank to activate now."
                slotProps={{ inputLabel: { shrink: true } }}
              />
            ) : (
              <TextField
                label="Reason"
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                helperText="Required. 500 characters at most."
                multiline
                minRows={3}
              />
            )}
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={close} disabled={busy}>Cancel</Button>
          <Button
            variant="contained"
            color={pending === 'deactivate' ? 'error' : 'primary'}
            disabled={busy || (pending !== 'activate' && !reasonReady)}
            onClick={() => {
              if (pending === 'activate') {
                const body = effectiveFrom ? { effectiveFrom: new Date(effectiveFrom).toISOString() } : {}
                void run(() => activateLoanProduct(productId, body))
                return
              }
              if (!reasonReady) {
                return
              }
              if (pending === 'suspend') {
                void run(() => suspendLoanProduct(productId, reason.trim()))
                return
              }
              void run(() => deactivateLoanProduct(productId, reason.trim()))
            }}
          >
            {busy ? 'Please wait…' : 'Confirm'}
          </Button>
        </DialogActions>
      </Dialog>
    </Stack>
  )
}
