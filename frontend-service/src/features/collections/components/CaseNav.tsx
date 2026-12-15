import { Button, Stack } from '@mui/material'
import { NavLink } from 'react-router'
import { casePath } from '../access'
import { useCaseWorkspace } from '../hooks/case-context'

type Section = {
  suffix: string
  label: string
  end: boolean
  manageOnly?: boolean
}

const SECTIONS: Section[] = [
  { suffix: '', label: 'Case', end: true },
  { suffix: '/contacts', label: 'Contact history', end: false },
  { suffix: '/assign', label: 'Assignment', end: false },
  { suffix: '/promises', label: 'Promises', end: true },
  { suffix: '/promises/new', label: 'Register promise', end: false, manageOnly: true },
  { suffix: '/activities', label: 'Activity', end: false },
  { suffix: '/reminders', label: 'Reminders', end: false },
]

export function CaseNav() {
  const { caseId, canManage, closed } = useCaseWorkspace()
  const sections = SECTIONS.filter((section) => !section.manageOnly || (canManage && !closed))
  return (
    <Stack component="nav" aria-label="Collection case sections" direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap' }}>
      {sections.map((section) => (
        <Button
          key={section.label}
          component={NavLink}
          to={casePath(caseId, section.suffix)}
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
