import { Alert, Stack, Typography } from '@mui/material'
import { Link as RouterLink } from 'react-router'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { VersionView } from '../components/VersionView'
import { textOr } from '../display'
import { useProductWorkspace } from '../hooks/product-context'

export function ProductDetailsPage() {
  useDocumentTitle('Loan product details')
  const { product } = useProductWorkspace()
  const version = product.currentVersion

  if (!version) {
    return <Alert severity="warning">The product service did not return a version for this product.</Alert>
  }

  return (
    <Stack spacing={2}>
      <Typography variant="h3" component="h2">Product details</Typography>
      {product.pendingVersionId ? (
        <Alert severity="warning">
          An unpublished {textOr(product.pendingVersionStatus)} version is waiting. The version on this page stays in force until that version is approved and activated.{' '}
          <RouterLink to={`/staff/loan-products/${product.id}/versions/${product.pendingVersionId}`}>View the unpublished version</RouterLink>
        </Alert>
      ) : null}
      <VersionView product={product} version={version} />
    </Stack>
  )
}
