import { Button, Stack } from '@mui/material'
import { NavLink } from 'react-router'
import { restructuringPath } from '../access'
import { useRestructuringWorkspace } from '../hooks/restructuring-context'

const SECTIONS = [
  { suffix: '', label: 'Loan position', end: true },
  { suffix: '/request', label: 'Request', end: false },
  { suffix: '/assessment', label: 'Assessment', end: false },
  { suffix: '/approval', label: 'Approval', end: false },
  { suffix: '/schedule', label: 'Revised schedule', end: false },
  { suffix: '/history', label: 'History', end: false },
]

export function RestructuringNav() {
  const { loanId } = useRestructuringWorkspace()
  return (
    <Stack component="nav" aria-label="Restructuring sections" direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap' }}>
      {SECTIONS.map((section) => (
        <Button
          key={section.label}
          component={NavLink}
          to={restructuringPath(loanId, section.suffix)}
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
