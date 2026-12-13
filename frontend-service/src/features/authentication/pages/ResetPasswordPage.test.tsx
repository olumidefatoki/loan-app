import { ThemeProvider } from '@mui/material'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import { ApiRequestError } from '../../../services/apiError'
import { theme } from '../../../theme/theme'
import { authValue } from '../../../tests/fixtures'
import { AuthStateProvider } from '../components/AuthStateProvider'
import { ResetPasswordPage } from './ResetPasswordPage'

describe('ResetPasswordPage', () => {
  it('counts down only when the resend response includes a retry delay', async () => {
    const user = userEvent.setup()
    const forgotPassword = vi
      .fn()
      .mockRejectedValue(new ApiRequestError('Too many attempts. Try again later', 429, 'RATE_LIMITED', [], undefined, undefined, 30))
    render(
      <ThemeProvider theme={theme}>
        <AuthStateProvider value={authValue({ forgotPassword, resetPassword: vi.fn(), discardLocalSession: vi.fn() })}>
          <MemoryRouter initialEntries={[{ pathname: '/customer/reset-password', state: { identifier: 'ada@example.com' } }]}>
            <ResetPasswordPage />
          </MemoryRouter>
        </AuthStateProvider>
      </ThemeProvider>,
    )
    await user.click(screen.getByRole('button', { name: 'Resend code' }))
    expect(await screen.findByRole('button', { name: 'Resend code in 30s' })).toBeDisabled()
    expect(forgotPassword).toHaveBeenCalledWith('ada@example.com')
  })

  it('shows an expired reset code from the API', async () => {
    const user = userEvent.setup()
    const resetPassword = vi.fn().mockRejectedValue(new ApiRequestError('The code has expired', 400, 'OTP_EXPIRED', []))
    render(
      <ThemeProvider theme={theme}>
        <AuthStateProvider value={authValue({ resetPassword, forgotPassword: vi.fn(), discardLocalSession: vi.fn() })}>
          <MemoryRouter initialEntries={[{ pathname: '/customer/reset-password', state: { identifier: 'ada@example.com' } }]}>
            <ResetPasswordPage />
          </MemoryRouter>
        </AuthStateProvider>
      </ThemeProvider>,
    )
    await user.type(screen.getByLabelText('Reset code'), '123456')
    await user.type(screen.getByLabelText('New password'), 'Correct-horse-1')
    await user.type(screen.getByLabelText('Confirm password'), 'Correct-horse-1')
    await user.click(screen.getByRole('button', { name: 'Reset password' }))
    expect(await screen.findByText('The code has expired')).toBeInTheDocument()
  })
})
