import { Stack, Typography } from '@mui/material'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Outlet, useParams } from 'react-router'
import { ErrorState } from '../../../components/feedback/ErrorState'
import { StatusChip } from '../../../components/feedback/StatusChip'
import { hasPermission } from '../../../utils/permissions'
import { isUuid } from '../../../utils/ids'
import { useAuth } from '../../authentication/hooks/useAuth'
import { ProductSectionNav } from '../components/ProductSectionNav'
import { QueryState } from '../components/QueryState'
import { textOr } from '../display'
import { ProductWorkspaceContext } from '../hooks/product-context'
import { optionLabel, CATEGORIES } from '../labels'
import { getLoanProduct, listLoanProductVersions } from '../services'
import { resolveEditTarget } from '../workflow'

export function ProductWorkspace() {
  const { productId } = useParams()
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const id = productId && isUuid(productId) ? productId : null
  const productQuery = useQuery({
    queryKey: ['loan-product', id],
    queryFn: () => getLoanProduct(id ?? ''),
    enabled: id != null,
  })
  const versionsQuery = useQuery({
    queryKey: ['loan-product-versions', id],
    queryFn: () => listLoanProductVersions(id ?? ''),
    enabled: id != null,
  })

  if (!id) {
    return <ErrorState title="Product not found" message="The product id is not valid." />
  }

  const loading = productQuery.isLoading || versionsQuery.isLoading
  const error = productQuery.error ?? versionsQuery.error
  const product = productQuery.data
  const versions = versionsQuery.data ?? []

  function refresh() {
    void queryClient.invalidateQueries({ queryKey: ['loan-product', id] })
    void queryClient.invalidateQueries({ queryKey: ['loan-product-versions', id] })
    void queryClient.invalidateQueries({ queryKey: ['loan-products'] })
  }

  return (
    <QueryState
      isLoading={loading}
      error={error}
      onRetry={() => {
        void productQuery.refetch()
        void versionsQuery.refetch()
      }}
      loadingLabel="Loading the loan product"
    >
      {product ? (
        <ProductWorkspaceContext.Provider
          value={{
            product,
            versions,
            actorId: user?.id ?? null,
            canManage: hasPermission(user?.permissions, 'LOAN_PRODUCT_MANAGE'),
            canApprove: hasPermission(user?.permissions, 'LOAN_PRODUCT_APPROVE'),
            editTarget: resolveEditTarget(product, versions, user?.id ?? null),
            refresh,
          }}
        >
          <Stack spacing={1} sx={{ mb: 2 }}>
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
              <Typography variant="h2" component="h1">
                {textOr(product.currentVersion?.productName, textOr(product.productCode, 'Loan product'))}
              </Typography>
              {product.status ? <StatusChip status={product.status} /> : null}
            </Stack>
            <Typography color="text.secondary">
              {textOr(product.productCode)} · {optionLabel(CATEGORIES, product.category)}
            </Typography>
          </Stack>
          <ProductSectionNav />
          <Outlet />
        </ProductWorkspaceContext.Provider>
      ) : null}
    </QueryState>
  )
}
