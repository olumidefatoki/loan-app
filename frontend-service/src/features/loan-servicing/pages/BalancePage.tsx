import { useQuery } from '@tanstack/react-query'
import { FactList } from '../components/FactList'
import { QueryState } from '../components/QueryState'
import { ServicingSection } from '../components/ServicingSection'
import { balanceFigures } from '../display'
import { useLoanWorkspace } from '../hooks/loan-context'
import { getLoanBalance } from '../services/servicingApi'

export function BalancePage() {
  const { loanId } = useLoanWorkspace()
  const balanceQuery = useQuery({
    queryKey: ['loan-balance', loanId],
    queryFn: () => getLoanBalance(loanId),
  })

  return (
    <ServicingSection
      title="Outstanding balance"
      description="Every amount is the balance returned for this account. This screen does not add principal, interest, fees, or penalties."
    >
      <QueryState
        isLoading={balanceQuery.isLoading}
        error={balanceQuery.error}
        onRetry={() => void balanceQuery.refetch()}
        loadingLabel="Loading the outstanding balance"
        title="The outstanding balance could not be loaded"
      >
        {balanceQuery.data ? <FactList group="loan-balance" figures={balanceFigures(balanceQuery.data)} /> : null}
      </QueryState>
    </ServicingSection>
  )
}
