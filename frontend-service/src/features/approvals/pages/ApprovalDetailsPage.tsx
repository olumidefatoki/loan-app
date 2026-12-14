import { Alert, Button, Stack, Table, TableBody, TableCell, TableHead, TableRow, Typography } from '@mui/material'
import { Link as RouterLink } from 'react-router'
import { CustomerSummaryCard } from '../../../components/common/CustomerSummaryCard'
import { LoanSummaryCard } from '../../../components/common/LoanSummaryCard'
import { StatusChip } from '../../../components/feedback/StatusChip'
import { hasPermission } from '../../../utils/permissions'
import { useAuth } from '../../authentication/hooks/useAuth'
import { ApprovalSection } from '../components/ApprovalSection'
import { AuthorityPanel } from '../components/AuthorityPanel'
import { FactList } from '../components/FactList'
import { asDecimal } from '../decimals'
import { moneyText, rateText, stageLabel, tenorText, textOr, yesNo } from '../display'
import { useApprovalWorkspace } from '../hooks/approval-context'

export function ApprovalDetailsPage() {
  const workspace = useApprovalWorkspace()
  const { user } = useAuth()
  const {
    approval,
    application,
    applicationError,
    applicationLoading,
    canReadApplication,
    customer,
    customerError,
    customerLoading,
    canReadCustomer,
    product,
    productError,
    productLoading,
    canReadProduct,
  } = workspace
  const currency = application?.currencyCode ?? approval.currencyCode ?? 'NGN'
  const pinnedVersionId = application?.productVersionId
  const currentVersion = product?.currentVersion
  const versionMatches = Boolean(pinnedVersionId && currentVersion?.id && pinnedVersionId === currentVersion.id)
  const applicationRate = asDecimal(application?.interestRate)
  const schedule = application?.schedule ?? []
  const canOpenApplication = hasPermission(user?.permissions, 'LOAN_APPLICATION_VIEW') && Boolean(approval.applicationId)

  return (
    <ApprovalSection
      title="Application approval"
      description="Customer, facility, and authority details for this approval. Figures come from the services that own them."
    >
      {approval.automated ? (
        <Alert severity="success">The approval service completed this request without a manual decision.</Alert>
      ) : null}
      {approval.exceptionId ? (
        <Alert severity="info">This request is tied to exception {approval.exceptionId}.</Alert>
      ) : null}
      {approval.decision ? (
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
          <StatusChip status={approval.decision} />
          <Typography>{textOr(approval.decisionReason, 'No decision comment was stored.')}</Typography>
        </Stack>
      ) : null}
      {applicationError ? <Alert severity="warning">{applicationError}</Alert> : null}
      {customerError ? <Alert severity="warning">{customerError}</Alert> : null}
      {productError ? <Alert severity="warning">{productError}</Alert> : null}
      <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
        {customer ? (
          <CustomerSummaryCard
            customer={{
              name: textOr(customer.displayName, 'Customer'),
              customerType: customer.customerType,
              status: customer.status,
              reference: customer.customerReference,
            }}
          />
        ) : (
          <Alert severity="info">
            {customerLoading || applicationLoading
              ? 'Loading the customer.'
              : canReadCustomer
                ? 'Customer details appear when the application names a customer.'
                : 'Customer details require permission to view customers.'}
          </Alert>
        )}
        {asDecimal(approval.amount) ? (
          <LoanSummaryCard
            loan={{
              productName: textOr(application?.productName, 'Loan application'),
              amount: asDecimal(approval.amount) ?? '0',
              currency,
              status: approval.status,
              reference: approval.reference,
            }}
          />
        ) : null}
      </Stack>
      {!canReadApplication ? (
        <Alert severity="info">The application record requires permission to read loan applications. The approval still shows the application id.</Alert>
      ) : null}
      <FactList
        group="approval-application"
        figures={[
          { label: 'Application reference', value: textOr(application?.reference) },
          { label: 'Application id', value: textOr(approval.applicationId) },
          { label: 'Customer', value: textOr(customer?.displayName, textOr(application?.customerId, 'Not supplied')) },
          { label: 'Requested amount', value: moneyText(approval.amount, currency) },
          { label: 'Loan product', value: textOr(application?.productName) },
          { label: 'Product code', value: textOr(application?.productCode) },
          { label: 'Tenor', value: tenorText(application?.tenure, application?.tenureUnit) },
          { label: 'Repayment frequency', value: stageLabel(application?.repaymentFrequency) },
          {
            label: 'Interest rate',
            value: applicationRate
              ? rateText(applicationRate)
              : productLoading
                ? 'Loading the product interest rate.'
                : versionMatches
                  ? rateText(currentVersion?.interestRate)
                  : canReadProduct
                    ? pinnedVersionId
                      ? 'The product response is for a different version than the one pinned on the application.'
                      : 'Not supplied'
                    : 'The product interest rate requires permission to read loan products.',
          },
          { label: 'Interest method', value: versionMatches ? textOr(currentVersion?.interestMethod) : 'Not supplied' },
          { label: 'Application revision', value: textOr(approval.applicationRevision) },
          { label: 'Correction open', value: yesNo(application?.correctionOpen) },
        ]}
      />
      {canOpenApplication ? (
        <Button component={RouterLink} to={`/staff/applications/${approval.applicationId}`} variant="outlined">
          Open application
        </Button>
      ) : null}
      <Typography variant="h3" component="h2">
        Repayment schedule
      </Typography>
      {schedule.length === 0 ? (
        <Typography color="text.secondary">
          This approval does not include a repayment schedule. The loan offer service returns a schedule after an offer is generated.
        </Typography>
      ) : (
        <Table aria-label="Repayment schedule preview">
          <TableHead>
            <TableRow>
              <TableCell>Instalment</TableCell>
              <TableCell>Due</TableCell>
              <TableCell>Principal</TableCell>
              <TableCell>Interest</TableCell>
              <TableCell>Amount</TableCell>
              <TableCell>Closing balance</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {schedule.map((line) => (
              <TableRow key={`${line.instalmentNumber}-${line.dueDate}`}>
                <TableCell>{textOr(line.instalmentNumber)}</TableCell>
                <TableCell>{textOr(line.dueDate)}</TableCell>
                <TableCell>{moneyText(line.principalDue, currency)}</TableCell>
                <TableCell>{moneyText(line.interestDue, currency)}</TableCell>
                <TableCell>{moneyText(line.instalmentAmount, currency)}</TableCell>
                <TableCell>{moneyText(line.closingBalance, currency)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
      <AuthorityPanel />
    </ApprovalSection>
  )
}
