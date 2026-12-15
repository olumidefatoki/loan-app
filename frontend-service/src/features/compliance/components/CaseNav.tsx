import { Button, Stack } from '@mui/material'
import { NavLink } from 'react-router'
import { casePath } from '../access'
import { useComplianceCase } from '../hooks/case-context'

const SECTIONS = [
  { suffix: '', label: 'Case', end: true },
  { suffix: '/notes', label: 'Investigation notes', end: false },
  { suffix: '/review', label: 'Review', end: false },
  { suffix: '/escalation', label: 'Escalation', end: false },
  { suffix: '/resolution', label: 'Resolution', end: false },
  { suffix: '/risk', label: 'Risk profile', end: false },
  { suffix: '/activity', label: 'Activity', end: false },
] as const

export function CaseNav() {
  const { caseId } = useComplianceCase()
  return (
    <Stack component="nav" aria-label="Compliance case sections" direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap' }}>
      {SECTIONS.map((section) => (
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
