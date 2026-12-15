import { Alert, Stack, Typography } from '@mui/material'
import { OfferSection } from '../components/OfferSection'
import { FactList } from '../components/FactList'
import { textOr, termFigures } from '../display'
import { labelOf } from '../labels'
import { useOfferWorkspace } from '../hooks/offer-context'

export function OfferDetailsPage() {
  const { offer, schedule, scheduleLoading, scheduleError } = useOfferWorkspace()
  const scheduleState = scheduleLoading ? 'loading' : scheduleError ? 'error' : 'ready'
  const terms = offer.terms
  const conditions = [
    { label: 'Disbursement conditions', value: terms?.disbursementConditions },
    { label: 'Collateral', value: terms?.collateralDetails },
    { label: 'Guarantor', value: terms?.guarantorDetails },
    { label: 'Default provisions', value: terms?.defaultProvisions },
  ].filter((item) => item.value && item.value.trim().length > 0)

  return (
    <OfferSection
      title="Offer details"
      description="Terms returned for this offer. Instalments, interest, and fees come from the offer service."
    >
      {scheduleError ? <Alert severity="warning">{scheduleError}</Alert> : null}
      {offer.signatureDisclaimer ? <Alert severity="info">{offer.signatureDisclaimer}</Alert> : null}
      <FactList group="offer-details" figures={termFigures(offer, schedule, scheduleState)} />
      <FactList
        group="offer-record"
        figures={[
          { label: 'Application reference', value: textOr(offer.applicationReference) },
          { label: 'Customer reference', value: textOr(offer.customerReference) },
          { label: 'Product', value: textOr(terms?.productName) },
          { label: 'Interest period', value: labelOf(terms?.interestPeriod) },
          { label: 'Service version', value: textOr(offer.version) },
        ]}
      />
      {conditions.length > 0 ? (
        <Stack spacing={1}>
          <Typography variant="h3" component="h2">
            Conditions
          </Typography>
          {conditions.map((item) => (
            <Stack key={item.label} spacing={0.5}>
              <Typography color="text.secondary">{item.label}</Typography>
              <Typography sx={{ whiteSpace: 'pre-wrap' }}>{item.value}</Typography>
            </Stack>
          ))}
        </Stack>
      ) : null}
    </OfferSection>
  )
}
