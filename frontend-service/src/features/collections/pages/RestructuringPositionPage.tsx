import { Alert, Typography } from '@mui/material'
import { balanceFigures, rateText } from '../../loan-servicing/display'
import { FactList } from '../components/FactList'
import { RestructuringSection } from '../components/RestructuringSection'
import { caseMoney, formatDate, textOr } from '../display'
import { useRestructuringWorkspace } from '../hooks/restructuring-context'
import { labelOf } from '../labels'

export function RestructuringPositionPage() {
  const { account, accountLoading, accountError, balance, balanceLoading, balanceError } = useRestructuringWorkspace()
  const currency = account?.currencyCode ?? null

  return (
    <RestructuringSection
      title="Loan position"
      description="The position is the loan account and balance returned for this account. Submitting a restructuring request does not change these figures until a different officer approves it."
    >
      {accountLoading ? <Typography>Loading the loan account.</Typography> : null}
      {accountError ? <Alert severity="warning">{accountError}</Alert> : null}
      {account ? (
        <FactList
          group="restructure-position"
          figures={[
            { label: 'Loan account number', value: textOr(account.reference) },
            { label: 'Loan status', value: labelOf(account.status) },
            { label: 'Currency', value: textOr(currency) },
            { label: 'Outstanding principal', value: caseMoney(account.outstandingPrincipal, currency) },
            { label: 'Outstanding interest', value: caseMoney(account.outstandingInterest, currency) },
            { label: 'Outstanding fees', value: caseMoney(account.outstandingFees, currency) },
            { label: 'Outstanding penalties', value: caseMoney(account.outstandingPenalties, currency) },
            { label: 'Total outstanding', value: caseMoney(account.totalOutstanding, currency) },
            { label: 'Interest rate', value: rateText(account.interestRate) },
            { label: 'Repayment frequency', value: labelOf(account.repaymentFrequency) },
            { label: 'Disbursement date', value: formatDate(account.disbursementDate) },
            { label: 'Maturity date', value: formatDate(account.maturityDate) },
            { label: 'Schedule version', value: textOr(account.scheduleVersion) },
          ]}
        />
      ) : null}
      {balanceLoading ? <Typography>Loading the balance.</Typography> : null}
      {balanceError ? <Alert severity="warning">{balanceError}</Alert> : null}
      {balance ? <FactList group="restructure-balance" figures={balanceFigures(balance)} /> : null}
    </RestructuringSection>
  )
}
