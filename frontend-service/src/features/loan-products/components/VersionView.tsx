import { Alert, Stack, Table, TableBody, TableCell, TableHead, TableRow, Typography } from '@mui/material'
import { StatusChip } from '../../../components/feedback/StatusChip'
import {
  feeCalculationLabel,
  feeTypeLabel,
  feeValueLabel,
  rateLabel,
  textOr,
  versionFacts,
  yesNo,
} from '../display'
import type { LoanProduct, LoanProductVersion } from '../types'
import { ProductFacts } from './ProductFacts'

type VersionViewProps = {
  product: LoanProduct
  version: LoanProductVersion
  historical?: boolean
}

export function VersionView({ product, version, historical = false }: VersionViewProps) {
  const currency = version.currencyCode || 'NGN'
  const unpublished = version.status === 'DRAFT' || version.status === 'PENDING_APPROVAL' || version.status === 'APPROVED'
  const fees = version.fees ?? []
  const documents = version.documents ?? []
  const rules = version.eligibilityRules ?? []
  const collateral = version.collateralRules ?? []
  const steps = version.approvalRules ?? []

  return (
    <Stack spacing={2}>
      {historical ? (
        <Alert severity="info">
          {unpublished
            ? 'This version is not in force. Change the draft from Edit. This screen does not save it, so loans already booked keep their original version.'
            : `Version ${textOr(version.versionNumber)} stays as it was recorded. Loans booked on it keep these terms. A later version does not rewrite it.`}
        </Alert>
      ) : (
        <Alert severity="info">
          This is the version in force for {textOr(product.productCode)}. New terms are saved as a draft and apply to new lending only after approval and activation.
        </Alert>
      )}
      <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
        {version.status ? <StatusChip status={version.status} /> : null}
        <Typography color="text.secondary">Version {textOr(version.versionNumber)}</Typography>
      </Stack>
      <ProductFacts facts={versionFacts(version)} group={`version-${version.id ?? version.versionNumber ?? 'current'}`} />
      <Typography variant="h3" component="h2">Fees</Typography>
      {fees.length === 0 ? (
        <Typography color="text.secondary">No fees are stored on this version.</Typography>
      ) : (
        <Table aria-label="Product fees">
          <TableHead>
            <TableRow>
              <TableCell>Type</TableCell>
              <TableCell>Name</TableCell>
              <TableCell>Calculation</TableCell>
              <TableCell>Value</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {fees.map((fee) => (
              <TableRow key={fee.id ?? `${fee.feeType}-${fee.name}`}>
                <TableCell>{feeTypeLabel(fee.feeType)}</TableCell>
                <TableCell>{textOr(fee.name)}</TableCell>
                <TableCell>{feeCalculationLabel(fee.calculation)}</TableCell>
                <TableCell>{feeValueLabel(fee, currency)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
      <Typography variant="h3" component="h2">Eligibility and documents</Typography>
      {rules.length === 0 ? <Typography color="text.secondary">No eligibility rules are stored on this version.</Typography> : (
        <Table aria-label="Eligibility rules">
          <TableHead>
            <TableRow>
              <TableCell>Code</TableCell>
              <TableCell>Description</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {rules.map((rule) => (
              <TableRow key={rule.id ?? rule.ruleCode}>
                <TableCell>{textOr(rule.ruleCode)}</TableCell>
                <TableCell>{textOr(rule.description)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
      {documents.length === 0 ? <Typography color="text.secondary">No documents are required by this version.</Typography> : (
        <Table aria-label="Required documents">
          <TableHead>
            <TableRow>
              <TableCell>Code</TableCell>
              <TableCell>Name</TableCell>
              <TableCell>Required</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {documents.map((document) => (
              <TableRow key={document.id ?? document.documentCode}>
                <TableCell>{textOr(document.documentCode)}</TableCell>
                <TableCell>{textOr(document.documentName)}</TableCell>
                <TableCell>{yesNo(document.required)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
      <Typography variant="h3" component="h2">Collateral</Typography>
      {collateral.length === 0 ? <Typography color="text.secondary">This version has no collateral rules.</Typography> : (
        <Table aria-label="Collateral requirements">
          <TableHead>
            <TableRow>
              <TableCell>Type</TableCell>
              <TableCell>Description</TableCell>
              <TableCell>Mandatory</TableCell>
              <TableCell>Coverage</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {collateral.map((rule) => (
              <TableRow key={rule.id ?? rule.collateralType}>
                <TableCell>{textOr(rule.collateralType)}</TableCell>
                <TableCell>{textOr(rule.description)}</TableCell>
                <TableCell>{yesNo(rule.mandatory)}</TableCell>
                <TableCell>{rateLabel(rule.minimumCoveragePercent)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
      <Typography variant="h3" component="h2">Booking approval steps</Typography>
      {steps.length === 0 ? <Typography color="text.secondary">This version does not add booking approval steps.</Typography> : (
        <Table aria-label="Booking approval steps">
          <TableHead>
            <TableRow>
              <TableCell>Step</TableCell>
              <TableCell>Role</TableCell>
              <TableCell>Description</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {steps.map((step) => (
              <TableRow key={step.id ?? step.stepOrder}>
                <TableCell>{textOr(step.stepOrder)}</TableCell>
                <TableCell>{textOr(step.roleCode)}</TableCell>
                <TableCell>{textOr(step.description)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </Stack>
  )
}
