import { ThemeProvider } from '@mui/material'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { theme } from '../../../theme/theme'
import { authValue, userFixture } from '../../../tests/fixtures'
import { listUsers } from '../../../services/userAdminService'
import { AuthStateProvider } from '../components/AuthStateProvider'
import { UsersPage } from './UsersPage'

vi.mock('../../../services/userAdminService', () => ({
  listUsers: vi.fn(),
}))

const listUsersMock = vi.mocked(listUsers)

describe('UsersPage', () => {
  beforeEach(() => {
    listUsersMock.mockReset()
  })

  it('hides administration of the signed-in account and masks contact details', async () => {
    const self = userFixture()
    const other = userFixture({
      id: '22222222-2222-4222-8222-222222222222',
      fullName: 'Chioma Adeyemi',
      email: 'chioma.adeyemi@example.com',
      phoneNumber: '+2348098765432',
    })
    listUsersMock.mockResolvedValue({ items: [self, other], page: 0, size: 20, total: 2 })
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
      <QueryClientProvider client={client}>
        <ThemeProvider theme={theme}>
          <AuthStateProvider value={authValue({ status: 'authenticated', user: self })}>
            <MemoryRouter>
              <UsersPage />
            </MemoryRouter>
          </AuthStateProvider>
        </ThemeProvider>
      </QueryClientProvider>,
    )

    expect(await screen.findByText('Your account')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Edit Ada Okonkwo' })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Edit Chioma Adeyemi' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Sessions for Ada Okonkwo' })).toBeInTheDocument()
    expect(screen.queryByText('ada.okonkwo@example.com')).not.toBeInTheDocument()
    expect(screen.queryByText('chioma.adeyemi@example.com')).not.toBeInTheDocument()
  })
})
