import { createContext, useContext } from 'react'
import type { LoanAccount, ServicingCustomer } from '../../loan-servicing/types'
import type { CaseDetail } from '../types'

export type CaseWorkspaceValue = {
  caseId: string
  detail: CaseDetail
  loan: LoanAccount | null
  loanLoading: boolean
  loanError: string | null
  customer: ServicingCustomer | null
  customerLoading: boolean
  customerError: string | null
  canManage: boolean
  canAudit: boolean
  closed: boolean
  refresh: () => void
}

export const CaseWorkspaceContext = createContext<CaseWorkspaceValue | null>(null)

export function useCaseWorkspace(): CaseWorkspaceValue {
  const value = useContext(CaseWorkspaceContext)
  if (!value) {
    throw new Error('Open this screen from a collection case')
  }
  return value
}
