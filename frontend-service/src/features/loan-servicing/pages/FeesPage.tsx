import { useQuery } from '@tanstack/react-query'
import { FactList } from '../components/FactList'
import { QueryState } from '../components/QueryState'
import { ServicingSection } from '../components/ServicingSection'
import { moneyText } from '../display'
import { useLoanWorkspace } from '../hooks/loan-context'
import { getLoanBalance, getLoanStatement } from '../services/servicingApi'

export function FeesPage() {
  const { loanId, account } = useLoanWorkspace()
  const currency = account.currencyCode
  const balanceQuery = useQuery({
    queryKey: ['loan-balance', loanId],
    queryFn: () => getLoanBalance(loanId),
  })
  const statementQuery = useQuery({
    queryKey: ['loan-statement', loanId, '', ''],
    queryFn: () => getLoanStatement(loanId),
  })
  const loading = balanceQuery.isLoading || statementQuery.isLoading
  const error = balanceQuery.error ?? statementQuery.error

  return (
    <ServicingSection
      title="Interest and fees"
      description="Interest, fees, and penalties are the amounts returned for this account and its statement. This screen does not recalculate them."
    >
      <QueryState
        isLoading={loading}
        error={error}
        onRetry={() => {
          void balanceQuery.refetch()
          void statementQuery.refetch()
        }}
        loadingLabel="Loading interest and fees"
        title="Interest and fees could not be loaded"
      >
        {balanceQuery.data && statementQuery.data ? (
          <FactList
            group="loan-fees"
            figures={[
              { label: 'Accrued interest', value: moneyText(balanceQuery.data.accruedInterest, currency) },
              { label: 'Outstanding interest', value: moneyText(balanceQuery.data.outstandingInterest, currency) },
              { label: 'Outstanding fees', value: moneyText(balanceQuery.data.outstandingFees, currency) },
              { label: 'Outstanding penalties', value: moneyText(balanceQuery.data.outstandingPenalties, currency) },
              { label: 'Contractual interest', value: moneyText(statementQuery.data.contractualInterest, currency) },
              { label: 'Interest paid', value: moneyText(statementQuery.data.interestPaid, currency) },
              { label: 'Unearned interest', value: moneyText(statementQuery.data.unearnedInterest, currency) },
            ]}
          />
        ) : null}
      </QueryState>
    </ServicingSection>
  )
}
