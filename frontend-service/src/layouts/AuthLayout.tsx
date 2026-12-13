import { Box, Typography } from '@mui/material'
import { Outlet } from 'react-router'
import { Brand } from '../components/common/Brand'

export function AuthLayout() {
  return (
    <Box sx={{ minHeight: '100%', display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1.05fr 0.95fr' } }}>
      <Box
        sx={{
          display: { xs: 'none', md: 'flex' },
          flexDirection: 'column',
          justifyContent: 'space-between',
          bgcolor: 'primary.main',
          color: 'primary.contrastText',
          p: 6,
        }}
      >
        <Brand light />
        <Box sx={{ maxWidth: 460 }}>
          <Typography variant="h1" component="p">
            Lending operations for the bank and its customers
          </Typography>
          <Typography sx={{ mt: 2, color: 'rgba(255,255,255,0.8)' }}>
            Staff and customers sign in separately. Loan figures on this platform come from the banking API.
          </Typography>
        </Box>
        <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.7)' }}>
          Authorised use only.
        </Typography>
      </Box>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', p: { xs: 2, sm: 4 } }}>
        <Box sx={{ width: '100%', maxWidth: 440 }}>
          <Box sx={{ display: { md: 'none' }, mb: 3 }}>
            <Brand />
          </Box>
          <Outlet />
        </Box>
      </Box>
    </Box>
  )
}
