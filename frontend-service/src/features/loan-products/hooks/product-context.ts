import { createContext, useContext } from 'react'
import type { LoanProduct, LoanProductVersion } from '../types'
import type { EditTarget } from '../workflow'

export type ProductWorkspaceValue = {
  product: LoanProduct
  versions: LoanProductVersion[]
  actorId: string | null
  canManage: boolean
  canApprove: boolean
  editTarget: EditTarget
  refresh: () => void
}

export const ProductWorkspaceContext = createContext<ProductWorkspaceValue | null>(null)

export function useProductWorkspace(): ProductWorkspaceValue {
  const value = useContext(ProductWorkspaceContext)
  if (!value) {
    throw new Error('Open this screen from a loan product')
  }
  return value
}
