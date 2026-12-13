import { Alert, Stack, Table, TableBody, TableCell, TableHead, TableRow, Typography } from '@mui/material'
import { Link as RouterLink, useParams } from 'react-router'
import { StatusChip } from '../../../components/feedback/StatusChip'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { VersionView } from '../components/VersionView'
import { moneyLabel, rateLabel, textOr, whenLabel } from '../display'
import { useProductWorkspace } from '../hooks/product-context'

export function ProductVersionsPage() {
  useDocumentTitle('Product version history')
  const { product, versions } = useProductWorkspace()

  return (
    <Stack spacing={2}>
      <Typography variant="h3" component="h2">Version history</Typography>
      <Alert severity="info">
        Every version stays visible, including terms that booked loans still use. Opening a version here does not change it.
      </Alert>
      {versions.length === 0 ? (
        <Typography color="text.secondary">The product service did not return any versions.</Typography>
      ) : (
        <Table aria-label="Product version history">
          <TableHead>
            <TableRow>
              <TableCell>Version</TableCell>
              <TableCell>Status</TableCell>
              <TableCell>Interest</TableCell>
              <TableCell>Maximum amount</TableCell>
              <TableCell>Effective from</TableCell>
              <TableCell>Effective to</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {versions.map((version) => (
              <TableRow key={version.id ?? version.versionNumber}>
                <TableCell>
                  {version.id ? (
                    <RouterLink to={`/staff/loan-products/${product.id}/versions/${version.id}`}>
                      {textOr(version.versionNumber)}
                    </RouterLink>
                  ) : (
                    textOr(version.versionNumber)
                  )}
                </TableCell>
                <TableCell>{version.status ? <StatusChip status={version.status} /> : 'Not supplied'}</TableCell>
                <TableCell>{rateLabel(version.interestRate)}</TableCell>
                <TableCell>{moneyLabel(version.maximumAmount, version.currencyCode || 'NGN')}</TableCell>
                <TableCell>{whenLabel(version.effectiveFrom)}</TableCell>
                <TableCell>{whenLabel(version.effectiveTo)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </Stack>
  )
}

export function ProductVersionPage() {
  useDocumentTitle('Product version')
  const { versionId } = useParams()
  const { product, versions } = useProductWorkspace()
  const version = versions.find((item) => item.id === versionId)

  if (!version) {
    return <Alert severity="warning">That version is not in the history returned for this product.</Alert>
  }

  return (
    <Stack spacing={2}>
      <Typography variant="h3" component="h2">Version {textOr(version.versionNumber)}</Typography>
      <VersionView product={product} version={version} historical />
    </Stack>
  )
}
