import { Alert } from '@mui/material'

export function BackendResultNotice() {
  return (
    <Alert severity="info">
      Figures on this screen come from the credit service. This application does not calculate or replace the score, ratios, or decision.
    </Alert>
  )
}
