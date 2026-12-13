import { Alert } from '@mui/material'
import { AssessmentSection } from '../components/AssessmentSection'
import { BackendResultNotice } from '../components/BackendResultNotice'
import { MetricList } from '../components/MetricList'
import { smeFigures, moneyText, textOr, yesNo } from '../display'
import { useAssessmentWorkspace } from '../hooks/assessment-context'

export function SmeFinancialPage() {
  const { assessment, application, applicationError, customer, customerError } = useAssessmentWorkspace()
  return (
    <AssessmentSection
      title="SME financial assessment"
      description="Turnover, expenses, cash flow, and risk classification as stored. Gross profit is shown only when the credit service returns it."
    >
      <BackendResultNotice />
      {assessment.segment && assessment.segment !== 'SME' ? (
        <Alert severity="info">This assessment segment is {assessment.segment}. SME fields appear when the service stored them.</Alert>
      ) : null}
      {applicationError ? <Alert severity="warning">{applicationError}</Alert> : null}
      {customerError ? <Alert severity="warning">{customerError}</Alert> : null}
      <MetricList group="sme" figures={smeFigures(assessment, application, customer)} />
      <MetricList
        group="sme-support"
        figures={[
          { label: 'Business sector', value: textOr(assessment.inputs?.businessSector) },
          { label: 'Business age in months', value: textOr(assessment.inputs?.businessAgeMonths) },
          { label: 'Financial statements available', value: yesNo(assessment.inputs?.financialStatementsAvailable) },
          { label: 'Financial statements audited', value: yesNo(assessment.inputs?.financialStatementsAudited) },
          { label: 'Account turnover', value: moneyText(assessment.inputs?.accountTurnover) },
        ]}
      />
    </AssessmentSection>
  )
}
