import { createContext, useContext } from 'react'
import type { CreditAssessment, CreditReport, CustomerProfile, KycDetail, LoanApplicationDetail } from '../types'

export type AssessmentWorkspaceValue = {
  assessment: CreditAssessment
  report: CreditReport
  application: LoanApplicationDetail | null
  applicationError: string | null
  customer: CustomerProfile | null
  customerError: string | null
  kyc: KycDetail | null
  kycError: string | null
  canRun: boolean
  actorId: string | null
  refresh: () => void
}

export const AssessmentWorkspaceContext = createContext<AssessmentWorkspaceValue | null>(null)

export function useAssessmentWorkspace(): AssessmentWorkspaceValue {
  const value = useContext(AssessmentWorkspaceContext)
  if (!value) {
    throw new Error('Open this screen from a credit assessment')
  }
  return value
}
