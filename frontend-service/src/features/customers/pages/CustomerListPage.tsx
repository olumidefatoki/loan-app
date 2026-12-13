import { Button, MenuItem, Stack, Table, TableBody, TableCell, TableHead, TableRow, TextField } from '@mui/material'
import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Link as RouterLink } from 'react-router'
import { EmptyState } from '../../../components/feedback/EmptyState'
import { ErrorState } from '../../../components/feedback/ErrorState'
import { LoadingState } from '../../../components/feedback/LoadingState'
import { StatusChip } from '../../../components/feedback/StatusChip'
import { PageHeader } from '../../../components/navigation/PageHeader'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { formErrorMessage } from '../../../utils/forms'
import { isUuid } from '../../../utils/ids'
import { labelOf, maskedContact } from '../labels'
import { searchCustomers } from '../services/customerApi'

export function CustomerListPage() {
  useDocumentTitle('Customer listing')
  const [page, setPage] = useState(0)
  const [q, setQ] = useState('')
  const [customerType, setCustomerType] = useState('')
  const [status, setStatus] = useState('')
  const [category, setCategory] = useState('')
  const [reference, setReference] = useState('')
  const [email, setEmail] = useState('')
  const [phoneNumber, setPhoneNumber] = useState('')
  const [branchId, setBranchId] = useState('')
  const [bvn, setBvn] = useState('')
  const [nin, setNin] = useState('')
  const [cacNumber, setCacNumber] = useState('')
  const size = 20
  const branchReady = branchId.trim().length === 0 || isUuid(branchId.trim())
  const query = useQuery({
    queryKey: ['customers', 'search', q, customerType, status, category, reference, email, phoneNumber, branchId, bvn, nin, cacNumber, page],
    queryFn: () =>
      searchCustomers({
        q: q.trim() || undefined,
        customerType: customerType || undefined,
        status: status || undefined,
        category: category || undefined,
        reference: reference.trim() || undefined,
        email: email.trim() || undefined,
        phoneNumber: phoneNumber.trim() || undefined,
        branchId: branchId.trim() || undefined,
        bvn: bvn.trim() || undefined,
        nin: nin.trim() || undefined,
        cacNumber: cacNumber.trim() || undefined,
        page,
        size,
      }),
    enabled: branchReady,
  })

  function resetPage() {
    setPage(0)
  }

  return (
    <>
      <PageHeader
        title="Customer listing"
        description="Search matches name, reference, email, or phone. BVN, NIN, and CAC lookups are exact and are not shown in the results."
        breadcrumbs={[
          { label: 'Customers', to: '/staff/customers' },
          { label: 'Listing' },
        ]}
      />
      <Stack spacing={2} sx={{ mb: 2 }}>
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
          <TextField
            label="Search"
            value={q}
            onChange={(event) => {
              setQ(event.target.value)
              resetPage()
            }}
            sx={{ flex: 1 }}
          />
          <TextField
            select
            label="Type"
            value={customerType}
            onChange={(event) => {
              setCustomerType(event.target.value)
              resetPage()
            }}
            sx={{ minWidth: 160 }}
          >
            <MenuItem value="">All</MenuItem>
            <MenuItem value="INDIVIDUAL">Individual</MenuItem>
            <MenuItem value="SME">SME</MenuItem>
          </TextField>
          <TextField
            select
            label="Status"
            value={status}
            onChange={(event) => {
              setStatus(event.target.value)
              resetPage()
            }}
            sx={{ minWidth: 160 }}
          >
            <MenuItem value="">All</MenuItem>
            <MenuItem value="PENDING">Pending</MenuItem>
            <MenuItem value="ACTIVE">Active</MenuItem>
            <MenuItem value="INACTIVE">Inactive</MenuItem>
            <MenuItem value="BLACKLISTED">Blacklisted</MenuItem>
          </TextField>
          <TextField
            select
            label="Category"
            value={category}
            onChange={(event) => {
              setCategory(event.target.value)
              resetPage()
            }}
            sx={{ minWidth: 160 }}
          >
            <MenuItem value="">All</MenuItem>
            <MenuItem value="RETAIL">Retail</MenuItem>
            <MenuItem value="MICRO">Micro</MenuItem>
            <MenuItem value="SMALL">Small</MenuItem>
            <MenuItem value="MEDIUM">Medium</MenuItem>
            <MenuItem value="CORPORATE">Corporate</MenuItem>
          </TextField>
        </Stack>
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
          <TextField label="Reference" value={reference} onChange={(event) => { setReference(event.target.value); resetPage() }} />
          <TextField label="Email" value={email} onChange={(event) => { setEmail(event.target.value); resetPage() }} />
          <TextField label="Phone" value={phoneNumber} onChange={(event) => { setPhoneNumber(event.target.value); resetPage() }} />
          <TextField
            label="Branch id"
            value={branchId}
            error={branchId.trim().length > 0 && !branchReady}
            helperText={branchId.trim().length > 0 && !branchReady ? 'Enter a branch id' : undefined}
            onChange={(event) => {
              setBranchId(event.target.value)
              resetPage()
            }}
          />
        </Stack>
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
          <TextField label="BVN" value={bvn} autoComplete="off" onChange={(event) => { setBvn(event.target.value); resetPage() }} slotProps={{ htmlInput: { inputMode: 'numeric' } }} />
          <TextField label="NIN" value={nin} autoComplete="off" onChange={(event) => { setNin(event.target.value); resetPage() }} slotProps={{ htmlInput: { inputMode: 'numeric' } }} />
          <TextField label="CAC number" value={cacNumber} autoComplete="off" onChange={(event) => { setCacNumber(event.target.value); resetPage() }} />
        </Stack>
      </Stack>
      {query.isLoading ? <LoadingState label="Loading customers" /> : null}
      {query.isError ? (
        <ErrorState title="Customers could not be loaded" message={formErrorMessage(query.error, 'The customer list failed')} onRetry={() => void query.refetch()} />
      ) : null}
      {query.data && query.data.items.length === 0 ? (
        <EmptyState title="No customers" description="Nothing matched these filters in the branches you can access." />
      ) : null}
      {query.data && query.data.items.length > 0 ? (
        <Stack spacing={1} sx={{ overflowX: 'auto' }}>
          <Table size="small" aria-label="Customers">
            <TableHead>
              <TableRow>
                <TableCell>Name</TableCell>
                <TableCell>Reference</TableCell>
                <TableCell>Type</TableCell>
                <TableCell>Contact</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>KYC</TableCell>
                <TableCell align="right">Profile</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {query.data.items.map((customer) => (
                <TableRow key={customer.id}>
                  <TableCell>{customer.displayName}</TableCell>
                  <TableCell>{customer.customerReference}</TableCell>
                  <TableCell>{labelOf(customer.customerType)}</TableCell>
                  <TableCell>{maskedContact(customer.email, customer.phoneNumber)}</TableCell>
                  <TableCell>
                    <StatusChip status={customer.status} />
                  </TableCell>
                  <TableCell>
                    <StatusChip status={customer.kycStatus} />
                  </TableCell>
                  <TableCell align="right">
                    <Button component={RouterLink} to={`/staff/customers/${customer.id}`} size="small" aria-label={`Open ${customer.displayName}`}>
                      Open
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <Stack direction="row" spacing={1} sx={{ justifyContent: 'flex-end', alignItems: 'center' }}>
            <Button type="button" disabled={page === 0} onClick={() => setPage((current) => current - 1)}>
              Previous
            </Button>
            <Button type="button" disabled={(page + 1) * size >= query.data.total} onClick={() => setPage((current) => current + 1)}>
              Next
            </Button>
          </Stack>
        </Stack>
      ) : null}
    </>
  )
}
