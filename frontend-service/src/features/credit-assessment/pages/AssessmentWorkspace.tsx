import { Stack } from '@mui/material'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Outlet, useParams } from 'react-router'
import { ErrorState } from '../../../components/feedback/ErrorState'
import { PageHeader } from '../../../components/navigation/PageHeader'
import { useAuth } from '../../authentication/hooks/useAuth'
import { formErrorMessage } from '../../../utils/forms'
import { hasPermission } from '../../../utils/permissions'
import { AssessmentSectionNav } from '../components/AssessmentSectionNav'
import { QueryState } from '../components/QueryState'
import { textOr } from '../display'
import { AssessmentWorkspaceContext } from '../hooks/assessment-context'
import { isUuid } from '../ids'
import { getAssessment, getAssessmentReport, getCustomer, getCustomerKyc, getLoanApplication } from '../services/creditApi'

export function AssessmentWorkspace() {
  const { assessmentId } = useParams()
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const id = isUuid(assessmentId) ? assessmentId : null

  const assessmentQuery = useQuery({
    queryKey: ['credit-assessment', id],
    queryFn: () => getAssessment(id ?? ''),
    enabled: id != null,
  })
  const reportQuery = useQuery({
    queryKey: ['credit-report', id],
    queryFn: () => getAssessmentReport(id ?? ''),
    enabled: id != null,
  })

  const applicationId = assessmentQuery.data?.applicationId
  const customerId = assessmentQuery.data?.customerId
  const applicationQuery = useQuery({
    queryKey: ['credit-application', applicationId],
    queryFn: () => getLoanApplication(applicationId ?? ''),
    enabled: isUuid(applicationId),
  })
  const customerQuery = useQuery({
    queryKey: ['credit-customer', customerId],
    queryFn: () => getCustomer(customerId ?? ''),
    enabled: isUuid(customerId),
  })
  const kycQuery = useQuery({
    queryKey: ['credit-kyc', customerId],
    queryFn: () => getCustomerKyc(customerId ?? ''),
    enabled: isUuid(customerId),
  })

  if (!id) {
    return <ErrorState title="Assessment not found" message="The assessment id is not valid." />
  }

  const loading = assessmentQuery.isLoading || reportQuery.isLoading
  const error = assessmentQuery.error ?? reportQuery.error
  const assessment = assessmentQuery.data
  const report = reportQuery.data

  function refresh() {
    void queryClient.invalidateQueries({ queryKey: ['credit-assessment', id] })
    void queryClient.invalidateQueries({ queryKey: ['credit-report', id] })
  }

  return (
    <QueryState
      isLoading={loading}
      error={error}
      onRetry={() => {
        void assessmentQuery.refetch()
        void reportQuery.refetch()
      }}
      loadingLabel="Loading the assessment"
    >
      {assessment && report ? (
        <AssessmentWorkspaceContext.Provider
          value={{
            assessment,
            report,
            application: applicationQuery.data ?? null,
            applicationError: applicationQuery.error
              ? formErrorMessage(applicationQuery.error, 'The application could not be loaded.')
              : null,
            customer: customerQuery.data ?? null,
            customerError: customerQuery.error
              ? formErrorMessage(customerQuery.error, 'The customer could not be loaded.')
              : null,
            kyc: kycQuery.data ?? null,
            kycError: kycQuery.error ? formErrorMessage(kycQuery.error, 'KYC could not be loaded.') : null,
            canRun: hasPermission(user?.permissions, 'CREDIT_ASSESSMENT_RUN'),
            actorId: user?.id ?? null,
            refresh,
          }}
        >
          <PageHeader
            title={textOr(assessment.reference, 'Credit assessment')}
            description="Review the application, the service result, and the analyst record. Stored scores stay with the credit service."
            breadcrumbs={[
              { label: 'Credit', to: '/staff/credit' },
              { label: 'Queue', to: '/staff/credit/queue' },
              { label: textOr(assessment.reference, 'Assessment') },
            ]}
          />
          <Stack spacing={1}>
            <AssessmentSectionNav />
            <Outlet />
          </Stack>
        </AssessmentWorkspaceContext.Provider>
      ) : null}
    </QueryState>
  )
}
