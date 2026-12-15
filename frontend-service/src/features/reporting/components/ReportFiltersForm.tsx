import { Button, MenuItem, Stack, TextField, Typography } from '@mui/material'
import { useQuery } from '@tanstack/react-query'
import { DateRangePicker } from '../../../components/forms/DateRangePicker'
import { useAuth } from '../../authentication/hooks/useAuth'
import { REPORTING_CURRENCY, canListReportProducts } from '../access'
import {
  CUSTOMER_SEGMENTS,
  LOAN_STATUSES,
  REPAYMENT_STATUSES,
  SECURITY_CLASSES,
  emptyFilters,
} from '../filters'
import { listReportProducts } from '../services/reportingApi'
import type { ReportFilters } from '../types'

type ReportFiltersFormProps = {
  filters: ReportFilters
  issue: string | null
  onChange: (filters: ReportFilters) => void
}

export function ReportFiltersForm({ filters, issue, onChange }: ReportFiltersFormProps) {
  const { user } = useAuth()
  const branches = user?.branchIds ?? []
  const products = useQuery({
    queryKey: ['report-product-options'],
    queryFn: listReportProducts,
    enabled: canListReportProducts(user?.permissions),
  })
  const catalogue = products.isSuccess ? products.data : []
  const productOptions =
    catalogue.length > 0 && filters.productId && !catalogue.some((product) => product.id === filters.productId)
      ? [{ id: filters.productId, productCode: null, productName: filters.productId }, ...catalogue]
      : catalogue

  function update(patch: Partial<ReportFilters>) {
    onChange({ ...filters, ...patch, page: patch.page ?? 0 })
  }

  return (
    <Stack spacing={2} component="form" aria-label="Report filters" onSubmit={(event) => event.preventDefault()}>
      <DateRangePicker
        value={{ from: filters.startDate || null, to: filters.endDate || null }}
        onChange={(range) => update({ startDate: range.from ?? '', endDate: range.to ?? '' })}
        fromLabel="Period start"
        toLabel="Period end"
      />
      <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} useFlexGap sx={{ flexWrap: 'wrap' }}>
        {branches.length > 0 ? (
          <TextField
            select
            label="Branch"
            value={branches.find((branchId) => branchId.toLowerCase() === filters.branchId.toLowerCase()) ?? ''}
            onChange={(event) => update({ branchId: event.target.value })}
            sx={{ minWidth: 240, flex: 1 }}
          >
            <MenuItem value="">Assigned branches</MenuItem>
            {branches.map((branchId) => (
              <MenuItem key={branchId} value={branchId}>
                {branchId}
              </MenuItem>
            ))}
          </TextField>
        ) : (
          <TextField
            label="Branch"
            value={filters.branchId}
            onChange={(event) => update({ branchId: event.target.value })}
            helperText="Leave blank to use the branches the service already allows."
            sx={{ minWidth: 240, flex: 1 }}
          />
        )}
        {productOptions.length > 0 ? (
          <TextField
            select
            label="Loan product"
            value={productOptions.some((product) => product.id === filters.productId) ? filters.productId : ''}
            onChange={(event) => update({ productId: event.target.value })}
            sx={{ minWidth: 240, flex: 1 }}
          >
            <MenuItem value="">All products</MenuItem>
            {productOptions.map((product) => (
              <MenuItem key={product.id} value={product.id}>
                {product.productName || product.productCode || product.id}
              </MenuItem>
            ))}
          </TextField>
        ) : (
          <TextField
            label="Loan product"
            value={filters.productId}
            onChange={(event) => update({ productId: event.target.value })}
            helperText={products.isError ? 'The product list could not be loaded. Enter a product identifier.' : 'Optional product identifier.'}
            sx={{ minWidth: 240, flex: 1 }}
          />
        )}
        <TextField
          select
          label="Customer segment"
          value={filters.customerSegment}
          onChange={(event) => update({ customerSegment: event.target.value as ReportFilters['customerSegment'] })}
          sx={{ minWidth: 200, flex: 1 }}
        >
          <MenuItem value="">All segments</MenuItem>
          {CUSTOMER_SEGMENTS.map((segment) => (
            <MenuItem key={segment} value={segment}>
              {segment === 'INDIVIDUAL' ? 'Individual' : 'SME'}
            </MenuItem>
          ))}
        </TextField>
        <TextField
          select
          label="Loan status"
          value={filters.loanStatus}
          onChange={(event) => update({ loanStatus: event.target.value as ReportFilters['loanStatus'] })}
          sx={{ minWidth: 200, flex: 1 }}
        >
          <MenuItem value="">All statuses</MenuItem>
          {LOAN_STATUSES.map((status) => (
            <MenuItem key={status} value={status}>
              {status.replaceAll('_', ' ').toLowerCase()}
            </MenuItem>
          ))}
        </TextField>
        <TextField
          label="Loan officer"
          value={filters.loanOfficerId}
          onChange={(event) => update({ loanOfficerId: event.target.value })}
          helperText="Optional staff identifier. The service applies it with your branch scope."
          sx={{ minWidth: 240, flex: 1 }}
        />
        <TextField
          select
          label="Security"
          value={filters.security}
          onChange={(event) => update({ security: event.target.value as ReportFilters['security'] })}
          sx={{ minWidth: 180, flex: 1 }}
        >
          <MenuItem value="">Secured and unsecured</MenuItem>
          {SECURITY_CLASSES.map((security) => (
            <MenuItem key={security} value={security}>
              {security === 'SECURED' ? 'Secured' : 'Unsecured'}
            </MenuItem>
          ))}
        </TextField>
        <TextField
          select
          label="Repayment status"
          value={filters.repaymentStatus}
          onChange={(event) => update({ repaymentStatus: event.target.value as ReportFilters['repaymentStatus'] })}
          sx={{ minWidth: 220, flex: 1 }}
        >
          <MenuItem value="">All repayment statuses</MenuItem>
          {REPAYMENT_STATUSES.map((status) => (
            <MenuItem key={status} value={status}>
              {status.replaceAll('_', ' ').toLowerCase()}
            </MenuItem>
          ))}
        </TextField>
        <TextField
          label="Risk category"
          value={filters.riskCategory}
          onChange={(event) => update({ riskCategory: event.target.value })}
          sx={{ minWidth: 180, flex: 1 }}
        />
        <TextField
          label="Currency"
          value={REPORTING_CURRENCY}
          disabled
          helperText="These reports are issued in NGN. A currency filter is not sent."
          sx={{ minWidth: 180, flex: 1 }}
        />
      </Stack>
      {issue ? (
        <Typography color="error" role="alert">
          {issue}
        </Typography>
      ) : null}
      <Button variant="text" onClick={() => onChange(emptyFilters())} sx={{ alignSelf: 'flex-start' }}>
        Clear filters
      </Button>
    </Stack>
  )
}
