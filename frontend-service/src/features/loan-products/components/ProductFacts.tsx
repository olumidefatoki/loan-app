import { Box, Typography } from '@mui/material'
import type { Fact } from '../display'

type ProductFactsProps = {
  facts: Fact[]
  group: string
}

function slug(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

export function ProductFacts({ facts, group }: ProductFactsProps) {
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
      {facts.map((fact) => {
        const id = `${slug(group)}-${slug(fact.label)}`
        return (
          <Box key={id} sx={{ display: 'contents' }}>
            <Typography component="dt" id={id} color="text.secondary">
              {fact.label}
            </Typography>
            <Typography component="dd" aria-labelledby={id} sx={{ m: 0, fontWeight: 600 }}>
              {fact.value}
            </Typography>
          </Box>
        )
      })}
    </Box>
  )
}
