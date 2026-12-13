import { Button, Stack } from '@mui/material'
import { NavLink } from 'react-router'
import { useProductWorkspace } from '../hooks/product-context'

const SECTIONS = [
  { suffix: '', label: 'Details', end: true },
  { suffix: '/edit', label: 'Edit', end: false },
  { suffix: '/eligibility', label: 'Eligibility', end: false },
  { suffix: '/interest', label: 'Interest', end: false },
  { suffix: '/fees', label: 'Fees', end: false },
  { suffix: '/repayment', label: 'Repayment', end: false },
  { suffix: '/collateral', label: 'Collateral', end: false },
  { suffix: '/approval', label: 'Approval', end: false },
  { suffix: '/versions', label: 'Versions', end: false },
]

export function ProductSectionNav() {
  const { product } = useProductWorkspace()
  if (!product.id) {
    return null
  }
  const base = `/staff/loan-products/${product.id}`
  return (
    <Stack component="nav" aria-label="Loan product sections" direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap', mb: 3 }}>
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
