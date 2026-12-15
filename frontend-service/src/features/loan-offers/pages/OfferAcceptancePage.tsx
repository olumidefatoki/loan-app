import { Alert, Checkbox, FormControlLabel, Stack } from '@mui/material'
import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { Link as RouterLink, useNavigate } from 'react-router'
import { FormActions } from '../../../components/forms/FormActions'
import { RhfTextField } from '../../../components/forms/RhfTextField'
import { LoadingState } from '../../../components/feedback/LoadingState'
import { applyApiFieldErrors, formErrorMessage } from '../../../utils/forms'
import { offerPath } from '../access'
import { FactList } from '../components/FactList'
import { OfferSection } from '../components/OfferSection'
import { ReasonForm } from '../components/ReasonForm'
import { textOr } from '../display'
import { labelOf } from '../labels'
import { useOfferWorkspace } from '../hooks/offer-context'
import { useNow } from '../hooks/useNow'
import { acceptanceBody, reasonBody } from '../payload'
import { acceptSchema, type AcceptValues } from '../schemas'
import { acceptOffer, declineOffer, getAgreement } from '../services/offerApi'
import { agreementAcceptBlock, canAccept, canDecline, customerAcceptBlock, identityReference, isConcurrentConflict } from '../workflow'

export function OfferAcceptancePage() {
  const workspace = useOfferWorkspace()
  const { offer, portal, agreement, agreementLoading, customer, customerLoading, customerError, kyc, refresh } = workspace
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [error, setError] = useState<string | null>(null)
  const [declineError, setDeclineError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [declining, setDeclining] = useState(false)
  const now = useNow()
  const gate = canAccept(offer, now)
  const declineGate = canDecline(offer, now)
  const profileBlock = portal === 'CUSTOMER' && !customerLoading ? customerAcceptBlock(customerError ? null : customer) : null
  const documentBlock = agreementLoading ? null : agreementAcceptBlock(agreement?.checksumSha256)
  const reference = identityReference(kyc?.checks)
  const form = useForm<AcceptValues>({
    resolver: zodResolver(acceptSchema),
    defaultValues: { identityVerificationReference: '', agreementRead: false },
  })

  useEffect(() => {
    if (reference && form.getValues('identityVerificationReference').trim().length === 0) {
      form.setValue('identityVerificationReference', reference)
    }
  }, [form, reference])

  if (portal !== 'CUSTOMER') {
    return (
      <OfferSection title="Agreement acceptance" description="Customers record acceptance on their own offer.">
        <Alert severity="info">Staff cannot accept an offer for a customer. Acceptance is recorded on the customer offer.</Alert>
      </OfferSection>
    )
  }

  async function onAccept(values: AcceptValues) {
    if (!agreement?.checksumSha256 || offer.version == null) {
      return
    }
    setError(null)
    setSubmitting(true)
    try {
      const updated = await acceptOffer(
        offer.id,
        acceptanceBody({
          version: offer.version,
          identityVerificationReference: values.identityVerificationReference,
          agreementRead: values.agreementRead,
          checksum: agreement.checksumSha256,
        }),
      )
      queryClient.setQueryData(['loan-offer', offer.id], updated)
      const stored = await getAgreement(offer.id, { kind: 'LOAN' })
      queryClient.setQueryData(['loan-offer-agreement', offer.id, 'LOAN', 'current'], stored)
      void navigate(offerPath(portal, offer.id, '/confirmation'))
    } catch (acceptError) {
      applyApiFieldErrors(acceptError, form.setError)
      if (isConcurrentConflict(acceptError)) {
        refresh()
      }
      setError(formErrorMessage(acceptError, 'The offer could not be accepted.'))
    } finally {
      setSubmitting(false)
    }
  }

  async function onDecline(reason: string) {
    if (offer.version == null) {
      return
    }
    setDeclineError(null)
    setDeclining(true)
    try {
      const updated = await declineOffer(offer.id, reasonBody(offer.version, reason))
      queryClient.setQueryData(['loan-offer', offer.id], updated)
      refresh()
    } catch (declineFailure) {
      if (isConcurrentConflict(declineFailure)) {
        refresh()
      }
      setDeclineError(formErrorMessage(declineFailure, 'The offer could not be declined.'))
    } finally {
      setDeclining(false)
    }
  }

  const showForm = gate.allowed && !profileBlock && !documentBlock && !customerLoading && !agreementLoading

  return (
    <OfferSection
      title="Agreement acceptance"
      description="Acceptance is sent to the offer service with this agreement version, your identity reference, and the agreement checksum. A checkbox on this page is not a completed acceptance."
    >
      <FactList
        group="accept-record"
        figures={[
          { label: 'Service version', value: textOr(offer.version) },
          { label: 'Agreement checksum', value: textOr(agreement?.checksumSha256) },
          { label: 'Identity status', value: labelOf(customer?.kycStatus) },
        ]}
      />
      {customerLoading || agreementLoading ? <LoadingState label="Checking whether this offer can be accepted" /> : null}
      {customerError ? <Alert severity="error">{customerError}</Alert> : null}
      {error ? <Alert severity="error">{error}</Alert> : null}
      {!gate.allowed && gate.reason ? <Alert severity="warning">{gate.reason}</Alert> : null}
      {profileBlock ? <Alert severity="warning">{profileBlock}</Alert> : null}
      {documentBlock ? <Alert severity="warning">{documentBlock}</Alert> : null}
      {showForm ? (
        <Stack
          component="form"
          spacing={2}
          onSubmit={(event) => {
            void form.handleSubmit(onAccept)(event)
          }}
        >
          <RhfTextField name="identityVerificationReference" control={form.control} label="Identity verification reference" />
          <Controller
            name="agreementRead"
            control={form.control}
            render={({ field, fieldState }) => (
              <FormControlLabel
                control={<Checkbox checked={field.value} onChange={(_event, checked) => field.onChange(checked)} />}
                label="I have read this agreement version"
                slotProps={{ typography: { color: fieldState.error ? 'error' : undefined } }}
              />
            )}
          />
          {form.formState.errors.agreementRead ? <Alert severity="error">{form.formState.errors.agreementRead.message}</Alert> : null}
          <FormActions submitLabel="Record acceptance" loading={submitting} />
        </Stack>
      ) : null}
      {offer.status === 'DECLINED' ? <Alert severity="success">The offer service recorded the decline.</Alert> : null}
      {declineGate.allowed ? (
        <Stack spacing={1}>
          <Alert severity="info">Declining closes this offer through the offer service.</Alert>
          {declineError ? <Alert severity="error">{declineError}</Alert> : null}
          <ReasonForm submitLabel="Decline offer" submitting={declining} onSubmit={onDecline} />
        </Stack>
      ) : null}
      <Alert severity="info">
        Read the <RouterLink to={offerPath(portal, offer.id, '/agreement')}>loan agreement</RouterLink> before you accept it.
      </Alert>
    </OfferSection>
  )
}
