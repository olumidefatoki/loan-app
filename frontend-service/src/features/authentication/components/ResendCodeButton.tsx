import { Button } from '@mui/material'

type ResendCodeButtonProps = {
  remainingSeconds: number
  loading?: boolean
  onResend: () => void
}

export function ResendCodeButton({ remainingSeconds, loading = false, onResend }: ResendCodeButtonProps) {
  const waiting = remainingSeconds > 0
  return (
    <Button type="button" variant="text" onClick={onResend} disabled={waiting || loading}>
      {waiting ? `Resend code in ${remainingSeconds}s` : 'Resend code'}
    </Button>
  )
}
