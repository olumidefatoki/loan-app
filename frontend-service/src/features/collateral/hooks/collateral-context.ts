import { createContext, useContext } from 'react'
import type { CollateralDetail } from '../types'

export type CollateralWorkspaceValue = {
  collateralId: string
  detail: CollateralDetail
  canManage: boolean
  canVerify: boolean
  canRelease: boolean
  canViewCustomers: boolean
  actorId: string | null
  refresh: () => void
}

export const CollateralWorkspaceContext = createContext<CollateralWorkspaceValue | null>(null)

export function useCollateralWorkspace(): CollateralWorkspaceValue {
  const value = useContext(CollateralWorkspaceContext)
  if (!value) {
    throw new Error('Open this screen from a collateral record')
  }
  return value
}
