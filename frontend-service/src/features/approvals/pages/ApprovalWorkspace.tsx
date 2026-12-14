import { Stack } from '@mui/material'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Outlet, useParams } from 'react-router'
import { ErrorState } from '../../../components/feedback/ErrorState'
import { formErrorMessage } from '../../../utils/forms'
import { isUuid } from '../../../utils/ids'
import { useAuth } from '../../authentication/hooks/useAuth'
import {
  allows,
  APPLICATION_READ,
  canManageMatrix,
  COLLATERAL_READ,
  CREDIT_READ,
  CUSTOMER_READ,
  GUARANTOR_READ,
  PRODUCT_READ,
} from '../access'
import { ApprovalSectionNav } from '../components/ApprovalSectionNav'
import { QueryState } from '../components/QueryState'
import { ApprovalWorkspaceContext } from '../hooks/approval-context'
import {
  getApproval,
  getApprovalApplication,
  getApprovalAssessment,
  getApprovalCustomer,
  getApprovalHistory,
  getApprovalMatrix,
  getApprovalProduct,
  listApprovalCollaterals,
  listApprovalGuarantors,
  listDelegations,
} from '../services/approvalApi'

export function ApprovalWorkspace() {
  const { approvalId } = useParams()
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const id = approvalId && isUuid(approvalId) ? approvalId : null
  const permissions = user?.permissions ?? []
  const manageMatrix = canManageMatrix(permissions)
  const canReadApplication = allows(permissions, APPLICATION_READ)
  const canReadCustomer = allows(permissions, CUSTOMER_READ)
  const canReadCredit = allows(permissions, CREDIT_READ)
  const canReadProduct = allows(permissions, PRODUCT_READ)
  const canReadCollateral = allows(permissions, COLLATERAL_READ)
  const canReadGuarantors = allows(permissions, GUARANTOR_READ)

  const approvalQuery = useQuery({
    queryKey: ['approval', id],
    queryFn: () => getApproval(id ?? ''),
    enabled: id != null,
  })
  const historyQuery = useQuery({
    queryKey: ['approval-history', id],
    queryFn: () => getApprovalHistory(id ?? ''),
    enabled: id != null,
  })

  const approval = approvalQuery.data
  const applicationId = approval?.applicationId && isUuid(approval.applicationId) ? approval.applicationId : null
  const assessmentId = approval?.creditAssessmentId && isUuid(approval.creditAssessmentId) ? approval.creditAssessmentId : null
  const matrixId = approval?.matrixId && isUuid(approval.matrixId) ? approval.matrixId : null

  const applicationQuery = useQuery({
    queryKey: ['approval-application', applicationId],
    queryFn: () => getApprovalApplication(applicationId ?? ''),
    enabled: applicationId != null && canReadApplication,
  })
  const customerId = applicationQuery.data?.customerId && isUuid(applicationQuery.data.customerId) ? applicationQuery.data.customerId : null
  const productId = applicationQuery.data?.productId && isUuid(applicationQuery.data.productId) ? applicationQuery.data.productId : null
  const customerQuery = useQuery({
    queryKey: ['approval-customer', customerId],
    queryFn: () => getApprovalCustomer(customerId ?? ''),
    enabled: customerId != null && canReadCustomer,
  })
  const assessmentQuery = useQuery({
    queryKey: ['approval-assessment', assessmentId],
    queryFn: () => getApprovalAssessment(assessmentId ?? ''),
    enabled: assessmentId != null && canReadCredit,
  })
  const productQuery = useQuery({
    queryKey: ['approval-product', productId],
    queryFn: () => getApprovalProduct(productId ?? ''),
    enabled: productId != null && canReadProduct,
  })
  const collateralQuery = useQuery({
    queryKey: ['approval-collaterals', applicationId],
    queryFn: () => listApprovalCollaterals(applicationId ?? ''),
    enabled: applicationId != null && canReadCollateral,
  })
  const guarantorQuery = useQuery({
    queryKey: ['approval-guarantors', applicationId],
    queryFn: () => listApprovalGuarantors(applicationId ?? ''),
    enabled: applicationId != null && canReadGuarantors,
  })
  const matrixQuery = useQuery({
    queryKey: ['approval-matrix', matrixId],
    queryFn: () => getApprovalMatrix(matrixId ?? ''),
    enabled: matrixId != null && manageMatrix,
  })
  const delegationQuery = useQuery({
    queryKey: ['approval-delegations', user?.id ?? 'self'],
    queryFn: () => listDelegations(user?.id),
    enabled: manageMatrix && user?.id != null,
  })

  if (!id) {
    return <ErrorState title="Approval not found" message="The approval id is not valid." />
  }

  function refresh() {
    void queryClient.invalidateQueries({ queryKey: ['approval', id] })
    void queryClient.invalidateQueries({ queryKey: ['approval-history', id] })
    void queryClient.invalidateQueries({ queryKey: ['approval-queue'] })
    void queryClient.invalidateQueries({ queryKey: ['approval-application', applicationId] })
    void queryClient.invalidateQueries({ queryKey: ['approval-delegations'] })
  }

  return (
    <QueryState
      isLoading={approvalQuery.isLoading}
      error={approvalQuery.error}
      onRetry={() => {
        void approvalQuery.refetch()
      }}
      loadingLabel="Loading the approval"
    >
      {approval ? (
        <ApprovalWorkspaceContext.Provider
          value={{
            approval,
            history: historyQuery.data ?? [],
            historyError: historyQuery.error ? formErrorMessage(historyQuery.error, 'The approval history could not be loaded.') : null,
            application: applicationQuery.data ?? null,
            applicationError: applicationQuery.error
              ? formErrorMessage(applicationQuery.error, 'The application could not be loaded.')
              : null,
            applicationLoading: applicationId != null && canReadApplication && applicationQuery.isLoading,
            canReadApplication,
            customer: customerQuery.data ?? null,
            customerError: customerQuery.error ? formErrorMessage(customerQuery.error, 'The customer could not be loaded.') : null,
            customerLoading: customerId != null && canReadCustomer && customerQuery.isLoading,
            canReadCustomer,
            assessment: assessmentQuery.data ?? null,
            assessmentError: assessmentQuery.error
              ? formErrorMessage(assessmentQuery.error, 'The credit assessment could not be loaded.')
              : null,
            assessmentLoading: assessmentId != null && canReadCredit && assessmentQuery.isLoading,
            canReadCredit,
            product: productQuery.data ?? null,
            productError: productQuery.error ? formErrorMessage(productQuery.error, 'The loan product could not be loaded.') : null,
            productLoading: productId != null && canReadProduct && productQuery.isLoading,
            canReadProduct,
            collaterals: collateralQuery.data ?? null,
            collateralError: collateralQuery.error
              ? formErrorMessage(collateralQuery.error, 'The collateral register could not be loaded.')
              : null,
            collateralLoading: applicationId != null && canReadCollateral && collateralQuery.isLoading,
            canReadCollateral,
            guarantors: guarantorQuery.data ?? null,
            guarantorError: guarantorQuery.error
              ? formErrorMessage(guarantorQuery.error, 'The guarantor register could not be loaded.')
              : null,
            guarantorLoading: applicationId != null && canReadGuarantors && guarantorQuery.isLoading,
            canReadGuarantors,
            matrix: matrixQuery.data ?? null,
            matrixError: matrixQuery.error ? formErrorMessage(matrixQuery.error, 'The approval matrix could not be loaded.') : null,
            matrixLoading: manageMatrix && matrixId != null && matrixQuery.isLoading,
            delegations: delegationQuery.data ?? null,
            delegationsError: delegationQuery.error
              ? formErrorMessage(delegationQuery.error, 'Delegated limits could not be loaded.')
              : null,
            delegationsLoading: manageMatrix && delegationQuery.isLoading,
            canManageMatrix: manageMatrix,
            actorId: user?.id ?? null,
            roles: user?.roles ?? [],
            permissions,
            refresh,
          }}
        >
          <Stack spacing={1}>
            <ApprovalSectionNav />
            <Outlet />
          </Stack>
        </ApprovalWorkspaceContext.Provider>
      ) : null}
    </QueryState>
  )
}
