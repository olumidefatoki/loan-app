import { Alert, Stack, Table, TableBody, TableCell, TableHead, TableRow, Typography } from '@mui/material'
import { StatusChip } from '../../../components/feedback/StatusChip'
import { asDecimal } from '../decimals'
import { formatWhen, moneyText, stageLabel, textOr, yesNo } from '../display'
import { FactList } from './FactList'
import { useApprovalWorkspace } from '../hooks/approval-context'
import { useDecisionAvailability } from '../hooks/useDecisionAvailability'
import { pendingLevels, requiredLevels } from '../workflow'

export function AuthorityPanel() {
  const { approval, history, historyError, canManageMatrix, matrixError } = useApprovalWorkspace()
  const { version, level, limits, limitsKnown } = useDecisionAvailability()
  const amount = asDecimal(approval.amount)
  const required = amount && version?.levels ? requiredLevels(version.levels, amount) : null
  const pending = required ? pendingLevels(required, approval.stageSequence) : []
  const currency = approval.currencyCode ?? 'NGN'
  const previous = history.filter((entry) => entry.decision)

  return (
    <Stack spacing={2}>
      <Typography variant="h3" component="h2">
        Approval authority
      </Typography>
      {historyError ? <Alert severity="warning">{historyError}</Alert> : null}
      {matrixError ? <Alert severity="warning">{matrixError}</Alert> : null}
      <FactList
        group="approval-authority"
        figures={[
          { label: 'Current stage', value: stageLabel(approval.stage) },
          { label: 'Stage sequence', value: textOr(approval.stageSequence) },
          { label: 'Status', value: textOr(approval.status) },
          { label: 'Service version', value: textOr(approval.version) },
          { label: 'Automated outcome', value: yesNo(approval.automated) },
          { label: 'Exception', value: textOr(approval.exceptionId, 'None') },
          { label: 'Stage role', value: textOr(level?.roleCode, canManageMatrix ? 'Not on the loaded matrix' : 'Held by the approval service') },
          { label: 'Quorum', value: textOr(level?.quorum, 'Held by the approval service') },
          { label: 'Level amount band', value: level ? `${moneyText(level.minAmount, currency)} to ${level.maxAmount == null ? 'no ceiling' : moneyText(level.maxAmount, currency)}` : 'Held by the approval service' },
          { label: 'Manual decision required', value: level ? yesNo(level.manualRequired) : 'Held by the approval service' },
          { label: 'Escalates when the stage expires', value: level ? yesNo(level.escalateOnExpiry) : 'Held by the approval service' },
        ]}
      />
      <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
        {approval.status ? <StatusChip status={approval.status} /> : null}
        {approval.stage ? <StatusChip status={approval.stage} /> : null}
      </Stack>
      <Typography variant="h3" component="h2">
        Delegated limit
      </Typography>
      {limitsKnown ? (
        limits.length === 0 ? (
          <Typography color="text.secondary">No active delegated limit was returned for you at this stage.</Typography>
        ) : (
          <Table aria-label="Delegated approval limits">
            <TableHead>
              <TableRow>
                <TableCell>Stage</TableCell>
                <TableCell>Role</TableCell>
                <TableCell>Limit</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {limits.map((limit) => (
                <TableRow key={limit.id}>
                  <TableCell>{stageLabel(limit.stage)}</TableCell>
                  <TableCell>{textOr(limit.roleCode)}</TableCell>
                  <TableCell>{moneyText(limit.maxAmount, limit.currencyCode ?? currency)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )
      ) : (
        <Typography color="text.secondary">
          Your delegated limit is enforced by the approval service. This approval response does not include it.
        </Typography>
      )}
      <Typography variant="h3" component="h2">
        Pending steps
      </Typography>
      {required == null ? (
        <Typography color="text.secondary">
          {version
            ? 'The amount could not be matched to the matrix levels.'
            : 'Later stages stay on the matrix version. They are shown when that version is loaded.'}
        </Typography>
      ) : required.length === 0 ? (
        <Typography color="text.secondary">No approval level in this matrix covers the amount.</Typography>
      ) : pending.length === 0 ? (
        <Typography color="text.secondary">No later stage is required for this amount.</Typography>
      ) : (
        <Table aria-label="Pending approval steps">
          <TableHead>
            <TableRow>
              <TableCell>Sequence</TableCell>
              <TableCell>Stage</TableCell>
              <TableCell>Role</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {pending.map((step) => (
              <TableRow key={`${step.stage}-${step.sequence}`}>
                <TableCell>{textOr(step.sequence)}</TableCell>
                <TableCell>{stageLabel(step.stage)}</TableCell>
                <TableCell>{textOr(step.roleCode)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
      <Typography variant="h3" component="h2">
        Previous decisions
      </Typography>
      {previous.length === 0 ? (
        <Typography color="text.secondary">No earlier decision has been recorded.</Typography>
      ) : (
        <Table aria-label="Previous approval decisions">
          <TableHead>
            <TableRow>
              <TableCell>When</TableCell>
              <TableCell>Stage</TableCell>
              <TableCell>Decision</TableCell>
              <TableCell>Reason</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {previous.map((entry) => (
              <TableRow key={entry.id}>
                <TableCell>{formatWhen(entry.occurredAt)}</TableCell>
                <TableCell>{stageLabel(entry.stage)}</TableCell>
                <TableCell>{entry.decision ? <StatusChip status={entry.decision} /> : 'Not supplied'}</TableCell>
                <TableCell>{textOr(entry.reason)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </Stack>
  )
}
