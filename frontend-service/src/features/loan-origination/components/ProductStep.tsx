import { Alert, Card, CardActionArea, CardContent, Stack, Typography } from '@mui/material'
import type { LoanProduct, LoanProductSummary } from '../../loan-products/types'
import { moneyLabel, textOr } from '../../loan-products/display'
import { CATEGORIES, optionLabel, SEGMENTS } from '../../loan-products/labels'
import { DocumentChecklist } from './DocumentChecklist'
import { productSecurity, securityLabel } from '../workflow'

type ProductStepProps = {
  products: LoanProductSummary[]
  loading: boolean
  error: string | null
  selectedId: string | null
  locked: boolean
  product: LoanProduct | null
  onSelect: (productId: string) => void
}

export function ProductStep({ products, loading, error, selectedId, locked, product, onSelect }: ProductStepProps) {
  const version = product?.currentVersion
  const security = productSecurity(product?.category, version?.collateralRules)

  return (
    <Stack spacing={2}>
      <Typography color="text.secondary">
        Only an active product can be used. The draft keeps the version that is in force when it is created, and that product cannot be changed later.
      </Typography>
      {loading ? <Typography>Loading loan products…</Typography> : null}
      {error ? <Alert severity="error">{error}</Alert> : null}
      {!loading && products.length === 0 ? (
        <Typography>No active product is available for this customer.</Typography>
      ) : null}
      <Stack spacing={1}>
        {products.map((item) => {
          const id = item.id ?? ''
          const selected = id.length > 0 && id === selectedId
          return (
            <Card key={id || item.productCode} variant="outlined" sx={{ borderColor: selected ? 'primary.main' : 'divider' }}>
              <CardActionArea onClick={() => onSelect(id)} disabled={locked || id.length === 0} aria-pressed={selected}>
                <CardContent>
                  <Typography sx={{ fontWeight: 600 }}>{textOr(item.productName, textOr(item.productCode))}</Typography>
                  <Typography color="text.secondary">
                    {textOr(item.productCode)} · {optionLabel(CATEGORIES, item.category)} · {optionLabel(SEGMENTS, item.customerSegment)}
                    {item.category === 'SECURED' ? ' · Secured' : ''}
                    {item.category === 'UNSECURED' ? ' · Unsecured' : ''}
                  </Typography>
                  <Typography color="text.secondary">
                    {moneyLabel(item.minimumAmount, item.currencyCode || 'NGN')} to {moneyLabel(item.maximumAmount, item.currencyCode || 'NGN')}
                  </Typography>
                </CardContent>
              </CardActionArea>
            </Card>
          )
        })}
      </Stack>
      {version ? (
        <Stack spacing={1.5}>
          <Typography sx={{ fontWeight: 600 }}>
            {textOr(version.productName)} · {securityLabel(security)}
          </Typography>
          <Typography color="text.secondary">
            {moneyLabel(version.minimumAmount, version.currencyCode || 'NGN')} to {moneyLabel(version.maximumAmount, version.currencyCode || 'NGN')}
            {version.minimumTenure != null && version.maximumTenure != null
              ? ` · ${version.minimumTenure} to ${version.maximumTenure} ${optionLabel(TENURE_LABEL, version.tenureUnit).toLowerCase()}`
              : ''}
            {version.repaymentFrequency ? ` · repaid ${version.repaymentFrequency}` : ''}
          </Typography>
          <Typography sx={{ fontWeight: 600 }}>Eligibility</Typography>
          {(version.eligibilityRules ?? []).length === 0 ? (
            <Typography color="text.secondary">This product has no extra eligibility rules.</Typography>
          ) : (
            <Stack component="ul" spacing={0.5} sx={{ m: 0, pl: 2.5 }}>
              {(version.eligibilityRules ?? []).map((rule) => (
                <Typography component="li" key={rule.ruleCode ?? rule.description}>
                  {rule.description?.trim() || rule.ruleCode}
                </Typography>
              ))}
            </Stack>
          )}
          {version.guarantorRequired ? (
            <Typography>At least {version.minimumGuarantors ?? 1} guarantor is required.</Typography>
          ) : (
            <Typography color="text.secondary">A guarantor is not required.</Typography>
          )}
          <Typography sx={{ fontWeight: 600 }}>Documents you will need</Typography>
          <DocumentChecklist
            documents={(version.documents ?? []).map((document) => ({
              documentCode: document.documentCode ?? null,
              documentName: document.documentName ?? null,
              required: document.required ?? null,
              uploaded: false,
              documentId: null,
            }))}
          />
        </Stack>
      ) : null}
    </Stack>
  )
}

const TENURE_LABEL = [
  { value: 'DAYS', label: 'Days' },
  { value: 'WEEKS', label: 'Weeks' },
  { value: 'MONTHS', label: 'Months' },
]
