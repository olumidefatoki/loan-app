import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { CurrencyDisplay } from '../common/CurrencyDisplay'
import { EmptyState } from './EmptyState'
import { ErrorState } from './ErrorState'
import { LoadingState } from './LoadingState'
import { StatusChip } from './StatusChip'

describe('shared feedback', () => {
  it('labels a known status', () => {
    render(<StatusChip status="IN_REVIEW" />)
    expect(screen.getByText('In Review')).toBeInTheDocument()
  })

  it('shows empty, loading, and error states', () => {
    render(
      <>
        <EmptyState title="No records" />
        <LoadingState label="Loading customers" />
        <ErrorState title="The list could not be loaded" />
      </>,
    )
    expect(screen.getByRole('heading', { name: 'No records' })).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('Loading customers')
    expect(screen.getByRole('alert')).toHaveTextContent('The list could not be loaded')
  })

  it('formats a loan amount with the supplied currency', () => {
    render(<CurrencyDisplay amount="2500" currency="NGN" />)
    expect(screen.getByText(/2,500/)).toBeInTheDocument()
  })
})
