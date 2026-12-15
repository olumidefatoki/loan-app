import { Stack } from '@mui/material'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Outlet, useParams } from 'react-router'
import { ErrorState } from '../../../components/feedback/ErrorState'
import { formErrorMessage } from '../../../utils/forms'
import { isUuid } from '../../../utils/ids'
import { hasPermission } from '../../../utils/permissions'
import { useAuth } from '../../authentication/hooks/useAuth'
import { JourneySteps } from '../components/JourneySteps'
import { OfferSectionNav } from '../components/OfferSectionNav'
import { QueryState } from '../components/QueryState'
import { OfferWorkspaceContext } from '../hooks/offer-context'
import { getAgreement, getMyCustomer, getOffer, getOfferKyc, getSchedule } from '../services/offerApi'
import type { OfferPortal } from '../types'

type OfferWorkspaceProps = {
  portal: OfferPortal
}

export function OfferWorkspace({ portal }: OfferWorkspaceProps) {
  const { offerId } = useParams()
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const id = offerId && isUuid(offerId) ? offerId : null

  const offerQuery = useQuery({
    queryKey: ['loan-offer', id],
    queryFn: () => getOffer(id ?? ''),
    enabled: id != null,
  })
  const scheduleQuery = useQuery({
    queryKey: ['loan-offer-schedule', id],
    queryFn: () => getSchedule(id ?? ''),
    enabled: id != null,
  })
  const agreementQuery = useQuery({
    queryKey: ['loan-offer-agreement', id, 'LOAN', 'current'],
    queryFn: () => getAgreement(id ?? '', { kind: 'LOAN' }),
    enabled: id != null,
  })
  const customerQuery = useQuery({
    queryKey: ['loan-offer-profile'],
    queryFn: getMyCustomer,
    enabled: portal === 'CUSTOMER',
  })
  const customerId = customerQuery.data?.id
  const kycQuery = useQuery({
    queryKey: ['loan-offer-kyc', customerId],
    queryFn: () => getOfferKyc(customerId ?? ''),
    enabled: portal === 'CUSTOMER' && Boolean(customerId),
  })

  if (!id) {
    return <ErrorState title="Offer not found" message="The offer id is not valid." />
  }

  const offer = offerQuery.data

  return (
    <QueryState
      isLoading={offerQuery.isLoading}
      error={offerQuery.error}
      onRetry={() => void offerQuery.refetch()}
      loadingLabel="Loading the loan offer"
    >
      {offer ? (
        <OfferWorkspaceContext.Provider
          value={{
            portal,
            offerId: id,
            offer,
            schedule: scheduleQuery.data ?? [],
            scheduleLoading: scheduleQuery.isLoading,
            scheduleError: scheduleQuery.error ? formErrorMessage(scheduleQuery.error, 'The repayment schedule could not be loaded.') : null,
            agreement: agreementQuery.data ?? null,
            agreementLoading: agreementQuery.isLoading,
            agreementError: agreementQuery.error ? formErrorMessage(agreementQuery.error, 'The agreement could not be loaded.') : null,
            customer: customerQuery.data ?? null,
            customerLoading: customerQuery.isLoading,
            customerError: customerQuery.error ? formErrorMessage(customerQuery.error, 'Your customer profile could not be loaded.') : null,
            kyc: kycQuery.data ?? null,
            canManage: hasPermission(user?.permissions, 'LOAN_OFFER_MANAGE'),
            canAudit: hasPermission(user?.permissions, 'AUDIT_VIEW'),
            refresh: () => {
              void queryClient.invalidateQueries({ queryKey: ['loan-offer', id] })
              void queryClient.invalidateQueries({ queryKey: ['loan-offer-schedule', id] })
              void queryClient.invalidateQueries({ queryKey: ['loan-offer-agreement', id] })
              void queryClient.invalidateQueries({ queryKey: ['loan-offer-agreements', id] })
              void queryClient.invalidateQueries({ queryKey: ['loan-offers-mine'] })
            },
          }}
        >
          <Stack spacing={2}>
            <JourneySteps />
            <OfferSectionNav />
            <Outlet />
          </Stack>
        </OfferWorkspaceContext.Provider>
      ) : null}
    </QueryState>
  )
}
