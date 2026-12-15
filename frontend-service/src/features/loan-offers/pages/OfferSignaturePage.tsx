import { Alert, Stack, Typography } from '@mui/material'
import { LoadingState } from '../../../components/feedback/LoadingState'
import { FactList } from '../components/FactList'
import { OfferSection } from '../components/OfferSection'
import { formatWhen, textOr } from '../display'
import { labelOf } from '../labels'
import { useOfferWorkspace } from '../hooks/offer-context'
import { useNow } from '../hooks/useNow'
import { signatureProgress, signatureRecorded } from '../workflow'

export function OfferSignaturePage() {
  const { offer, agreement, agreementLoading, agreementError } = useOfferWorkspace()
  const now = useNow()
  const steps = signatureProgress(offer, agreement, now)
  const acceptance = agreement?.acceptance ?? null
  const recorded = signatureRecorded(acceptance)
  const disclaimer = acceptance?.disclaimer || agreement?.signatureDisclaimer || offer.signatureDisclaimer
  return (
    <OfferSection
      title="Electronic signature"
      description="Signature status is read from the agreement stored by the offer service. This screen does not complete a signature on its own."
    >
      {agreementLoading ? <LoadingState label="Loading signature status" /> : null}
      {agreementError ? <Alert severity="error">{agreementError}</Alert> : null}
      {disclaimer ? <Alert severity="info">{disclaimer}</Alert> : null}
      <Stack component="ol" spacing={1.5} sx={{ m: 0, pl: 3 }}>
        {steps.map((step) => (
          <li key={step.id}>
            <Typography sx={{ fontWeight: 600 }}>
              {step.label} · {labelOf(step.state === 'complete' ? 'COMPLETED' : step.state === 'blocked' ? 'EXPIRED' : step.state === 'current' ? 'PENDING' : 'NOT_STARTED')}
            </Typography>
            <Typography color="text.secondary">{step.detail}</Typography>
          </li>
        ))}
      </Stack>
      {recorded && acceptance ? (
        <FactList
          group="signature-evidence"
          figures={[
            { label: 'Signature provider', value: labelOf(acceptance.signatureProvider) },
            { label: 'Signature assurance', value: labelOf(acceptance.signatureAssurance) },
            { label: 'Signature reference', value: textOr(acceptance.signatureReference) },
            { label: 'Signed', value: formatWhen(acceptance.acceptedAt) },
            { label: 'Identity reference', value: textOr(acceptance.identityVerificationReference) },
            { label: 'KYC status', value: labelOf(acceptance.kycStatus) },
          ]}
        />
      ) : (
        <Alert severity="warning">The configured signature integration has not returned evidence for this agreement.</Alert>
      )}
    </OfferSection>
  )
}
