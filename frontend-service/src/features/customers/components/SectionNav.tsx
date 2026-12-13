import { Button, Stack } from '@mui/material'
import { NavLink } from 'react-router'

type Section = {
  label: string
  to: string
  end?: boolean
}

type SectionNavProps = {
  label: string
  sections: Section[]
}

export function SectionNav({ label, sections }: SectionNavProps) {
  return (
    <Stack component="nav" aria-label={label} direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap', mb: 3 }}>
      {sections.map((section) => (
        <Button
          key={section.to}
          component={NavLink}
          to={section.to}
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
