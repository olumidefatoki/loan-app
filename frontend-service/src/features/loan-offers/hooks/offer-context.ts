import { createContext, useContext } from 'react'
import type { Agreement, LoanOffer, OfferCustomer, OfferKyc, OfferPortal, ScheduleItem } from '../types'

export type OfferWorkspaceValue = {
  portal: OfferPortal
  offerId: string
  offer: LoanOffer
  schedule: ScheduleItem[]
  scheduleLoading: boolean
  scheduleError: string | null
  agreement: Agreement | null
  agreementLoading: boolean
  agreementError: string | null
  customer: OfferCustomer | null
  customerLoading: boolean
  customerError: string | null
  kyc: OfferKyc | null
  canManage: boolean
  canAudit: boolean
  refresh: () => void
}

export const OfferWorkspaceContext = createContext<OfferWorkspaceValue | null>(null)

export function useOfferWorkspace(): OfferWorkspaceValue {
  const value = useContext(OfferWorkspaceContext)
  if (!value) {
    throw new Error('Open this screen from a loan offer')
  }
  return value
}
