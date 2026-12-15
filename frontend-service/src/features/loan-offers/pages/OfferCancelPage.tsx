import { Alert } from '@mui/material'
import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { OfferSection } from '../components/OfferSection'
import { ReasonForm } from '../components/ReasonForm'
import { useOfferWorkspace } from '../hooks/offer-context'
import { useNow } from '../hooks/useNow'
import { reasonBody } from '../payload'
import { cancelOffer } from '../services/offerApi'
import { canCancel, isConcurrentConflict } from '../workflow'
import { formErrorMessage } from '../../../utils/forms'

export function OfferCancelPage() {
  const { offer, canManage, refresh } = useOfferWorkspace()
  const queryClient = useQueryClient()
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const now = useNow()
  const gate = canCancel(offer, now)

  async function onCancel(reason: string) {
    if (offer.version == null) {
      return
    }
    setError(null)
    setSubmitting(true)
    try {
      const updated = await cancelOffer(offer.id, reasonBody(offer.version, reason))
      queryClient.setQueryData(['loan-offer', offer.id], updated)
      refresh()
      setDone(true)
    } catch (cancelError) {
      if (isConcurrentConflict(cancelError)) {
        refresh()
      }
      setError(formErrorMessage(cancelError, 'The offer could not be cancelled.'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <OfferSection title="Cancel offer" description="Cancellation is recorded by the offer service. An expired offer cannot be cancelled.">
      {!canManage ? <Alert severity="warning">Cancelling an offer requires permission to manage loan offers.</Alert> : null}
      {canManage && !gate.allowed && gate.reason ? <Alert severity="warning">{gate.reason}</Alert> : null}
      {error ? <Alert severity="error">{error}</Alert> : null}
      {done || offer.status === 'CANCELLED' ? <Alert severity="success">The offer service recorded the cancellation.</Alert> : null}
      {canManage && gate.allowed ? <ReasonForm submitLabel="Cancel offer" submitting={submitting} onSubmit={onCancel} /> : null}
    </OfferSection>
  )
}
