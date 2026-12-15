import { createContext, useContext } from 'react'
import type { LoanAccount, ServicingCustomer, ServicingPortal } from '../types'

export type LoanWorkspaceValue = {
  portal: ServicingPortal
  loanId: string
  account: LoanAccount
  customer: ServicingCustomer | null
  customerLoading: boolean
  customerError: string | null
  canProcess: boolean
  canAudit: boolean
  refresh: () => void
}

export const LoanWorkspaceContext = createContext<LoanWorkspaceValue | null>(null)

export function useLoanWorkspace(): LoanWorkspaceValue {
  const value = useContext(LoanWorkspaceContext)
  if (!value) {
    throw new Error('Open this screen from a loan account')
  }
  return value
}
