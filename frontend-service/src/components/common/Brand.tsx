import { Box, Stack, Typography } from '@mui/material'

type BrandProps = {
  light?: boolean
}

export function Brand({ light = false }: BrandProps) {
  return (
    <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center', color: light ? 'common.white' : 'primary.main' }}>
      <Box
        component="svg"
        viewBox="0 0 32 32"
        aria-hidden
        sx={{ width: 32, height: 32, display: 'block' }}
      >
        <path d="M6 24V11L16 6l10 5v13" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
        <path d="M12 24v-7h8v7" fill="none" stroke={light ? '#5EEAD4' : '#0F766E'} strokeWidth="1.8" strokeLinejoin="round" />
      </Box>
      <Box>
        <Typography variant="subtitle1" sx={{ fontWeight: 700, lineHeight: 1.1, color: 'inherit' }}>
          MFB Lending
        </Typography>
        <Typography variant="caption" sx={{ color: light ? 'rgba(255,255,255,0.72)' : 'text.secondary' }}>
          Microfinance bank
        </Typography>
      </Box>
    </Stack>
  )
}
