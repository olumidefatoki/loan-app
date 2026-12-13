import { ThemeProvider } from '@mui/material'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import { theme } from '../../../theme/theme'
import { authValue } from '../../../tests/fixtures'
import { AuthStateProvider } from '../components/AuthStateProvider'
import { StaffMfaPage } from './StaffMfaPage'

describe('StaffMfaPage', () => {
  it('asks the officer to sign in again when the challenge is missing', () => {
    render(
      <ThemeProvider theme={theme}>
        <AuthStateProvider value={authValue()}>
          <MemoryRouter>
            <StaffMfaPage />
          </MemoryRouter>
        </AuthStateProvider>
      </ThemeProvider>,
    )
    expect(screen.getByRole('link', { name: 'Return to sign in' })).toBeInTheDocument()
  })

  it('rejects a code that is not 6 digits', async () => {
    const user = userEvent.setup()
    const verifyStaffMfa = vi.fn()
    render(
      <ThemeProvider theme={theme}>
        <AuthStateProvider value={authValue({ verifyStaffMfa })}>
          <MemoryRouter initialEntries={[{ pathname: '/staff/mfa', state: { mfaToken: 'mfa-token' } }]}>
            <StaffMfaPage />
          </MemoryRouter>
        </AuthStateProvider>
      </ThemeProvider>,
    )
    await user.type(screen.getByLabelText('Authentication code'), '123')
    await user.click(screen.getByRole('button', { name: 'Continue' }))
    expect(await screen.findByText('Enter the 6 digit authentication code')).toBeInTheDocument()
    expect(verifyStaffMfa).not.toHaveBeenCalled()
  })
})
