import { ThemeProvider } from '@mui/material'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactNode } from 'react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { theme } from '../../../theme/theme'
import { formatMoney } from '../../../utils/money'
import { authValue, userFixture } from '../../../tests/fixtures'
import { AuthStateProvider } from '../../authentication/components/AuthStateProvider'
import { ProductWorkspaceContext, type ProductWorkspaceValue } from '../hooks/product-context'
import { ProductApprovalPage } from './ProductApprovalPage'
import { ProductListPage } from './ProductListPage'
import { ProductVersionPage } from './ProductVersionsPage'
import type { LoanProduct, LoanProductVersion } from '../types'

vi.mock('../services', () => ({
  listLoanProducts: vi.fn(),
  approveLoanProduct: vi.fn(),
  submitLoanProduct: vi.fn(),
  updateLoanProduct: vi.fn(),
  activateLoanProduct: vi.fn(),
  suspendLoanProduct: vi.fn(),
  deactivateLoanProduct: vi.fn(),
}))

import { approveLoanProduct, listLoanProducts } from '../services'

const listLoanProductsMock = vi.mocked(listLoanProducts)
const approveLoanProductMock = vi.mocked(approveLoanProduct)

const PRODUCT_ID = '11111111-1111-4111-8111-111111111111'
const VERSION_ID = '22222222-2222-4222-8222-222222222222'
const MAKER_ID = '44444444-4444-4444-8444-444444444444'
const CHECKER_ID = '55555555-5555-4555-8555-555555555555'

function version(): LoanProductVersion {
  return {
    id: VERSION_ID,
    versionNumber: 3,
    status: 'SUPERSEDED',
    productName: 'Salary advance',
    currencyCode: 'NGN',
    maximumAmount: '9007199254740993.25',
    interestRate: '15.2500',
    minimumAmount: '1500.50',
    submittedBy: MAKER_ID,
  }
}

function pendingVersion(): LoanProductVersion {
  return { ...version(), status: 'PENDING_APPROVAL', versionNumber: 4 }
}

function workspace(overrides: Partial<ProductWorkspaceValue> = {}): ProductWorkspaceValue {
  const current = pendingVersion()
  const product: LoanProduct = {
    id: PRODUCT_ID,
    productCode: 'SALARY_ADVANCE',
    category: 'PERSONAL',
    status: 'PENDING_APPROVAL',
    currentVersion: current,
  }
  return {
    product,
    versions: [version(), current],
    actorId: CHECKER_ID,
    canManage: false,
    canApprove: true,
    editTarget: { mode: 'locked', reason: 'Only the officer who submitted this version can change it while it awaits approval.' },
    refresh: vi.fn(),
    ...overrides,
  }
}

function renderWith(children: ReactNode, permissions: string[] = ['LOAN_PRODUCT_VIEW']) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <ThemeProvider theme={theme}>
        <AuthStateProvider value={authValue({ status: 'authenticated', user: userFixture({ permissions }) })}>
          {children}
        </AuthStateProvider>
      </ThemeProvider>
    </QueryClientProvider>,
  )
}

describe('loan product screens', () => {
  beforeEach(() => {
    listLoanProductsMock.mockReset()
    approveLoanProductMock.mockReset()
  })

  it('formats catalogue amounts with the decimal string', async () => {
    listLoanProductsMock.mockResolvedValue({
      items: [
        {
          id: PRODUCT_ID,
          productCode: 'SALARY_ADVANCE',
          productName: 'Salary advance',
          status: 'ACTIVE',
          currencyCode: 'NGN',
          minimumAmount: '1500.50',
          maximumAmount: '9007199254740993.25',
          interestRate: '15.2500',
        },
      ],
      page: 0,
      size: 20,
      total: 1,
    })
    renderWith(<MemoryRouter><ProductListPage /></MemoryRouter>)
    expect(await screen.findByText(formatMoney('1500.50', 'NGN'))).toBeInTheDocument()
    expect(screen.getByText(formatMoney('9007199254740993.25', 'NGN'))).toBeInTheDocument()
    expect(screen.getByText('15.2500%')).toBeInTheDocument()
  })

  it('shows a superseded version without a save action', () => {
    renderWith(
      <ProductWorkspaceContext.Provider value={workspace({ product: { ...workspace().product, status: 'ACTIVE' }, versions: [version()] })}>
        <MemoryRouter initialEntries={[`/staff/loan-products/${PRODUCT_ID}/versions/${VERSION_ID}`]}>
          <Routes>
            <Route path="/staff/loan-products/:productId/versions/:versionId" element={<ProductVersionPage />} />
          </Routes>
        </MemoryRouter>
      </ProductWorkspaceContext.Provider>,
    )
    expect(screen.getByText(/Loans booked on it keep these terms/)).toBeInTheDocument()
    expect(screen.getByText(formatMoney('9007199254740993.25', 'NGN'))).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /save/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /open new version/i })).not.toBeInTheDocument()
  })

  it('hides approval from an officer who cannot approve, and shows it to a different approver', async () => {
    const user = userEvent.setup()
    const { unmount } = renderWith(
      <ProductWorkspaceContext.Provider value={workspace({ canApprove: false })}>
        <ProductApprovalPage />
      </ProductWorkspaceContext.Provider>,
    )
    expect(screen.queryByRole('button', { name: 'Approve' })).not.toBeInTheDocument()
    expect(screen.getByText(/loan product approval permission/)).toBeInTheDocument()
    unmount()

    approveLoanProductMock.mockResolvedValue({ id: PRODUCT_ID })
    renderWith(
      <ProductWorkspaceContext.Provider value={workspace()}>
        <ProductApprovalPage />
      </ProductWorkspaceContext.Provider>,
    )
    await user.click(screen.getByRole('button', { name: 'Approve' }))
    const dialog = await screen.findByRole('dialog')
    await user.click(within(dialog).getByRole('button', { name: 'Approve' }))
    expect(approveLoanProductMock).toHaveBeenCalledWith(PRODUCT_ID)
  })
})
