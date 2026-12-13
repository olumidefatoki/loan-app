import LogoutOutlinedIcon from '@mui/icons-material/LogoutOutlined'
import MenuIcon from '@mui/icons-material/Menu'
import { AppBar, Box, IconButton, Stack, Toolbar, Typography } from '@mui/material'
import { Link as RouterLink } from 'react-router'
import type { UserResponse } from '../../types/auth'

type AppHeaderProps = {
  onMenu?: () => void
  user: UserResponse
  profileTo: string
  onLogout: () => void
  loggingOut?: boolean
}

export function AppHeader({ onMenu, user, profileTo, onLogout, loggingOut = false }: AppHeaderProps) {
  const name = user.fullName || user.businessName || 'Signed in'
  const branchLabel =
    user.branchIds.length > 0
      ? `${user.branchIds.length} assigned ${user.branchIds.length === 1 ? 'branch' : 'branches'}`
      : 'Branch scope is applied by the server'
  return (
    <AppBar position="sticky" sx={{ borderBottom: '1px solid', borderColor: 'divider', bgcolor: 'background.paper' }}>
      <Toolbar sx={{ gap: 1 }}>
        {onMenu ? (
          <IconButton edge="start" aria-label="Open navigation" onClick={onMenu} sx={{ display: { md: 'none' } }}>
            <MenuIcon />
          </IconButton>
        ) : null}
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography noWrap sx={{ fontWeight: 600 }}>
            {name}
          </Typography>
          {user.principalType === 'STAFF' ? (
            <Typography variant="caption" color="text.secondary" noWrap>
              {branchLabel}
            </Typography>
          ) : null}
        </Box>
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
          <Typography
            component={RouterLink}
            to={profileTo}
            color="inherit"
            sx={{ textDecoration: 'none', fontWeight: 600, display: { xs: 'none', sm: 'inline' } }}
          >
            Profile
          </Typography>
          <IconButton aria-label="Sign out" onClick={onLogout} disabled={loggingOut}>
            <LogoutOutlinedIcon />
          </IconButton>
        </Stack>
      </Toolbar>
    </AppBar>
  )
}
