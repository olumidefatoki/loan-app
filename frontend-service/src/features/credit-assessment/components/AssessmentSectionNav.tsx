import { Button, Stack } from '@mui/material'
import { NavLink } from 'react-router'
import { useAssessmentWorkspace } from '../hooks/assessment-context'

const SECTIONS = [
  { suffix: '', label: 'Application', end: true },
  { suffix: '/profile', label: 'Customer profile', end: false },
  { suffix: '/income', label: 'Income and expenditure', end: false },
  { suffix: '/dti', label: 'Debt-to-income', end: false },
  { suffix: '/sme', label: 'SME financials', end: false },
  { suffix: '/dscr', label: 'DSCR', end: false },
  { suffix: '/bureau', label: 'Bureau', end: false },
  { suffix: '/scoring', label: 'Scoring', end: false },
  { suffix: '/risk', label: 'Risk', end: false },
  { suffix: '/recommendations', label: 'Recommendations', end: false },
  { suffix: '/history', label: 'History', end: false },
  { suffix: '/decision', label: 'Decision', end: false },
]

export function AssessmentSectionNav() {
  const { assessment } = useAssessmentWorkspace()
  if (!assessment.id) {
    return null
  }
  const base = `/staff/credit/assessments/${assessment.id}`
  return (
    <Stack
      component="nav"
      aria-label="Assessment sections"
      direction="row"
      spacing={1}
      useFlexGap
      sx={{ flexWrap: 'wrap', mb: 3 }}
    >
      {SECTIONS.map((section) => (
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
