import { Button, Stack, Typography } from '@mui/material'
import { Link as RouterLink, useLocation } from 'react-router'
import { offerPath } from '../access'
import { useOfferWorkspace } from '../hooks/offer-context'
import { acceptanceRecorded, signatureRecorded } from '../workflow'

const STEPS = [
  { suffix: '', label: 'View offer' },
  { suffix: '/summary', label: 'Financial breakdown' },
  { suffix: '/agreement', label: 'Loan agreement' },
  { suffix: '/accept', label: 'Accept terms' },
  { suffix: '/signature', label: 'Signature' },
  { suffix: '/confirmation', label: 'Confirmation' },
] as const

function currentIndex(pathname: string, base: string): number {
  const rest = pathname.startsWith(base) ? pathname.slice(base.length) : ''
  if (rest.startsWith('/confirmation')) {
    return 5
  }
  if (rest.startsWith('/signature')) {
    return 4
  }
  if (rest.startsWith('/accept')) {
    return 3
  }
  if (rest.startsWith('/agreement')) {
    return 2
  }
  if (rest.startsWith('/summary') || rest.startsWith('/fees') || rest.startsWith('/schedule')) {
    return 1
  }
  if (rest.length === 0) {
    return 0
  }
  return -1
}

export function JourneySteps() {
  const { offer, portal, agreement } = useOfferWorkspace()
  const { pathname } = useLocation()
  if (portal !== 'CUSTOMER' || !offer.id) {
    return null
  }
  const base = offerPath(portal, offer.id)
  const current = currentIndex(pathname, base)
  const accepted = acceptanceRecorded(offer)
  const signed = signatureRecorded(agreement?.acceptance)
  const complete = [true, Boolean(offer.terms), Boolean(agreement?.renderedText || agreement?.checksumSha256), accepted, signed, accepted]
  return (
    <Stack spacing={1}>
      <Typography variant="h3" component="h2">
        Acceptance journey
      </Typography>
      <Stack component="ol" aria-label="Offer acceptance" direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap', m: 0, p: 0, listStyle: 'none' }}>
        {STEPS.map((step, index) => (
          <li key={step.label}>
            <Button
              component={RouterLink}
              to={`${base}${step.suffix}`}
              variant={current === index ? 'contained' : 'outlined'}
              color={complete[index] && current !== index ? 'success' : 'primary'}
              aria-current={current === index ? 'step' : undefined}
            >
              {index + 1}. {step.label}
            </Button>
          </li>
        ))}
      </Stack>
    </Stack>
  )
}
