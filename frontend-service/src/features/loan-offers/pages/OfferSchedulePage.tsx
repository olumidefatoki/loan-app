import { Alert, Table, TableBody, TableCell, TableHead, TableRow } from '@mui/material'
import { EmptyState } from '../../../components/feedback/EmptyState'
import { LoadingState } from '../../../components/feedback/LoadingState'
import { FactList } from '../components/FactList'
import { OfferSection } from '../components/OfferSection'
import { formatDate, moneyText, textOr } from '../display'
import { useOfferWorkspace } from '../hooks/offer-context'
import { scheduleBounds } from '../workflow'

export function OfferSchedulePage() {
  const { offer, schedule, scheduleLoading, scheduleError } = useOfferWorkspace()
  const currency = offer.terms?.currencyCode || 'NGN'
  const bounds = scheduleBounds(schedule)
  return (
    <OfferSection title="Repayment schedule" description="The schedule produced for this offer version. Amounts are not recalculated in the browser.">
      {scheduleLoading ? <LoadingState label="Loading the repayment schedule" /> : null}
      {scheduleError ? <Alert severity="error">{scheduleError}</Alert> : null}
      {!scheduleLoading && !scheduleError && schedule.length === 0 ? (
        <EmptyState title="No schedule" description="The offer service did not return instalments for this offer." />
      ) : null}
      {schedule.length > 0 ? (
        <>
          <FactList
            group="schedule-bounds"
            figures={[
              { label: 'First repayment date', value: formatDate(bounds.first) },
              { label: 'Final repayment date', value: formatDate(bounds.last) },
              { label: 'Instalments', value: String(schedule.length) },
            ]}
          />
          <Table size="small" aria-label="Repayment schedule">
            <TableHead>
              <TableRow>
                <TableCell>Instalment</TableCell>
                <TableCell>Due date</TableCell>
                <TableCell>Opening balance</TableCell>
                <TableCell>Principal</TableCell>
                <TableCell>Interest</TableCell>
                <TableCell>Instalment amount</TableCell>
                <TableCell>Closing balance</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {schedule.map((item, index) => (
                <TableRow key={`${item.instalmentNumber ?? 'instalment'}-${index}`}>
                  <TableCell>{textOr(item.instalmentNumber)}</TableCell>
                  <TableCell>{formatDate(item.dueDate)}</TableCell>
                  <TableCell>{moneyText(item.openingBalance, currency)}</TableCell>
                  <TableCell>{moneyText(item.principalDue, currency)}</TableCell>
                  <TableCell>{moneyText(item.interestDue, currency)}</TableCell>
                  <TableCell>{moneyText(item.instalmentAmount, currency)}</TableCell>
                  <TableCell>{moneyText(item.closingBalance, currency)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </>
      ) : null}
    </OfferSection>
  )
}
