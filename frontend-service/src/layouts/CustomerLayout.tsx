import { BottomNavigation, BottomNavigationAction, Box, Paper, Stack } from '@mui/material'
import { useState } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router'
import { customerNav } from '../config/navigation'
import { Brand } from '../components/common/Brand'
import { ConfirmDialog } from '../components/feedback/ConfirmDialog'
import { AppHeader } from '../components/navigation/AppHeader'
import { useAuth } from '../features/authentication/hooks/useAuth'

export function CustomerLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [loggingOut, setLoggingOut] = useState(false)
  const [confirmLogout, setConfirmLogout] = useState(false)
  const current = customerNav.find((item) =>
    item.to === '/customer' ? location.pathname === '/customer' : location.pathname.startsWith(item.to),
  )

  if (!user) {
    return null
  }

  async function handleLogout() {
    setLoggingOut(true)
    try {
      await logout()
      navigate('/customer/login', { replace: true })
    } finally {
      setLoggingOut(false)
    }
  }

  return (
    <Box sx={{ minHeight: '100%', display: 'flex', flexDirection: 'column', pb: { xs: 8, md: 0 } }}>
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <AppHeader
        user={user}
        profileTo="/customer/profile"
        onLogout={() => setConfirmLogout(true)}
        loggingOut={loggingOut}
      />
      <Stack
        component="nav"
        aria-label="Customer"
        direction="row"
        spacing={1}
        sx={{ display: { xs: 'none', md: 'flex' }, px: 3, py: 1.5, borderBottom: '1px solid', borderColor: 'divider' }}
      >
        <Box sx={{ mr: 2 }}>
          <Brand />
        </Box>
        {customerNav.map((item) => {
          const selected = current?.id === item.id
          return (
            <Box
              key={item.id}
              component="a"
              href={item.to}
              onClick={(event) => {
                event.preventDefault()
                navigate(item.to)
              }}
              aria-current={selected ? 'page' : undefined}
              sx={{
                px: 1.5,
                py: 1,
                borderRadius: 2,
                textDecoration: 'none',
                color: selected ? 'primary.contrastText' : 'text.primary',
                bgcolor: selected ? 'primary.main' : 'transparent',
                fontWeight: 600,
              }}
            >
              {item.label}
            </Box>
          )
        })}
      </Stack>
      <Box component="main" id="main" sx={{ p: { xs: 2, md: 3 }, flex: 1 }}>
        <Outlet />
      </Box>
      <Paper
        component="nav"
        aria-label="Customer"
        elevation={3}
        sx={{ display: { md: 'none' }, position: 'fixed', bottom: 0, left: 0, right: 0 }}
      >
        <BottomNavigation
          showLabels
          value={current?.id ?? 'home'}
          onChange={(_event, value: string) => {
            const item = customerNav.find((entry) => entry.id === value)
            if (item) {
              navigate(item.to)
            }
          }}
        >
          {customerNav.map((item) => {
            const Icon = item.icon
            return <BottomNavigationAction key={item.id} label={item.label} value={item.id} icon={<Icon />} />
          })}
        </BottomNavigation>
      </Paper>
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
