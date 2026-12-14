import { Button, Stack, TextField, Typography } from '@mui/material'
import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { hasPermission } from '../../../utils/permissions'
import { useAuth } from '../../authentication/hooks/useAuth'
import { searchCustomers } from '../../customers/services/customerApi'
import { collateralErrorText } from '../formErrors'

type CustomerFieldProps = {
  customerId: string
  onChange: (customerId: string) => void
  error?: string
}

export function CustomerField({ customerId, onChange, error }: CustomerFieldProps) {
  const { user } = useAuth()
  const canSearch = hasPermission(user?.permissions, 'CUSTOMER_VIEW')
  const [query, setQuery] = useState('')
  const [submitted, setSubmitted] = useState('')
  const search = useQuery({
    queryKey: ['collateral-customers', submitted],
    queryFn: () => searchCustomers({ q: submitted, page: 0, size: 8 }),
    enabled: canSearch && submitted.length > 0,
  })

  return (
    <Stack spacing={1.5}>
      <Typography color="text.secondary">
        {canSearch
          ? 'Search for the customer who owns this security, or paste the customer id.'
          : 'Enter the customer id. Customer search needs permission to view customers.'}
      </Typography>
      {canSearch ? (
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
          <TextField
            label="Customer search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Name, reference, email, or phone"
            sx={{ flex: 1 }}
          />
          <Button type="button" variant="outlined" onClick={() => setSubmitted(query.trim())} disabled={query.trim().length === 0}>
            Search customers
          </Button>
        </Stack>
      ) : null}
      {search.isError ? <Typography color="error">{collateralErrorText(search.error, 'Customers could not be searched.')}</Typography> : null}
      {search.data ? (
        <Stack spacing={1}>
          {search.data.items.length === 0 ? <Typography>No customers matched that search.</Typography> : null}
          {search.data.items.map((customer) => (
            <Button
              key={customer.id}
              type="button"
              variant={customer.id === customerId ? 'contained' : 'text'}
              onClick={() => onChange(customer.id)}
            >
              {customer.displayName} · {customer.customerReference}
            </Button>
          ))}
        </Stack>
      ) : null}
      <TextField
        label="Customer"
        value={customerId}
        onChange={(event) => onChange(event.target.value)}
        error={Boolean(error)}
        helperText={error}
      />
    </Stack>
  )
}
