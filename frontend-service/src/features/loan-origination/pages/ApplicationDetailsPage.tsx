import { Alert, Stack, Typography } from '@mui/material'
import { Link as RouterLink } from 'react-router'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { FactsList } from '../../customers/components/FactsList'
import { moneyLabel, textOr } from '../../loan-products/display'
import { DocumentChecklist } from '../components/DocumentChecklist'
import { applicationFacts, financialFacts } from '../display'
import { useApplicationWorkspace } from '../hooks'
import { applicationPath } from '../workflow'

export function ApplicationDetailsPage() {
  const { portal, application, editable } = useApplicationWorkspace()
  useDocumentTitle(application.reference ? `Application ${application.reference}` : 'Application details')
  const currency = application.currencyCode || 'NGN'
  const obligations = application.obligations ?? []
  const guarantors = application.guarantors ?? []
  const collaterals = application.collaterals ?? []

  return (
    <Stack spacing={3}>
      {application.correctionOpen ? (
        <Alert severity="info">
          The bank asked for more information. {textOr(application.decisionReason, 'Update the draft and submit it again.')}{' '}
          <RouterLink to={applicationPath(portal, application.id ?? '', 'information-request')}>Read the request</RouterLink>
        </Alert>
      ) : null}
      {editable ? (
        <Alert severity="info">
          This application is still open for changes.{' '}
          <RouterLink to={applicationPath(portal, application.id ?? '', 'edit')}>Continue the application</RouterLink>
        </Alert>
      ) : (
        <Alert severity="info">The status on this page is the status recorded by the bank.</Alert>
      )}
      <Typography variant="h3" component="h2">
        Application details
      </Typography>
      <FactsList facts={applicationFacts(application)} group="application-details" />
      <Typography variant="h3" component="h2">
        {application.customerSegment === 'SME' ? 'Business financial information' : 'Applicant financial information'}
      </Typography>
      <FactsList facts={financialFacts(application)} group="application-financials" />
      {obligations.length > 0 ? (
        <Stack spacing={1}>
          <Typography sx={{ fontWeight: 600 }}>Existing obligations</Typography>
          {obligations.map((item, index) => (
            <Typography key={`${item.lender ?? 'lender'}-${index}`}>
              {textOr(item.lender)} · balance {moneyLabel(item.outstandingBalance, currency)} · monthly {moneyLabel(item.monthlyRepayment, currency)}
            </Typography>
          ))}
        </Stack>
      ) : null}
      {guarantors.length > 0 ? (
        <Stack spacing={1}>
          <Typography sx={{ fontWeight: 600 }}>Guarantors</Typography>
          {guarantors.map((item) => (
            <Typography key={item.id ?? item.fullName}>
              {textOr(item.fullName)} · {textOr(item.relationship)} · {textOr(item.phoneNumber)}
            </Typography>
          ))}
        </Stack>
      ) : null}
      {collaterals.length > 0 ? (
        <Stack spacing={1}>
          <Typography sx={{ fontWeight: 600 }}>Collateral</Typography>
          {collaterals.map((item) => (
            <Typography key={item.id ?? item.collateralType}>
              {textOr(item.collateralType)} · {moneyLabel(item.estimatedValue, currency)} · {textOr(item.ownerName)}
            </Typography>
          ))}
        </Stack>
      ) : null}
      <Typography variant="h3" component="h2">
        Documents
      </Typography>
      <DocumentChecklist documents={application.documents} />
    </Stack>
  )
}
