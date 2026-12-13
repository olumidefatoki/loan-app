import { ThemeProvider } from '@mui/material'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import { AuthStateProvider } from '../features/authentication/components/AuthStateProvider'
import type { AuthContextValue } from '../features/authentication/types/session'
import { theme } from '../theme/theme'
import { authValue, userFixture } from '../tests/fixtures'
import { AppRoutes } from './routes'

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
    unmount()

    renderAt('/staff/customers', value)
    expect(await screen.findByRole('heading', { name: 'You do not have access' })).toBeInTheDocument()
  })
})
