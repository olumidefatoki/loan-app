import { createContext, useContext } from 'react'
import type { Guarantor } from '../types'

export type GuarantorWorkspaceValue = {
  guarantorId: string
  guarantor: Guarantor
  canManage: boolean
  canVerify: boolean
  refresh: () => void
}

export const GuarantorWorkspaceContext = createContext<GuarantorWorkspaceValue | null>(null)

export function useGuarantorWorkspace(): GuarantorWorkspaceValue {
  const value = useContext(GuarantorWorkspaceContext)
  if (!value) {
    throw new Error('Open this screen from a guarantor record')
  }
  return value
}
