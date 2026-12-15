import type { OfferPortal } from './types'

export const OFFER_ACCESS = ['LOAN_OFFER_VIEW', 'LOAN_OFFER_MANAGE'] as const

export function offersHome(portal: OfferPortal): string {
  return portal === 'STAFF' ? '/staff/offers' : '/customer/offers'
}

export function offerPath(portal: OfferPortal, offerId: string, suffix = ''): string {
  return `${offersHome(portal)}/${offerId}${suffix}`
}
