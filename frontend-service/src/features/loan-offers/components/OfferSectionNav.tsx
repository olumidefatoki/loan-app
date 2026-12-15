import { Button, Stack } from '@mui/material'
import { NavLink } from 'react-router'
import { offersHome } from '../access'
import { useOfferWorkspace } from '../hooks/offer-context'

type Section = {
  suffix: string
  label: string
  end: boolean
}

function sectionsFor(portal: 'STAFF' | 'CUSTOMER', canManage: boolean): Section[] {
  const sections: Section[] = [
    { suffix: '', label: 'Details', end: true },
    { suffix: '/summary', label: 'Summary', end: false },
    { suffix: '/schedule', label: 'Schedule', end: false },
    { suffix: '/fees', label: 'Fees', end: false },
    { suffix: '/agreement', label: 'Agreement', end: false },
  ]
  if (portal === 'CUSTOMER') {
    sections.push(
      { suffix: '/accept', label: 'Accept', end: false },
      { suffix: '/signature', label: 'Signature', end: false },
      { suffix: '/confirmation', label: 'Confirmation', end: false },
    )
  } else {
    sections.push({ suffix: '/signature', label: 'Signature', end: false })
  }
  sections.push({ suffix: '/expiry', label: 'Expiry', end: false }, { suffix: '/history', label: 'History', end: false })
  if (portal === 'STAFF' && canManage) {
    sections.push({ suffix: '/cancel', label: 'Cancel', end: false })
  }
  return sections
}

export function OfferSectionNav() {
  const { offer, portal, canManage } = useOfferWorkspace()
  const base = `${offersHome(portal)}/${offer.id}`
  return (
    <Stack component="nav" aria-label="Offer sections" direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap' }}>
      {sectionsFor(portal, canManage).map((section) => (
        <Button
          key={section.label}
          component={NavLink}
          to={`${base}${section.suffix}`}
          end={section.end}
          variant="outlined"
          sx={{
            '&.active': {
              bgcolor: 'secondary.main',
              color: 'secondary.contrastText',
              borderColor: 'secondary.main',
            },
          }}
        >
          {section.label}
        </Button>
      ))}
    </Stack>
  )
}
