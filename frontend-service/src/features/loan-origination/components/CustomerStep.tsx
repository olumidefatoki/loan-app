import { Alert, Button, Card, CardActionArea, CardContent, Stack, Typography } from '@mui/material'
import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { SearchInput } from '../../../components/forms/SearchInput'
import { applicationErrorText } from '../formErrors'
import { optionLabel, statusLabel } from '../labels'
import { customerApplicationBlockers, toApplicant } from '../workflow'
import { searchCustomers } from '../../customers/services'
import type { Applicant, ApplicationPortal } from '../types'

const SEGMENT_LABELS = [
  { value: 'INDIVIDUAL', label: 'Individual' },
  { value: 'SME', label: 'SME' },
]

type CustomerStepProps = {
  portal: ApplicationPortal
  applicant: Applicant | null
  locked: boolean
  onSelect: (applicant: Applicant) => void
}

export function CustomerStep({ portal, applicant, locked, onSelect }: CustomerStepProps) {
  const [query, setQuery] = useState('')
  const [submitted, setSubmitted] = useState('')
  const search = useQuery({
    queryKey: ['loan-application-customers', submitted],
    queryFn: () => searchCustomers({ q: submitted, page: 0, size: 8 }),
    enabled: portal === 'STAFF' && !locked && submitted.length > 0,
  })
  const blockers = applicant ? customerApplicationBlockers(applicant) : []

  return (
    <Stack spacing={2}>
      {portal === 'CUSTOMER' ? (
        <Typography color="text.secondary">You are applying in your own name. The bank still checks that the profile is active and KYC is verified.</Typography>
      ) : locked ? (
        <Typography color="text.secondary">The customer is fixed once the draft exists.</Typography>
      ) : (
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} sx={{ alignItems: { sm: 'flex-start' } }}>
          <SearchInput
            value={query}
            onChange={setQuery}
            onSearch={() => setSubmitted(query.trim())}
            label="Find a customer"
            placeholder="Name, reference, email, or phone"
          />
          <Button variant="outlined" onClick={() => setSubmitted(query.trim())}>
            Search
          </Button>
        </Stack>
      )}
      {search.isLoading ? <Typography>Searching customers…</Typography> : null}
      {search.error ? <Alert severity="error">{applicationErrorText(search.error, 'Customers could not be searched.')}</Alert> : null}
      {search.data && !locked ? (
        <Stack spacing={1}>
          {(search.data.items ?? []).length === 0 ? <Typography>No customers matched that search.</Typography> : null}
          {(search.data.items ?? []).map((customer) => (
            <Card key={customer.id} variant="outlined">
              <CardActionArea
                onClick={() => onSelect(toApplicant(customer))}
                aria-pressed={applicant?.id === customer.id}
              >
                <CardContent>
                  <Typography sx={{ fontWeight: 600 }}>{customer.displayName}</Typography>
                  <Typography color="text.secondary">
                    {customer.customerReference} · {optionLabel(SEGMENT_LABELS, customer.customerType)} · {statusLabel(customer.kycStatus)}
                  </Typography>
                </CardContent>
              </CardActionArea>
            </Card>
          ))}
        </Stack>
      ) : null}
      {applicant ? (
        <Stack spacing={1}>
          <Typography sx={{ fontWeight: 600 }}>{applicant.displayName}</Typography>
          <Typography color="text.secondary">
            {applicant.customerReference ?? applicant.email ?? applicant.id} · {optionLabel(SEGMENT_LABELS, applicant.customerType)} · {statusLabel(applicant.status)} · KYC {statusLabel(applicant.kycStatus)}
          </Typography>
          {blockers.map((issue) => (
            <Alert key={issue} severity="warning">
              {issue}
            </Alert>
          ))}
        </Stack>
      ) : portal === 'STAFF' ? (
        <Typography color="text.secondary">Select the customer who will own this application.</Typography>
      ) : null}
    </Stack>
  )
}
