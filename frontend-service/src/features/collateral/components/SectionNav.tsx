import { Button, Stack } from '@mui/material'
import { NavLink } from 'react-router'

type Section = {
  suffix: string
  label: string
  end: boolean
}

type SectionNavProps = {
  label: string
  base: string
  sections: readonly Section[]
}

export function SectionNav({ label, base, sections }: SectionNavProps) {
  return (
    <Stack component="nav" aria-label={label} direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap', mb: 3 }}>
      {sections.map((section) => (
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

export const COLLATERAL_SECTIONS = [
  { suffix: '', label: 'Details', end: true },
  { suffix: '/valuation', label: 'Valuation', end: false },
  { suffix: '/verification', label: 'Verification', end: false },
  { suffix: '/documents', label: 'Documents', end: false },
  { suffix: '/allocation', label: 'Allocation', end: false },
  { suffix: '/release', label: 'Release', end: false },
  { suffix: '/history', label: 'History', end: false },
] as const

export const GUARANTOR_SECTIONS = [
  { suffix: '', label: 'Details', end: true },
  { suffix: '/verification', label: 'Verification', end: false },
  { suffix: '/consent', label: 'Consent', end: false },
  { suffix: '/documents', label: 'Documents', end: false },
  { suffix: '/history', label: 'History', end: false },
] as const
