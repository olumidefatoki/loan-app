import { Box, Typography } from '@mui/material'
import type { Figure } from '../display'

type MetricListProps = {
  figures: Figure[]
  group: string
}

function slug(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

export function MetricList({ figures, group }: MetricListProps) {
  return (
    <Box
      component="dl"
      sx={{
        m: 0,
        display: 'grid',
        gridTemplateColumns: { xs: '1fr', md: 'minmax(180px, 280px) 1fr' },
        columnGap: 2,
        rowGap: 1.25,
      }}
    >
      {figures.map((figure) => {
        const id = `${slug(group)}-${slug(figure.label)}`
        return (
          <Box key={id} sx={{ display: 'contents' }}>
            <Typography component="dt" id={id} color="text.secondary">
              {figure.label}
            </Typography>
            <Typography component="dd" aria-labelledby={id} sx={{ m: 0, fontWeight: 600 }}>
              {figure.value}
            </Typography>
          </Box>
        )
      })}
    </Box>
  )
}
