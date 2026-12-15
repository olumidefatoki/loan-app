import { Alert } from '@mui/material'
import { FactList } from '../components/FactList'
import { ServicingSection } from '../components/ServicingSection'
import { formatDate, formatWhen, moneyText } from '../display'
import { labelOf } from '../labels'
import { useLoanWorkspace } from '../hooks/loan-context'
import { isClosedAccount } from '../workflow'

export function ClosurePage() {
  const { account } = useLoanWorkspace()
  const closed = isClosedAccount(account)

  return (
    <ServicingSection
      title="Loan closure"
      description="Closure follows the status and closed time on the loan account. This screen does not close the account."
    >
      <Alert severity={closed ? 'success' : 'info'}>
        {closed
          ? 'The loan account service records this account as closed.'
          : `The loan account service records this account as ${labelOf(account.status)}. It is not closed.`}
      </Alert>
      <FactList
        group="loan-closure"
        figures={[
          { label: 'Loan status', value: labelOf(account.status) },
          { label: 'Closure status', value: closed ? 'Closed' : 'Open' },
          { label: 'Closed', value: formatWhen(account.closedAt) },
          { label: 'Activated', value: formatWhen(account.activatedAt) },
          { label: 'Total outstanding', value: moneyText(account.totalOutstanding, account.currencyCode) },
          { label: 'Maturity date', value: formatDate(account.maturityDate) },
        ]}
      />
    </ServicingSection>
  )
}
