import { Box, useMediaQuery, useTheme } from '@mui/material'
import { useState } from 'react'
import { Outlet, useNavigate } from 'react-router'
import { ConfirmDialog } from '../components/feedback/ConfirmDialog'
import { visibleStaffNav } from '../config/navigation'
import { AppHeader } from '../components/navigation/AppHeader'
import { Sidebar } from '../components/navigation/Sidebar'
import { useAuth } from '../features/authentication/hooks/useAuth'

export function DashboardLayout() {
  const theme = useTheme()
  const mobile = useMediaQuery(theme.breakpoints.down('md'))
  const [open, setOpen] = useState(false)
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [loggingOut, setLoggingOut] = useState(false)
  const [confirmLogout, setConfirmLogout] = useState(false)

  if (!user) {
    return null
  }

  async function handleLogout() {
    setLoggingOut(true)
    try {
      await logout()
      navigate('/staff/login', { replace: true })
    } finally {
      setLoggingOut(false)
    }
  }

  return (
    <Box sx={{ display: 'flex', minHeight: '100%' }}>
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <Sidebar
        items={visibleStaffNav(user.permissions)}
        variant={mobile ? 'temporary' : 'permanent'}
        open={open}
        onClose={() => setOpen(false)}
      />
      <Box sx={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
        <AppHeader
          onMenu={() => setOpen(true)}
          user={user}
          profileTo="/staff/profile"
          onLogout={() => setConfirmLogout(true)}
          loggingOut={loggingOut}
        />
        <Box component="main" id="main" sx={{ p: { xs: 2, md: 3 }, flex: 1 }}>
          <Outlet />
        </Box>
      </Box>
      <ConfirmDialog
        open={confirmLogout}
        title="Sign out"
        description="This revokes the current session and its refresh tokens."
        confirmLabel="Sign out"
        loading={loggingOut}
        onClose={() => setConfirmLogout(false)}
        onConfirm={() => {
          void handleLogout()
        }}
      />
    </Box>
  )
}
