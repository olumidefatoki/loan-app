import { Button, Stack } from '@mui/material'
import { NavLink } from 'react-router'
import { loanPath } from '../access'
import { useLoanWorkspace } from '../hooks/loan-context'

type Section = {
  suffix: string
  label: string
  end: boolean
}

function sectionsFor(canAudit: boolean): Section[] {
  const sections: Section[] = [
    { suffix: '', label: 'Account', end: true },
    { suffix: '/schedule', label: 'Schedule', end: false },
    { suffix: '/history', label: 'Repayments', end: false },
    { suffix: '/balance', label: 'Balance', end: false },
    { suffix: '/fees', label: 'Interest and fees', end: false },
    { suffix: '/statement', label: 'Statement', end: false },
    { suffix: '/settlement', label: 'Settlement', end: false },
    { suffix: '/repay', label: 'Record repayment', end: false },
    { suffix: '/closure', label: 'Closure', end: false },
    { suffix: '/restructuring', label: 'Restructuring', end: false },
  ]
  if (canAudit) {
    sections.push({ suffix: '/audit', label: 'Audit', end: false })
  }
  return sections
}

export function SectionNav() {
  const { account, portal, canAudit } = useLoanWorkspace()
  return (
    <Stack component="nav" aria-label="Loan account sections" direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap' }}>
      {sectionsFor(canAudit).map((section) => (
        <Button
          key={section.label}
          component={NavLink}
          to={loanPath(portal, account.id, section.suffix)}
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
