import { Alert, Stack, Typography } from '@mui/material'
import { useNavigate } from 'react-router'
import { ErrorState } from '../../../components/feedback/ErrorState'
import { useProductWorkspace } from '../hooks/product-context'
import { formFromVersion, toTerms, toVersionRequest } from '../payload'
import type { ProductSection } from '../sections'
import { openLoanProductVersion, updateLoanProduct } from '../services'
import { ProductTermsForm } from './ProductTermsForm'

type ProductEditorProps = {
  section: ProductSection
  title: string
  description: string
}

export function ProductEditor({ section, title, description }: ProductEditorProps) {
  const navigate = useNavigate()
  const { product, canManage, editTarget, refresh } = useProductWorkspace()
  const productId = product.id ?? ''

  if (!canManage) {
    return (
      <ErrorState
        title="You do not have access"
        message="Creating and editing a loan product requires permission to manage loan products."
      />
    )
  }

  if (editTarget.mode === 'locked') {
    return (
      <Stack spacing={2}>
        <Typography variant="h3" component="h2">{title}</Typography>
        <Alert severity="info">{editTarget.reason}</Alert>
      </Stack>
    )
  }

  const initialValues = formFromVersion(product, editTarget.version)
  const submitLabel = editTarget.mode === 'open' ? 'Open new version' : 'Save draft'

  return (
    <Stack spacing={2}>
      <Stack spacing={0.5}>
        <Typography variant="h3" component="h2">{title}</Typography>
        <Typography color="text.secondary">{description}</Typography>
      </Stack>
      <ProductTermsForm
        key={`${editTarget.mode}-${editTarget.version.id ?? 'version'}-${section}`}
        mode={editTarget.mode}
        section={section}
        initialValues={initialValues}
        submitLabel={submitLabel}
        onSave={async (values) => {
          if (editTarget.mode === 'open') {
            await openLoanProductVersion(productId, toVersionRequest(values))
          } else {
            await updateLoanProduct(productId, toTerms(values))
          }
          refresh()
          await navigate(`/staff/loan-products/${productId}`)
        }}
      />
    </Stack>
  )
}
