import { ErrorState } from '../../../components/feedback/ErrorState'
import { LoadingState } from '../../../components/feedback/LoadingState'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { formErrorMessage } from '../../../utils/forms'
import { AccountVerifier } from '../../customers/components/AccountVerifier'
import { useCustomerBundle } from '../../customers/hooks/useCustomerBundle'

export function BankAccountPage() {
  useDocumentTitle('Bank account verification')
  const bundle = useCustomerBundle({ accounts: true })
  if (!bundle.customerId) {
    return null
  }
  if (bundle.accountsQuery.isLoading) {
    return <LoadingState label="Loading bank accounts" />
  }
  if (bundle.accountsQuery.isError) {
    return (
      <ErrorState
        title="Bank accounts could not be loaded"
        message={formErrorMessage(bundle.accountsQuery.error, 'Try again in a moment.')}
        onRetry={() => void bundle.accountsQuery.refetch()}
      />
    )
  }
  return (
    <AccountVerifier
      customerId={bundle.customerId}
      accounts={bundle.accountsQuery.data ?? []}
      canWrite={bundle.canWrite}
    />
  )
}
