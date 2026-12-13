import { ThemeProvider } from '@mui/material'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import { ApiRequestError } from '../../../services/apiError'
import { theme } from '../../../theme/theme'
import { authValue } from '../../../tests/fixtures'
import { AuthStateProvider } from '../components/AuthStateProvider'
import { VerifyOtpPage } from './VerifyOtpPage'

describe('VerifyOtpPage', () => {
  it('shows an expired code message from the API', async () => {
    const user = userEvent.setup()
    const verifyOtp = vi.fn().mockRejectedValue(new ApiRequestError('The code has expired', 400, 'OTP_EXPIRED', []))
    render(
      <ThemeProvider theme={theme}>
        <AuthStateProvider value={authValue({ verifyOtp })}>
          <MemoryRouter>
            <VerifyOtpPage />
          </MemoryRouter>
        </AuthStateProvider>
      </ThemeProvider>,
    )
    await user.type(screen.getByLabelText('Email or phone number'), 'ada@example.com')
    await user.type(screen.getByLabelText('Verification code'), '123456')
    await user.click(screen.getByRole('button', { name: 'Verify' }))
    expect(await screen.findByText('The code has expired')).toBeInTheDocument()
    expect(screen.getByText(/cannot request another one/)).toBeInTheDocument()
  })
})
