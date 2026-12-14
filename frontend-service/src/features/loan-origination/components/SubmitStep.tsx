import { Alert, Button, Stack, Typography } from '@mui/material'
import { StatusChip } from '../../../components/feedback/StatusChip'
import { textOr } from '../../loan-products/display'

type SubmitStepProps = {
  reference: string | null
  status: string | null
  blockers: string[]
  pending: boolean
  onSubmit: () => void
}

export function SubmitStep({ reference, status, blockers, pending, onSubmit }: SubmitStepProps) {
  const blocked = blockers.length > 0
  return (
    <Stack spacing={2}>
      <Typography>
        Reference <strong>{textOr(reference)}</strong>
      </Typography>
      {status ? <StatusChip status={status} /> : null}
      <Typography color="text.secondary">
        Submitting sends this application to the bank once. If the bank later asks for more information, you can update that correction and submit again.
      </Typography>
      {blocked ? (
        <Alert severity="warning">
          {blockers.map((issue) => (
            <div key={issue}>{issue}</div>
          ))}
        </Alert>
      ) : null}
      <Button type="button" variant="contained" disabled={blocked || pending} onClick={onSubmit}>
        {pending ? 'Submitting…' : 'Submit application'}
      </Button>
    </Stack>
  )
}
