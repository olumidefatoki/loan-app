import { Alert, Card, CardContent, Stack, Typography } from '@mui/material'
import { StatusChip } from '../../../components/feedback/StatusChip'
import { AssessmentSection } from '../components/AssessmentSection'
import { BackendResultNotice } from '../components/BackendResultNotice'
import { MetricList } from '../components/MetricList'
import { moneyText, textOr, yesNo } from '../display'
import { useAssessmentWorkspace } from '../hooks/assessment-context'

export function CustomerCreditProfilePage() {
  const { customer, customerError, kyc, kycError, assessment } = useAssessmentWorkspace()
  return (
    <AssessmentSection
      title="Customer credit profile"
      description="Customer identity, profile income, and KYC as stored. Credit risk on the assessment is separate from the customer risk classification."
    >
      <BackendResultNotice />
      {customerError ? <Alert severity="warning">{customerError}</Alert> : null}
      {kycError ? <Alert severity="warning">{kycError}</Alert> : null}
      {customer ? (
        <Card>
          <CardContent>
            <Stack spacing={2}>
              <Stack direction="row" spacing={1} sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
                <Typography variant="h3" component="h2">
                  {textOr(customer.displayName, 'Customer')}
                </Typography>
                {customer.status ? <StatusChip status={customer.status} /> : null}
              </Stack>
              <MetricList
                group="customer-profile"
                figures={[
                  { label: 'Customer reference', value: textOr(customer.customerReference) },
                  { label: 'Customer type', value: textOr(customer.customerType) },
                  { label: 'KYC status', value: textOr(customer.kycStatus) },
                  { label: 'Customer risk classification', value: textOr(customer.riskClassification, 'Not classified') },
                  { label: 'Credit risk classification', value: textOr(assessment.riskCategory, 'Not classified') },
                  { label: 'Blacklisted', value: yesNo(customer.blacklisted) },
                  { label: 'Blacklist reason', value: textOr(customer.blacklistReason) },
                  { label: 'Compliance hold', value: yesNo(customer.complianceHold) },
                  { label: 'Compliance hold reason', value: textOr(customer.complianceHoldReason) },
                  { label: 'Profile monthly income', value: moneyText(customer.individual?.monthlyIncome) },
                  { label: 'Profile monthly expenses', value: moneyText(customer.individual?.monthlyExpenses) },
                  { label: 'Employer', value: textOr(customer.individual?.employerName) },
                  { label: 'Occupation', value: textOr(customer.individual?.occupation) },
                  { label: 'Registered business', value: textOr(customer.sme?.registeredBusinessName) },
                  { label: 'Business sector', value: textOr(customer.sme?.businessSector) },
                  { label: 'Profile annual turnover', value: moneyText(customer.sme?.annualTurnover) },
                ]}
              />
            </Stack>
          </CardContent>
        </Card>
      ) : null}
      {kyc ? (
        <Card>
          <CardContent>
            <Stack spacing={2}>
              <Typography variant="h3" component="h2">
                KYC review
              </Typography>
              <MetricList
                group="kyc"
                figures={[
                  { label: 'KYC status', value: textOr(kyc.kycStatus) },
                  { label: 'Compliance hold', value: yesNo(kyc.complianceHold) },
                  { label: 'Disbursement allowed', value: yesNo(kyc.disbursementAllowed) },
                  {
                    label: 'Disbursement blocks',
                    value: kyc.disbursementBlockedReasons && kyc.disbursementBlockedReasons.length > 0
                      ? kyc.disbursementBlockedReasons.join(', ')
                      : 'None returned',
                  },
                ]}
              />
              {(kyc.checks ?? []).length === 0 ? (
                <Typography color="text.secondary">No KYC checks were returned.</Typography>
              ) : (
                (kyc.checks ?? []).map((check, index) => (
                  <MetricList
                    key={check.id ?? `check-${index}`}
                    group={`kyc-check-${index}`}
                    figures={[
                      { label: 'Check', value: textOr(check.checkType) },
                      { label: 'Outcome', value: textOr(check.outcome) },
                      { label: 'Provider', value: textOr(check.provider) },
                      { label: 'Detail', value: textOr(check.detail) },
                    ]}
                  />
                ))
              )}
              {(kyc.reviewCases ?? []).map((review, index) => (
                <MetricList
                  key={review.id ?? `review-${index}`}
                  group={`kyc-review-${index}`}
                  figures={[
                    { label: 'Review case', value: textOr(review.caseType) },
                    { label: 'Status', value: textOr(review.status) },
                    { label: 'Mandatory hold', value: yesNo(review.mandatoryHold) },
                    { label: 'Summary', value: textOr(review.summary) },
                  ]}
                />
              ))}
            </Stack>
          </CardContent>
        </Card>
      ) : null}
    </AssessmentSection>
  )
}
