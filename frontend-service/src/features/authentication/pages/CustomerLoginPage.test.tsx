import { ThemeProvider } from '@mui/material'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import { ApiRequestError } from '../../../services/apiError'
import { theme } from '../../../theme/theme'
import { authValue } from '../../../tests/fixtures'
import { AuthStateProvider } from '../components/AuthStateProvider'
import { CustomerLoginPage } from './CustomerLoginPage'

describe('CustomerLoginPage', () => {
  it('shows the locked-account message from the API', async () => {
    const user = userEvent.setup()
    const loginCustomer = vi.fn().mockRejectedValue(new ApiRequestError('This account is locked', 423, 'ACCOUNT_LOCKED', []))
    render(
      <ThemeProvider theme={theme}>
        <AuthStateProvider value={authValue({ loginCustomer })}>
          <MemoryRouter>
            <CustomerLoginPage />
          </MemoryRouter>
        </AuthStateProvider>
      </ThemeProvider>,
    )
    await user.type(screen.getByLabelText('Email or phone number'), 'ada@example.com')
    await user.type(screen.getByLabelText('Password'), 'Correct-horse-1')
    await user.click(screen.getByRole('button', { name: 'Sign in' }))
    expect(await screen.findByText('This account is locked')).toBeInTheDocument()
  })
})
