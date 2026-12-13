import { useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router'
import { ErrorState } from '../../../components/feedback/ErrorState'
import { PageHeader } from '../../../components/navigation/PageHeader'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { hasPermission } from '../../../utils/permissions'
import { useAuth } from '../../authentication/hooks/useAuth'
import { ProductTermsForm } from '../components/ProductTermsForm'
import { toCreateRequest } from '../payload'
import { emptyProductForm } from '../schemas'
import { createLoanProduct } from '../services'

export function ProductCreatePage() {
  useDocumentTitle('Create loan product')
  const { user } = useAuth()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const canManage = hasPermission(user?.permissions, 'LOAN_PRODUCT_MANAGE')

  if (!canManage) {
    return (
      <ErrorState
        title="You do not have access"
        message="Creating a loan product requires permission to manage loan products."
      />
    )
  }

  return (
    <>
      <PageHeader
        title="Create loan product"
        description="This stores a draft. Customers cannot select it until a different officer approves and activates it."
        breadcrumbs={[{ label: 'Loan products', to: '/staff/loan-products' }, { label: 'Create' }]}
      />
      <ProductTermsForm
        mode="create"
        section="all"
        initialValues={emptyProductForm()}
        submitLabel="Create draft"
        onSave={async (values) => {
          const created = await createLoanProduct(toCreateRequest(values))
          void queryClient.invalidateQueries({ queryKey: ['loan-products'] })
          if (!created.id) {
            throw new Error('The product service did not return a product id')
          }
          await navigate(`/staff/loan-products/${created.id}`)
        }}
      />
    </>
  )
}
