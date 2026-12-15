import { Stack } from '@mui/material'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Outlet, useParams } from 'react-router'
import { ErrorState } from '../../../components/feedback/ErrorState'
import { formErrorMessage } from '../../../utils/forms'
import { isUuid } from '../../../utils/ids'
import { useAuth } from '../../authentication/hooks/useAuth'
import { canAuditLoans, canProcessRepayment } from '../access'
import { QueryState } from '../components/QueryState'
import { SectionNav } from '../components/SectionNav'
import { LoanWorkspaceContext } from '../hooks/loan-context'
import { getLoanAccount, getMyCustomer, getServicingCustomer } from '../services/servicingApi'
import type { ServicingPortal } from '../types'

type LoanWorkspaceProps = {
  portal: ServicingPortal
}

export function LoanWorkspace({ portal }: LoanWorkspaceProps) {
  const { loanId } = useParams()
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const id = loanId && isUuid(loanId) ? loanId : null

  const accountQuery = useQuery({
    queryKey: ['loan-account', id],
    queryFn: () => getLoanAccount(id ?? ''),
    enabled: id != null,
  })
  const customerId = accountQuery.data?.customerId
  const customerQuery = useQuery({
    queryKey: ['loan-customer', portal, portal === 'CUSTOMER' ? 'me' : customerId],
    queryFn: () => (portal === 'CUSTOMER' ? getMyCustomer() : getServicingCustomer(customerId ?? '')),
    enabled: portal === 'CUSTOMER' ? accountQuery.data != null : Boolean(customerId),
  })

  if (!id) {
    return <ErrorState title="Loan account not found" message="The loan account id is not valid." />
  }

  const account = accountQuery.data

  return (
    <QueryState
      isLoading={accountQuery.isLoading}
      error={accountQuery.error}
      onRetry={() => void accountQuery.refetch()}
      loadingLabel="Loading the loan account"
    >
      {account ? (
        <LoanWorkspaceContext.Provider
          value={{
            portal,
            loanId: id,
            account,
            customer: customerQuery.data ?? null,
            customerLoading: customerQuery.isLoading,
            customerError: customerQuery.error ? formErrorMessage(customerQuery.error, 'The customer record could not be loaded.') : null,
            canProcess: canProcessRepayment(portal, user?.permissions),
            canAudit: portal === 'STAFF' && canAuditLoans(user?.permissions),
            refresh: () => {
              void queryClient.invalidateQueries({ queryKey: ['loan-account', id] })
              void queryClient.invalidateQueries({ queryKey: ['loan-accounts'] })
              void queryClient.invalidateQueries({ queryKey: ['loan-accounts-count'] })
              void queryClient.invalidateQueries({ queryKey: ['loan-balance', id] })
              void queryClient.invalidateQueries({ queryKey: ['loan-schedule', id] })
              void queryClient.invalidateQueries({ queryKey: ['loan-statement', id] })
              void queryClient.invalidateQueries({ queryKey: ['loan-restructuring', id] })
              void queryClient.invalidateQueries({ queryKey: ['loan-audit', id] })
            },
          }}
        >
          <Stack spacing={2}>
            <SectionNav />
            <Outlet />
          </Stack>
        </LoanWorkspaceContext.Provider>
      ) : null}
    </QueryState>
  )
}
