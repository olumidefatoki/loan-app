import { createContext, useContext } from 'react'
import type { CaseDetail } from '../types'

export type ComplianceWorkspaceValue = {
  caseId: string
  detail: CaseDetail
  canManage: boolean
  canDecide: boolean
  canViewCustomer: boolean
  open: boolean
  actorId: string | null
  refresh: () => void
}

export const ComplianceWorkspaceContext = createContext<ComplianceWorkspaceValue | null>(null)

export function useComplianceCase(): ComplianceWorkspaceValue {
  const value = useContext(ComplianceWorkspaceContext)
  if (!value) {
    throw new Error('Open this screen from a compliance case')
  }
  return value
}
