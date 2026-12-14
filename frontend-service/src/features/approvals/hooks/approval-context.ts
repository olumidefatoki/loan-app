import { createContext, useContext } from 'react'
import type { LoanCollateralList, LoanGuarantor } from '../../collateral/types'
import type { CreditAssessment, CustomerProfile } from '../../credit-assessment/types'
import type { LoanProduct } from '../../loan-products/types'
import type { ApprovalApplication } from '../services/approvalApi'
import type { Approval, ApprovalHistoryEntry, ApprovalMatrix, Delegation } from '../types'

export type ApprovalWorkspaceValue = {
  approval: Approval
  history: ApprovalHistoryEntry[]
  historyError: string | null
  application: ApprovalApplication | null
  applicationError: string | null
  applicationLoading: boolean
  canReadApplication: boolean
  customer: CustomerProfile | null
  customerError: string | null
  customerLoading: boolean
  canReadCustomer: boolean
  assessment: CreditAssessment | null
  assessmentError: string | null
  assessmentLoading: boolean
  canReadCredit: boolean
  product: LoanProduct | null
  productError: string | null
  productLoading: boolean
  canReadProduct: boolean
  collaterals: LoanCollateralList | null
  collateralError: string | null
  collateralLoading: boolean
  canReadCollateral: boolean
  guarantors: LoanGuarantor[] | null
  guarantorError: string | null
  guarantorLoading: boolean
  canReadGuarantors: boolean
  matrix: ApprovalMatrix | null
  matrixError: string | null
  matrixLoading: boolean
  delegations: Delegation[] | null
  delegationsError: string | null
  delegationsLoading: boolean
  canManageMatrix: boolean
  actorId: string | null
  roles: string[]
  permissions: string[]
  refresh: () => void
}

export const ApprovalWorkspaceContext = createContext<ApprovalWorkspaceValue | null>(null)

export function useApprovalWorkspace(): ApprovalWorkspaceValue {
  const value = useContext(ApprovalWorkspaceContext)
  if (!value) {
    throw new Error('Open this screen from an approval')
  }
  return value
}
