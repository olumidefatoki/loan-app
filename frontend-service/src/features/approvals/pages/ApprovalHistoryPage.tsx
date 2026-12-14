import { Alert, Table, TableBody, TableCell, TableHead, TableRow } from '@mui/material'
import { StatusChip } from '../../../components/feedback/StatusChip'
import { ApprovalSection } from '../components/ApprovalSection'
import { formatWhen, moneyText, stageLabel, textOr } from '../display'
import { useApprovalWorkspace } from '../hooks/approval-context'

export function ApprovalHistoryPage() {
  const { history, historyError, approval } = useApprovalWorkspace()
  const currency = approval.currencyCode ?? 'NGN'

  return (
    <ApprovalSection
      title="Approval history"
      description="Every recorded action is append-only. The approval service returns the user, role, stage, decision, amount, reason, time, and correlation id."
    >
      {historyError ? <Alert severity="warning">{historyError}</Alert> : null}
      {history.length === 0 ? (
        <Alert severity="info">No approval history has been recorded yet.</Alert>
      ) : (
        <Table aria-label="Approval history">
          <TableHead>
            <TableRow>
              <TableCell>When</TableCell>
              <TableCell>Actor</TableCell>
              <TableCell>Role</TableCell>
              <TableCell>Stage</TableCell>
              <TableCell>Decision</TableCell>
              <TableCell>Amount</TableCell>
              <TableCell>Reason</TableCell>
              <TableCell>Correlation id</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {history.map((entry) => (
              <TableRow key={entry.id}>
                <TableCell>{formatWhen(entry.occurredAt)}</TableCell>
                <TableCell>{textOr(entry.actorId)}</TableCell>
                <TableCell>{textOr(entry.role)}</TableCell>
                <TableCell>{stageLabel(entry.stage)}</TableCell>
                <TableCell>{entry.decision ? <StatusChip status={entry.decision} /> : 'Not supplied'}</TableCell>
                <TableCell>{moneyText(entry.amount, currency)}</TableCell>
                <TableCell>{textOr(entry.reason)}</TableCell>
                <TableCell>{textOr(entry.correlationId)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </ApprovalSection>
  )
}
