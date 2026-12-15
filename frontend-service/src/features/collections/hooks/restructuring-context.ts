import { createContext, useContext } from 'react'
import type { Balance, LoanAccount, Restructuring } from '../../loan-servicing/types'

export type RestructuringWorkspaceValue = {
  loanId: string
  account: LoanAccount | null
  accountLoading: boolean
  accountError: string | null
  balance: Balance | null
  balanceLoading: boolean
  balanceError: string | null
  history: Restructuring[]
  historyLoading: boolean
  historyError: unknown
  canRequest: boolean
  canApprove: boolean
  refresh: () => void
}

export const RestructuringWorkspaceContext = createContext<RestructuringWorkspaceValue | null>(null)

export function useRestructuringWorkspace(): RestructuringWorkspaceValue {
  const value = useContext(RestructuringWorkspaceContext)
  if (!value) {
    throw new Error('Open this screen from a loan selected for restructuring')
  }
  return value
}
