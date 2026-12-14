import { createContext, useContext } from 'react'
import type { ApprovalMatrix } from '../types'

export type MatrixWorkspaceValue = {
  matrix: ApprovalMatrix
  refresh: () => void
}

export const MatrixWorkspaceContext = createContext<MatrixWorkspaceValue | null>(null)

export function useMatrixWorkspace(): MatrixWorkspaceValue {
  const value = useContext(MatrixWorkspaceContext)
  if (!value) {
    throw new Error('Open this screen from an approval matrix')
  }
  return value
}
