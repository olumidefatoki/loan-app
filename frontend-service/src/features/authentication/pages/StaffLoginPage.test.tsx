import { ThemeProvider } from '@mui/material'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import { ApiRequestError } from '../../../services/apiError'
import { theme } from '../../../theme/theme'
import { authValue } from '../../../tests/fixtures'
import { AuthStateProvider } from '../components/AuthStateProvider'
import { StaffLoginPage } from './StaffLoginPage'

function renderLogin(loginStaff = vi.fn()) {
  render(
    <ThemeProvider theme={theme}>
      <AuthStateProvider value={authValue({ loginStaff })}>
        <MemoryRouter>
          <StaffLoginPage />
        </MemoryRouter>
      </AuthStateProvider>
    </ThemeProvider>,
  )
  return loginStaff
}

describe('StaffLoginPage', () => {
  it('shows a field error and does not submit an empty password', async () => {
    const user = userEvent.setup()
    const loginStaff = renderLogin()
    await user.type(screen.getByLabelText('Email or phone number'), 'ada@example.com')
    await user.click(screen.getByRole('button', { name: 'Sign in' }))
    expect(await screen.findByText('Enter your password')).toBeInTheDocument()
    expect(loginStaff).not.toHaveBeenCalled()
  })

  it('keeps the identifier when the API rejects the password', async () => {
    const user = userEvent.setup()
    const loginStaff = vi.fn().mockRejectedValue(
      new ApiRequestError('Request validation failed', 400, 'VALIDATION_ERROR', [
        { field: 'password', message: 'Password must contain a symbol' },
      ]),
    )
    renderLogin(loginStaff)
    await user.type(screen.getByLabelText('Email or phone number'), 'ada@example.com')
    await user.type(screen.getByLabelText('Password'), 'Secretword12!')
    await user.click(screen.getByRole('button', { name: 'Sign in' }))
    expect(await screen.findByText('Password must contain a symbol')).toBeInTheDocument()
    expect(screen.getByLabelText('Email or phone number')).toHaveValue('ada@example.com')
  })

  it('can reveal the password without submitting it', async () => {
    const user = userEvent.setup()
    renderLogin()
    const password = screen.getByLabelText('Password')
    expect(password).toHaveAttribute('type', 'password')
    await user.click(screen.getByRole('button', { name: 'Show Password' }))
    expect(password).toHaveAttribute('type', 'text')
  })
})
