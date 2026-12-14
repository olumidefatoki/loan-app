import { createContext, useContext } from 'react'
import type { LoanProduct } from '../../loan-products/types'
import type { ApplicationPortal, LoanApplication } from '../types'

export type ApplicationWorkspaceValue = {
  portal: ApplicationPortal
  application: LoanApplication
  product: LoanProduct | null
  editable: boolean
  refresh: () => void
}

export const ApplicationWorkspaceContext = createContext<ApplicationWorkspaceValue | null>(null)

export function useApplicationWorkspace(): ApplicationWorkspaceValue {
  const value = useContext(ApplicationWorkspaceContext)
  if (!value) {
    throw new Error('Application pages must be rendered inside the application workspace')
  }
  return value
}
