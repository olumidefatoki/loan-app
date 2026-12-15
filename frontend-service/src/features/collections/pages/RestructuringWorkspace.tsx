import { Stack } from '@mui/material'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Outlet, useParams } from 'react-router'
import { ErrorState } from '../../../components/feedback/ErrorState'
import { formErrorMessage } from '../../../utils/forms'
import { isUuid } from '../../../utils/ids'
import { useAuth } from '../../authentication/hooks/useAuth'
import { getLoanAccount, getLoanBalance } from '../../loan-servicing/services/servicingApi'
import { canApproveRestructuring, canManageCollections } from '../access'
import { RestructuringNav } from '../components/RestructuringNav'
import { RestructuringWorkspaceContext } from '../hooks/restructuring-context'
import { listRestructuring } from '../services/collectionsApi'

export function RestructuringWorkspace() {
  const { loanId } = useParams()
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const id = loanId && isUuid(loanId) ? loanId : null
  const accountQuery = useQuery({
    queryKey: ['loan-account', id],
    queryFn: () => getLoanAccount(id ?? ''),
    enabled: id != null,
  })
  const balanceQuery = useQuery({
    queryKey: ['loan-balance', id],
    queryFn: () => getLoanBalance(id ?? ''),
    enabled: id != null,
  })
  const historyQuery = useQuery({
    queryKey: ['loan-restructuring', id],
    queryFn: () => listRestructuring(id ?? ''),
    enabled: id != null,
  })

  if (!id) {
    return <ErrorState title="Loan account not found" message="The loan account id is not valid." />
  }

  return (
    <RestructuringWorkspaceContext.Provider
      value={{
        loanId: id,
        account: accountQuery.data ?? null,
        accountLoading: accountQuery.isLoading,
        accountError: accountQuery.error ? formErrorMessage(accountQuery.error, 'The loan account could not be loaded.') : null,
        balance: balanceQuery.data ?? null,
        balanceLoading: balanceQuery.isLoading,
        balanceError: balanceQuery.error ? formErrorMessage(balanceQuery.error, 'The loan balance could not be loaded.') : null,
        history: historyQuery.data ?? [],
        historyLoading: historyQuery.isLoading,
        historyError: historyQuery.error,
        canRequest: canManageCollections(user?.permissions),
        canApprove: canApproveRestructuring(user?.permissions),
        refresh: () => {
          void queryClient.invalidateQueries({ queryKey: ['loan-account', id] })
          void queryClient.invalidateQueries({ queryKey: ['loan-balance', id] })
          void queryClient.invalidateQueries({ queryKey: ['loan-schedule', id] })
          void queryClient.invalidateQueries({ queryKey: ['loan-restructuring', id] })
        },
      }}
    >
      <Stack spacing={2}>
        <RestructuringNav />
        <Outlet />
      </Stack>
    </RestructuringWorkspaceContext.Provider>
  )
}
