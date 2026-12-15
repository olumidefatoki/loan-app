import { Alert, Stack } from '@mui/material'
import { classifyPayment, paymentNotice } from '../workflow'

type PaymentNoticeProps = {
  status: string | null
  failureReason: string | null
}

export function PaymentNotice({ status, failureReason }: PaymentNoticeProps) {
  const notice = paymentNotice(status)
  const kind = classifyPayment(status)
  const severity = kind === 'reversed' ? 'info' : 'warning'
  const reason = failureReason?.trim() ?? ''
  if (!notice && reason.length === 0) {
    return null
  }
  return (
    <Stack spacing={1}>
      {notice ? <Alert severity={severity}>{notice}</Alert> : null}
      {reason.length > 0 ? <Alert severity="warning">{`Failure reason: ${reason}`}</Alert> : null}
    </Stack>
  )
}
