import { Alert, Stack, Typography } from '@mui/material'
import { FactsList } from '../../customers/components/FactsList'
import { moneyLabel, textOr } from '../../loan-products/display'
import { optionLabel, REPAYMENT_FREQUENCIES, SEGMENTS } from '../../loan-products/labels'
import { DocumentChecklist } from './DocumentChecklist'
import { EMPLOYMENT_STATUSES, optionLabel as employmentLabel } from '../labels'
import type { ApplicationConstraints, ApplicationFormValues, DocumentRequirement, LoanApplication } from '../types'

type ReviewStepProps = {
  application: LoanApplication
  values: ApplicationFormValues
  constraints: ApplicationConstraints
  blockers: string[]
}

export function ReviewStep({ application, values, constraints, blockers }: ReviewStepProps) {
  const currency = application.currencyCode || constraints.currencyCode
  const facts = [
    { label: 'Reference', value: textOr(application.reference) },
    { label: 'Status', value: textOr(application.status) },
    { label: 'Segment', value: optionLabel(SEGMENTS, constraints.segment ?? application.customerSegment) },
    { label: 'Product', value: textOr(application.productName) },
    { label: 'Amount', value: values.amount.trim() ? moneyLabel(values.amount.trim(), currency) : 'Not supplied' },
    { label: 'Tenor', value: values.tenure.trim() ? values.tenure.trim() : 'Not supplied' },
    { label: 'Purpose', value: textOr(values.purpose) },
    { label: 'Repayment', value: optionLabel(REPAYMENT_FREQUENCIES, values.repaymentFrequency || constraints.repaymentFrequency) },
  ]
  const financials =
    constraints.segment === 'SME'
      ? [
          { label: 'Annual turnover', value: moneyLabel(values.annualTurnover, currency) },
          { label: 'Monthly turnover', value: moneyLabel(values.monthlyTurnover, currency) },
          { label: 'Operating expenses', value: moneyLabel(values.operatingExpenses, currency) },
          { label: 'Monthly cash flow', value: moneyLabel(values.monthlyCashFlow, currency) },
          { label: 'Business liabilities', value: moneyLabel(values.businessLiabilities, currency) },
          { label: 'Authorised borrower', value: textOr(values.authorisedBorrowerName) },
        ]
      : [
          { label: 'Monthly income', value: moneyLabel(values.monthlyIncome, currency) },
          { label: 'Monthly expenses', value: moneyLabel(values.monthlyExpenses, currency) },
          { label: 'Employment', value: employmentLabel(EMPLOYMENT_STATUSES, values.employmentStatus) },
          { label: 'Employer', value: textOr(values.employerName) },
        ]

  return (
    <Stack spacing={2}>
      {blockers.length > 0 ? (
        <Alert severity="warning">
          {blockers.map((issue) => (
            <div key={issue}>{issue}</div>
          ))}
        </Alert>
      ) : (
        <Alert severity="success">The draft has the details this product asks for. Submission still has to be accepted by the bank.</Alert>
      )}
      <Typography sx={{ fontWeight: 600 }}>Application</Typography>
      <FactsList facts={facts} group="review-application" />
      <Typography sx={{ fontWeight: 600 }}>{constraints.segment === 'SME' ? 'Business finances' : 'Applicant finances'}</Typography>
      <FactsList facts={financials} group="review-finances" />
      <Typography sx={{ fontWeight: 600 }}>Documents</Typography>
      <DocumentChecklist documents={application.documents as DocumentRequirement[] | null} />
    </Stack>
  )
}
