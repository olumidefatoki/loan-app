import { Alert } from '@mui/material'
import { FactList } from '../components/FactList'
import { OfferSection } from '../components/OfferSection'
import { summaryFigures } from '../display'
import { useOfferWorkspace } from '../hooks/offer-context'

export function OfferSummaryPage() {
  const { offer, schedule, scheduleLoading, scheduleError } = useOfferWorkspace()
  const scheduleState = scheduleLoading ? 'loading' : scheduleError ? 'error' : 'ready'
  return (
    <OfferSection title="Offer summary" description="The commercial summary stored for this offer version.">
      {scheduleError ? <Alert severity="warning">{scheduleError}</Alert> : null}
      <FactList group="offer-summary" figures={summaryFigures(offer, schedule, scheduleState)} />
    </OfferSection>
  )
}
