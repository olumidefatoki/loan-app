import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { PasswordStrength } from './PasswordStrength'

describe('PasswordStrength', () => {
  it('lists each bank password rule before the password qualifies', () => {
    render(<PasswordStrength password="short" />)
    expect(screen.getByText('Needed: 12 to 128 characters')).toBeInTheDocument()
    expect(screen.getByText('Needed: An uppercase letter')).toBeInTheDocument()
    expect(screen.getByText('Needed: A symbol')).toBeInTheDocument()
  })

  it('marks a rule met when the password satisfies it', () => {
    render(<PasswordStrength password="Correct-horse-1" />)
    expect(screen.getByText('Met: 12 to 128 characters')).toBeInTheDocument()
    expect(screen.getByText('Met: An uppercase letter')).toBeInTheDocument()
    expect(screen.getByText('Met: A lowercase letter')).toBeInTheDocument()
    expect(screen.getByText('Met: A digit')).toBeInTheDocument()
    expect(screen.getByText('Met: A symbol')).toBeInTheDocument()
  })
})
