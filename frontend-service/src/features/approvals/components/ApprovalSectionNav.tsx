import { Button, Stack } from '@mui/material'
import { NavLink } from 'react-router'
import { useApprovalWorkspace } from '../hooks/approval-context'

const SECTIONS = [
  { suffix: '', label: 'Details', end: true },
  { suffix: '/credit', label: 'Credit', end: false },
  { suffix: '/collateral', label: 'Collateral', end: false },
  { suffix: '/history', label: 'History', end: false },
  { suffix: '/decision', label: 'Decision', end: false },
  { suffix: '/delegate', label: 'Delegation', end: false },
  { suffix: '/escalation', label: 'Escalation', end: false },
  { suffix: '/audit', label: 'Audit', end: false },
]

export function ApprovalSectionNav() {
  const { approval } = useApprovalWorkspace()
  const base = `/staff/approvals/${approval.id}`
  return (
    <Stack component="nav" aria-label="Approval sections" direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap', mb: 3 }}>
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
