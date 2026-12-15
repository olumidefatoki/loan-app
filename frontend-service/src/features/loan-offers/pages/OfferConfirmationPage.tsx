import { Alert } from '@mui/material'
import { LoadingState } from '../../../components/feedback/LoadingState'
import { FactList } from '../components/FactList'
import { OfferSection } from '../components/OfferSection'
import { formatWhen, textOr } from '../display'
import { labelOf } from '../labels'
import { useOfferWorkspace } from '../hooks/offer-context'
import { acceptanceRecorded, signatureRecorded } from '../workflow'

export function OfferConfirmationPage() {
  const { offer, agreement, agreementLoading, portal } = useOfferWorkspace()
  const recorded = acceptanceRecorded(offer)
  const acceptance = agreement?.acceptance ?? null
  const signed = signatureRecorded(acceptance)
  if (portal !== 'CUSTOMER') {
    return (
      <OfferSection title="Confirmation" description="Confirmation follows a customer acceptance recorded by the offer service.">
        <Alert severity="info">Open this offer from the customer who accepted it to see their confirmation.</Alert>
      </OfferSection>
    )
  }
  return (
    <OfferSection
      title="Confirmation"
      description="This page shows the acceptance stored by the offer service. It does not treat a checkbox as a completed agreement."
    >
      {recorded ? (
        <Alert severity="success">The offer service recorded this acceptance.</Alert>
      ) : (
        <Alert severity="warning">This offer is not accepted. Acceptance is recorded only when the offer service returns status Accepted.</Alert>
      )}
      <FactList
        group="confirmation"
        figures={[
          { label: 'Status', value: labelOf(offer.status) },
          { label: 'Loan reference', value: textOr(offer.reference) },
          { label: 'Accepted', value: formatWhen(offer.acceptedAt) },
          { label: 'Service version', value: textOr(offer.version) },
        ]}
      />
      {agreementLoading ? <LoadingState label="Loading signature evidence" /> : null}
      {signed && acceptance ? (
        <FactList
          group="confirmation-signature"
          figures={[
            { label: 'Signature provider', value: labelOf(acceptance.signatureProvider) },
            { label: 'Signature assurance', value: labelOf(acceptance.signatureAssurance) },
            { label: 'Signature reference', value: textOr(acceptance.signatureReference) },
          ]}
        />
      ) : recorded ? (
        <Alert severity="info">Signature evidence has not been returned on the agreement yet.</Alert>
      ) : null}
      {acceptance?.disclaimer ? <Alert severity="info">{acceptance.disclaimer}</Alert> : null}
    </OfferSection>
  )
}
