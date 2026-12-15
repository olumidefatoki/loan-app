import { Table, TableBody, TableCell, TableHead, TableRow, Typography } from '@mui/material'
import { EmptyState } from '../../../components/feedback/EmptyState'
import { FactList } from '../components/FactList'
import { OfferSection } from '../components/OfferSection'
import { moneyText, rateText, textOr } from '../display'
import { labelOf } from '../labels'
import { useOfferWorkspace } from '../hooks/offer-context'

export function OfferFeesPage() {
  const { offer } = useOfferWorkspace()
  const terms = offer.terms
  const currency = terms?.currencyCode || 'NGN'
  const fees = terms?.fees ?? []
  return (
    <OfferSection title="Fee breakdown" description="Fees and taxes returned with this offer. The table is the fee breakdown from the offer service.">
      <FactList
        group="fee-totals"
        figures={[
          { label: 'Processing fees', value: moneyText(terms?.processingFees, currency) },
          { label: 'Other fees', value: moneyText(terms?.otherFees, currency) },
          { label: 'Taxes', value: moneyText(terms?.taxes, currency) },
          { label: 'Tax rate', value: rateText(terms?.taxRate) },
          { label: 'Net disbursement', value: moneyText(terms?.netDisbursement, currency) },
        ]}
      />
      {fees.length === 0 ? <EmptyState title="No fee lines" description="The offer did not include a fee breakdown." /> : null}
      {fees.length > 0 ? (
        <>
          <Typography variant="h3" component="h2">
            Applicable fees
          </Typography>
          <Table size="small" aria-label="Applicable fees">
            <TableHead>
              <TableRow>
                <TableCell>Type</TableCell>
                <TableCell>Name</TableCell>
                <TableCell>Calculation</TableCell>
                <TableCell>Amount</TableCell>
                <TableCell>Rate</TableCell>
                <TableCell>Charged</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {fees.map((fee, index) => (
                <TableRow key={`${fee.name ?? fee.type ?? 'fee'}-${index}`}>
                  <TableCell>{labelOf(fee.type)}</TableCell>
                  <TableCell>{textOr(fee.name)}</TableCell>
                  <TableCell>{textOr(fee.calculation)}</TableCell>
                  <TableCell>{moneyText(fee.amount, currency)}</TableCell>
                  <TableCell>{rateText(fee.rate)}</TableCell>
                  <TableCell>{moneyText(fee.charged, currency)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </>
      ) : null}
    </OfferSection>
  )
}
