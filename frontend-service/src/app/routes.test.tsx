import { ThemeProvider } from '@mui/material'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, type RouteObject } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import { AuthStateProvider } from '../features/authentication/components/AuthStateProvider'
import type { AuthContextValue } from '../features/authentication/types/session'
import { clearSession, setSession } from '../store/sessionStore'
import { theme } from '../theme/theme'
import { authValue, userFixture } from '../tests/fixtures'
import { AppRoutes } from './routes'
import { appRoutes } from './routeTable'

function renderAt(path: string, value: AuthContextValue) {
  return render(
    <ThemeProvider theme={theme}>
      <AuthStateProvider value={value}>
        <MemoryRouter initialEntries={[path]}>
          <AppRoutes />
        </MemoryRouter>
      </AuthStateProvider>
    </ThemeProvider>,
  )
}

describe('route protection', () => {
  it('sends an anonymous visitor to staff sign in', async () => {
    renderAt('/staff/customers', authValue())
    expect(await screen.findByRole('heading', { name: 'Staff sign in' })).toBeInTheDocument()
  })

  it('sends a customer away from the staff application', async () => {
    renderAt(
      '/staff',
      authValue({
        status: 'authenticated',
        user: userFixture({ principalType: 'CUSTOMER', roles: ['CUSTOMER'], permissions: [], fullName: 'Chioma Adeyemi' }),
      }),
    )
    expect(await screen.findByRole('heading', { name: 'Hello, Chioma Adeyemi' })).toBeInTheDocument()
  })

  it('shows a module only when the staff member has that permission', async () => {
    renderAt('/staff', authValue({ status: 'authenticated', user: userFixture({ permissions: ['CUSTOMER_VIEW'] }) }))
    expect(await screen.findAllByRole('link', { name: 'Customers' })).not.toHaveLength(0)
  })

  it('hides a module and blocks its route without the permission', async () => {
    const value = authValue({ status: 'authenticated', user: userFixture({ permissions: [] }) })
    const { unmount } = renderAt('/staff', value)
    expect(screen.queryByRole('link', { name: 'Customers' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Users' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Roles' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Complaints' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Core banking' })).not.toBeInTheDocument()
    unmount()

    renderAt('/staff/customers', value)
    expect(await screen.findByRole('heading', { name: 'You do not have access' })).toBeInTheDocument()
  })

  it('shows user administration with permission and blocks it without permission', async () => {
    const allowed = authValue({ status: 'authenticated', user: userFixture({ permissions: ['USER_MANAGE'] }) })
    const { unmount } = renderAt('/staff', allowed)
    expect(await screen.findAllByRole('link', { name: 'Users' })).not.toHaveLength(0)
    expect(screen.queryByRole('link', { name: 'Roles' })).not.toBeInTheDocument()
    unmount()

    renderAt('/staff/users', authValue({ status: 'authenticated', user: userFixture({ permissions: [] }) }))
    expect(await screen.findByRole('heading', { name: 'You do not have access' })).toBeInTheDocument()
  })

  it('asks for confirmation before signing out', async () => {
    const user = userEvent.setup()
    const logout = vi.fn()
    renderAt('/staff', authValue({ status: 'authenticated', user: userFixture({ permissions: [] }), logout }))
    await user.click(screen.getByRole('button', { name: 'Sign out' }))
    expect(logout).not.toHaveBeenCalled()
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Sign out' }))
    expect(logout).toHaveBeenCalledOnce()
  })

  it('opens the session expired page after the refresh session ends', async () => {
    setSession({
      accessToken: 'access-token',
      refreshToken: 'refresh-token',
      expiresInSeconds: 60,
      sessionId: '11111111-1111-4111-8111-111111111111',
      principalType: 'STAFF',
    })
    clearSession('expired')
    renderAt('/staff', authValue())
    expect(await screen.findByRole('heading', { name: 'Session expired' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Staff sign in' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Customer sign in' })).not.toBeInTheDocument()
  })

  it('shows the not found page for an unknown address', async () => {
    renderAt('/not-a-lending-page', authValue())
    expect(await screen.findByRole('heading', { name: 'Page not found' })).toBeInTheDocument()
  })

  it('blocks complaints and core banking when the address is opened directly', async () => {
    const value = authValue({ status: 'authenticated', user: userFixture({ permissions: ['CUSTOMER_VIEW'] }) })
    const { unmount } = renderAt('/staff/complaints', value)
    expect(await screen.findByRole('heading', { name: 'You do not have access' })).toBeInTheDocument()
    unmount()
    renderAt('/staff/core-banking', value)
    expect(await screen.findByRole('heading', { name: 'You do not have access' })).toBeInTheDocument()
  })

  it('registers each path once within its parent', () => {
    const problems: string[] = []
    collectDuplicatePaths(appRoutes, '', problems)
    expect(problems).toEqual([])
  })
})

function collectDuplicatePaths(routes: RouteObject[] | undefined, trail: string, problems: string[]) {
  if (!routes) {
    return
  }
  const counts = new Map<string, number>()
  for (const route of routes) {
    if (route.path) {
      counts.set(route.path, (counts.get(route.path) ?? 0) + 1)
    }
  }
  for (const [path, count] of counts) {
    if (count > 1) {
      problems.push(`${trail || '/'} duplicates ${path} (${count})`)
    }
  }
  for (const route of routes) {
    const next = route.path ? `${trail}/${route.path}`.replace(/\/{2,}/g, '/') : trail
    collectDuplicatePaths(route.children, next, problems)
  }
}
