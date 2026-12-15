import { Alert, Typography } from '@mui/material'
import { useQuery } from '@tanstack/react-query'
import { FactList } from '../components/FactList'
import { ServicingSection } from '../components/ServicingSection'
import { accountFigures, customerFigures } from '../display'
import { useLoanWorkspace } from '../hooks/loan-context'
import { getLoanSchedule } from '../services/servicingApi'

export function LoanDetailsPage() {
  const { loanId, account, customer, customerLoading, customerError } = useLoanWorkspace()
  const scheduleQuery = useQuery({
    queryKey: ['loan-schedule', loanId, 'current'],
    queryFn: () => getLoanSchedule(loanId),
  })
  const scheduleState = scheduleQuery.isLoading ? 'loading' : scheduleQuery.error ? 'error' : 'ready'
  const customerState = customerLoading ? 'loading' : customerError ? 'error' : 'ready'

  return (
    <ServicingSection
      title="Loan account"
      description="Figures are the loan account record. A separate disbursed amount is not on that record, so it is shown as not supplied. Outstanding totals are displayed as returned and are not added up in this screen."
    >
      {scheduleQuery.error ? <Alert severity="warning">The repayment schedule could not be loaded, so the next repayment date is unavailable.</Alert> : null}
      {customerError ? <Alert severity="warning">{customerError}</Alert> : null}
      <Typography variant="h3" component="h2">
        Customer
      </Typography>
      <FactList group="loan-customer" figures={customerFigures(account, customer, customerState)} />
      <Typography variant="h3" component="h2">
        Account
      </Typography>
      <FactList group="loan-account" figures={accountFigures(account, scheduleQuery.data ?? null, scheduleState)} />
    </ServicingSection>
  )
}
