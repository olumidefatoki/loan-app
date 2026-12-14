import { Alert, Stack, Table, TableBody, TableCell, TableHead, TableRow, Typography } from '@mui/material'
import { ApprovalSection } from '../components/ApprovalSection'
import { FactList } from '../components/FactList'
import { asDecimal } from '../decimals'
import { moneyText, textOr, yesNo } from '../display'
import { useApprovalWorkspace } from '../hooks/approval-context'

export function CollateralSummaryPage() {
  const {
    application,
    collaterals,
    collateralError,
    collateralLoading,
    canReadCollateral,
    guarantors,
    guarantorError,
    guarantorLoading,
    canReadGuarantors,
  } = useApprovalWorkspace()
  const currency = application?.currencyCode ?? 'NGN'
  const declaredCollateral = application?.collaterals ?? []
  const declaredGuarantors = application?.guarantors ?? []
  const pledged = collaterals?.items ?? []

  return (
    <ApprovalSection
      title="Collateral and guarantors"
      description="Security declared on the application, and the collateral register when your role can read it."
    >
      {collateralError ? <Alert severity="warning">{collateralError}</Alert> : null}
      {guarantorError ? <Alert severity="warning">{guarantorError}</Alert> : null}
      <Typography variant="h3" component="h2">
        Declared on the application
      </Typography>
      {declaredCollateral.length === 0 ? (
        <Typography color="text.secondary">The application does not list collateral.</Typography>
      ) : (
        <Table aria-label="Collateral declared on the application">
          <TableHead>
            <TableRow>
              <TableCell>Type</TableCell>
              <TableCell>Description</TableCell>
              <TableCell>Owner</TableCell>
              <TableCell>Estimated value</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {declaredCollateral.map((item) => (
              <TableRow key={item.id ?? item.description}>
                <TableCell>{textOr(item.collateralType)}</TableCell>
                <TableCell>{textOr(item.description)}</TableCell>
                <TableCell>{textOr(item.ownerName)}</TableCell>
                <TableCell>{moneyText(item.estimatedValue, application?.currencyCode ?? 'NGN')}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
      {declaredGuarantors.length === 0 ? (
        <Typography color="text.secondary">The application does not list guarantors.</Typography>
      ) : (
        <Table aria-label="Guarantors declared on the application">
          <TableHead>
            <TableRow>
              <TableCell>Name</TableCell>
              <TableCell>Relationship</TableCell>
              <TableCell>Occupation</TableCell>
              <TableCell>Phone</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {declaredGuarantors.map((item) => (
              <TableRow key={item.id ?? item.fullName}>
                <TableCell>{textOr(item.fullName)}</TableCell>
                <TableCell>{textOr(item.relationship)}</TableCell>
                <TableCell>{textOr(item.occupation)}</TableCell>
                <TableCell>{textOr(item.phoneNumber)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
      <Typography variant="h3" component="h2">
        Collateral register
      </Typography>
      {!canReadCollateral ? (
        <Alert severity="info">The collateral register requires collateral or loan application view permission.</Alert>
      ) : collateralLoading ? (
        <Alert severity="info">Loading the collateral register.</Alert>
      ) : collaterals ? (
        <Stack spacing={2}>
          <FactList
            group="collateral-cover"
            figures={[
              { label: 'Facility amount', value: moneyText(collaterals.facilityAmount, currency) },
              { label: 'Total allocated', value: moneyText(collaterals.totalAllocated, currency) },
              { label: 'Coverage ratio', value: textOr(asDecimal(collaterals.coverageRatio)) },
            ]}
          />
          {pledged.length === 0 ? (
            <Typography color="text.secondary">No collateral is allocated to this application.</Typography>
          ) : (
            <Table aria-label="Allocated collateral">
              <TableHead>
                <TableRow>
                  <TableCell>Reference</TableCell>
                  <TableCell>Type</TableCell>
                  <TableCell>Allocated</TableCell>
                  <TableCell>Eligible value</TableCell>
                  <TableCell>Status</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {pledged.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell>{textOr(item.collateralReference)}</TableCell>
                    <TableCell>{textOr(item.collateralType)}</TableCell>
                    <TableCell>{moneyText(item.allocatedAmount, currency)}</TableCell>
                    <TableCell>{moneyText(item.eligibleLendingValue, currency)}</TableCell>
                    <TableCell>{textOr(item.collateralStatus)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </Stack>
      ) : (
        <Typography color="text.secondary">The collateral register has not returned a position for this application.</Typography>
      )}
      <Typography variant="h3" component="h2">
        Guarantor register
      </Typography>
      {!canReadGuarantors ? (
        <Alert severity="info">The guarantor register requires guarantor view permission.</Alert>
      ) : guarantorLoading ? (
        <Alert severity="info">Loading the guarantor register.</Alert>
      ) : (guarantors ?? []).length === 0 ? (
        <Typography color="text.secondary">No guarantor is linked in the register.</Typography>
      ) : (
        <Table aria-label="Linked guarantors">
          <TableHead>
            <TableRow>
              <TableCell>Name</TableCell>
              <TableCell>Relationship</TableCell>
              <TableCell>Verification</TableCell>
              <TableCell>Acceptance</TableCell>
              <TableCell>Consent</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {(guarantors ?? []).map((item) => (
              <TableRow key={item.id}>
                <TableCell>{textOr(item.fullName)}</TableCell>
                <TableCell>{textOr(item.relationship)}</TableCell>
                <TableCell>{textOr(item.verificationStatus)}</TableCell>
                <TableCell>{textOr(item.acceptanceStatus)}</TableCell>
                <TableCell>{yesNo(item.consentRecorded)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </ApprovalSection>
  )
}
