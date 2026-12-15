import { Stack, Typography } from '@mui/material'
import { useQuery } from '@tanstack/react-query'
import { StatusChip } from '../../../components/feedback/StatusChip'
import { FactList } from '../components/FactList'
import { QueryState } from '../components/QueryState'
import { ServicingSection } from '../components/ServicingSection'
import { formatDate, formatWhen, moneyText, rateText, textOr } from '../display'
import { labelOf } from '../labels'
import { listRestructuring } from '../services/servicingApi'
import { useLoanWorkspace } from '../hooks/loan-context'

export function RestructuringPage() {
  const { loanId, account } = useLoanWorkspace()
  const currency = account.currencyCode
  const historyQuery = useQuery({
    queryKey: ['loan-restructuring', loanId],
    queryFn: () => listRestructuring(loanId),
  })

  return (
    <ServicingSection
      title="Restructuring history"
      description="Each request is shown as the bank stored it, including the balances before and after the decision. This screen does not approve or change a restructuring."
    >
      <QueryState
        isLoading={historyQuery.isLoading}
        error={historyQuery.error}
        onRetry={() => void historyQuery.refetch()}
        loadingLabel="Loading restructuring history"
        title="Restructuring history could not be loaded"
      >
        {(historyQuery.data ?? []).length === 0 ? <Typography>No restructuring requests were returned.</Typography> : null}
        {(historyQuery.data ?? []).map((item, index) => (
          <Stack key={item.id ?? `restructuring-${index}`} spacing={1.5}>
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
              <Typography variant="h3" component="h2">
                {labelOf(item.type)}
              </Typography>
              {item.status ? <StatusChip status={item.status} /> : null}
            </Stack>
            <FactList
              group={`restructuring-${item.id ?? index}`}
              figures={[
                { label: 'Status', value: labelOf(item.status) },
                { label: 'Justification', value: textOr(item.justification) },
                { label: 'Tenure', value: textOr(item.tenure) },
                { label: 'Interest rate', value: rateText(item.interestRate) },
                { label: 'Repayment frequency', value: labelOf(item.repaymentFrequency) },
                { label: 'Revised instalment', value: moneyText(item.revisedInstalment, currency) },
                { label: 'Revised maturity', value: formatDate(item.revisedMaturity) },
                { label: 'Moratorium days', value: textOr(item.moratoriumDays) },
                { label: 'Partial settlement', value: moneyText(item.partialSettlementAmount, currency) },
                { label: 'Days past due at request', value: textOr(item.daysPastDueAtRequest) },
                { label: 'Bucket at request', value: textOr(item.bucketAtRequest) },
                { label: 'Overdue at request', value: moneyText(item.overdueAtRequest, currency) },
                { label: 'Outstanding principal before', value: moneyText(item.outstandingPrincipalBefore, currency) },
                { label: 'Outstanding interest before', value: moneyText(item.outstandingInterestBefore, currency) },
                { label: 'Outstanding principal after', value: moneyText(item.outstandingPrincipalAfter, currency) },
                { label: 'Outstanding interest after', value: moneyText(item.outstandingInterestAfter, currency) },
                { label: 'Decision', value: labelOf(item.approval?.decision) },
                { label: 'Decision reason', value: textOr(item.approval?.reason) },
                { label: 'Decided', value: formatWhen(item.approval?.decidedAt) },
                { label: 'Previous schedule', value: textOr(item.schedule?.previousVersion) },
                { label: 'New schedule', value: textOr(item.schedule?.newVersion) },
                { label: 'Previous schedule kept', value: item.schedule?.preserved == null ? 'Not supplied' : item.schedule.preserved ? 'Yes' : 'No' },
                { label: 'Reconciliation matched', value: item.reconciliationMatched == null ? 'Not supplied' : item.reconciliationMatched ? 'Yes' : 'No' },
                { label: 'Reconciliation difference', value: moneyText(item.reconciliationDifference, currency) },
              ]}
            />
          </Stack>
        ))}
      </QueryState>
    </ServicingSection>
  )
}
