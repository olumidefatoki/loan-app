import { ThemeProvider } from '@mui/material'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { theme } from '../../../theme/theme'
import { searchCustomers } from '../services/customerApi'
import type { CustomerSummary } from '../types'
import { CustomerListPage } from './CustomerListPage'

vi.mock('../services/customerApi', () => ({
  searchCustomers: vi.fn(),
}))

const searchCustomersMock = vi.mocked(searchCustomers)

const customer: CustomerSummary = {
  id: '11111111-1111-4111-8111-111111111111',
  customerReference: 'CUS0001',
  customerType: 'INDIVIDUAL',
  status: 'PENDING',
  category: 'RETAIL',
  displayName: 'Ada Okonkwo',
  email: 'ada.okonkwo@example.com',
  phoneNumber: '+2348012345678',
  branchId: null,
  kycStatus: 'NOT_STARTED',
  riskClassification: null,
  blacklisted: false,
  complianceHold: false,
}

describe('CustomerListPage', () => {
  beforeEach(() => {
    searchCustomersMock.mockReset()
  })

  it('masks contact details and does not list identity numbers', async () => {
    searchCustomersMock.mockResolvedValue({ items: [customer], page: 0, size: 20, total: 1 })
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
      <QueryClientProvider client={client}>
        <ThemeProvider theme={theme}>
          <MemoryRouter>
            <CustomerListPage />
          </MemoryRouter>
        </ThemeProvider>
      </QueryClientProvider>,
    )

    expect(await screen.findByText('Ada Okonkwo')).toBeInTheDocument()
    expect(screen.queryByText('ada.okonkwo@example.com')).not.toBeInTheDocument()
    expect(screen.queryByText('+2348012345678')).not.toBeInTheDocument()
    expect(screen.getByRole('columnheader', { name: 'Contact' })).toBeInTheDocument()
    expect(screen.queryByRole('columnheader', { name: 'BVN' })).not.toBeInTheDocument()
    expect(screen.queryByRole('columnheader', { name: 'NIN' })).not.toBeInTheDocument()
  })
})
