import { Alert, Stack, Typography } from '@mui/material'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { FactsList } from '../components/FactsList'
import { useCustomerBundle } from '../hooks/useCustomerBundle'
import { maskValue } from '../../../utils/mask'
import { formatDate, labelOf, maskedContact, moneyText, textOr, yearsInOperation, yesNo } from '../labels'

function addressLine(line1: string, line2: string | null, city: string, state: string): string {
  return [line1, line2, city, state].filter((part) => part && part.trim().length > 0).join(', ')
}

export function CustomerProfilePage() {
  useDocumentTitle('Customer profile')
  const bundle = useCustomerBundle()
  const customer = bundle.customer
  if (!customer) {
    return null
  }

  const residential = (customer.addresses ?? []).find((address) => address.addressType === 'RESIDENTIAL')
  const business = (customer.addresses ?? []).find((address) => address.addressType === 'BUSINESS')

  return (
    <Stack spacing={3}>
      <FactsList
        group="customer-header"
        facts={[
          { label: 'Reference', value: customer.customerReference },
          { label: 'Type', value: labelOf(customer.customerType) },
          { label: 'Category', value: labelOf(customer.category) },
          { label: 'Contact', value: maskedContact(customer.email, customer.phoneNumber) },
          { label: 'Branch', value: textOr(customer.branchId) },
          { label: 'Risk classification', value: labelOf(customer.riskClassification) },
          { label: 'Blacklisted', value: yesNo(customer.blacklisted) },
          { label: 'Blacklist reason', value: textOr(customer.blacklistReason) },
          { label: 'Compliance hold', value: yesNo(customer.complianceHold) },
          { label: 'Compliance hold reason', value: textOr(customer.complianceHoldReason) },
          { label: 'Disbursement allowed', value: yesNo(customer.disbursementAllowed) },
          {
            label: 'Disbursement blocks',
            value: customer.disbursementBlockedReasons && customer.disbursementBlockedReasons.length > 0
              ? customer.disbursementBlockedReasons.join(', ')
              : '—',
          },
        ]}
      />
      {customer.individual ? (
        <Stack spacing={1}>
          <Typography variant="h3" component="h2">Individual profile</Typography>
          <FactsList
            group="individual-profile"
            facts={[
              { label: 'Legal name', value: customer.individual.fullName },
              { label: 'Date of birth', value: formatDate(customer.individual.dateOfBirth) },
              { label: 'BVN', value: textOr(customer.individual.bvnMasked) },
              { label: 'NIN', value: textOr(customer.individual.ninMasked) },
              { label: 'Employment', value: labelOf(customer.individual.employmentStatus) },
              { label: 'Employer', value: textOr(customer.individual.employerName) },
              { label: 'Occupation', value: textOr(customer.individual.occupation) },
              { label: 'Monthly income', value: moneyText(customer.individual.monthlyIncome) },
              { label: 'Monthly expenses', value: moneyText(customer.individual.monthlyExpenses) },
              { label: 'Next of kin', value: customer.individual.nextOfKinName },
              { label: 'Relationship', value: customer.individual.nextOfKinRelationship },
              { label: 'Next of kin phone', value: maskedContact(null, customer.individual.nextOfKinPhone) },
            ]}
          />
        </Stack>
      ) : null}
      {customer.sme ? (
        <Stack spacing={1}>
          <Typography variant="h3" component="h2">SME profile</Typography>
          <FactsList
            group="sme-profile"
            facts={[
              { label: 'Registered business name', value: customer.sme.registeredBusinessName },
              { label: 'Trading name', value: textOr(customer.sme.tradingName) },
              { label: 'CAC registration number', value: maskValue(customer.sme.cacRegistrationNumber) },
              { label: 'Business type', value: labelOf(customer.sme.businessType) },
              { label: 'Business sector', value: customer.sme.businessSector },
              { label: 'Incorporation date', value: formatDate(customer.sme.incorporationDate) },
              { label: 'Years in operation', value: yearsInOperation(customer.sme.incorporationDate) },
              { label: 'Annual turnover', value: moneyText(customer.sme.annualTurnover) },
              { label: 'Monthly revenue', value: moneyText(customer.sme.monthlyRevenue) },
              { label: 'Operating expenses', value: moneyText(customer.sme.operatingExpenses) },
              { label: 'Tax identification number', value: textOr(customer.sme.taxIdentificationNumberMasked) },
            ]}
          />
        </Stack>
      ) : null}
      {residential ? (
        <FactsList
          group="residential-address"
          facts={[{ label: 'Residential address', value: addressLine(residential.line1, residential.line2, residential.city, residential.state) }]}
        />
      ) : null}
      {business ? (
        <FactsList
          group="business-address"
          facts={[{ label: 'Business address', value: addressLine(business.line1, business.line2, business.city, business.state) }]}
        />
      ) : null}
      <Alert severity="info">
        Full BVN, NIN, tax, and account numbers are not returned by the customer API. This profile shows the masked values only.
      </Alert>
    </Stack>
  )
}
