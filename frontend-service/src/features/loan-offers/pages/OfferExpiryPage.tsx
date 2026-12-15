import { Alert } from '@mui/material'
import { FactList } from '../components/FactList'
import { OfferSection } from '../components/OfferSection'
import { formatWhen, textOr } from '../display'
import { labelOf } from '../labels'
import { useOfferWorkspace } from '../hooks/offer-context'
import { useNow } from '../hooks/useNow'
import { isExpired } from '../workflow'

export function OfferExpiryPage() {
  const { offer } = useOfferWorkspace()
  const now = useNow()
  const expired = isExpired(offer, now)
  const closed = offer.status === 'ACCEPTED' || offer.status === 'DECLINED' || offer.status === 'CANCELLED'
  return (
    <OfferSection title="Offer expiry" description="Expiry is the timestamp stored on the offer. An elapsed offer cannot be accepted.">
      <FactList
        group="offer-expiry"
        figures={[
          { label: 'Status', value: labelOf(offer.status) },
          { label: 'Offer expiry date', value: formatWhen(offer.expiresAt) },
          { label: 'Accepted', value: formatWhen(offer.acceptedAt) },
          { label: 'Service version', value: textOr(offer.version) },
        ]}
      />
      {expired ? <Alert severity="warning">This offer has expired and cannot be accepted.</Alert> : null}
      {!expired && offer.status === 'ISSUED' ? <Alert severity="info">This offer is still open until {formatWhen(offer.expiresAt)}.</Alert> : null}
      {closed && !expired ? <Alert severity="info">This offer is {labelOf(offer.status).toLowerCase()} and is no longer open for acceptance.</Alert> : null}
    </OfferSection>
  )
}
