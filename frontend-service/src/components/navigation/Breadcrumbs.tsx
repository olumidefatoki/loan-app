import { Link as MuiLink, Breadcrumbs as MuiBreadcrumbs, Typography } from '@mui/material'
import { Link as RouterLink } from 'react-router'

export type Crumb = {
  label: string
  to?: string
}

type BreadcrumbsProps = {
  items: Crumb[]
}

export function Breadcrumbs({ items }: BreadcrumbsProps) {
  return (
    <MuiBreadcrumbs aria-label="Breadcrumb">
      {items.map((item, index) => {
        const last = index === items.length - 1
        if (!last && item.to) {
          return (
            <MuiLink key={item.label} component={RouterLink} to={item.to} underline="hover" color="inherit">
              {item.label}
            </MuiLink>
          )
        }
        return (
          <Typography key={item.label} color="text.primary">
            {item.label}
          </Typography>
        )
      })}
    </MuiBreadcrumbs>
  )
}
