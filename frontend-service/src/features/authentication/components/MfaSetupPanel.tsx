import { Alert, Box, Typography } from '@mui/material'
import type { MfaSetup } from '../../../types/access'

type MfaSetupPanelProps = {
  setup: MfaSetup
}

export function MfaSetupPanel({ setup }: MfaSetupPanelProps) {
  return (
    <Alert severity="warning">
      <Typography component="p" sx={{ fontWeight: 600 }}>
        Authenticator setup is shown once
      </Typography>
      <Typography component="p" variant="body2" sx={{ mt: 1 }}>
        Give this secret to the staff member now. It is not stored in this browser and is not written to the console.
      </Typography>
      <Typography component="p" variant="body2" sx={{ mt: 1 }}>
        Secret
      </Typography>
      <Box component="p" sx={{ fontFamily: 'monospace', wordBreak: 'break-all', m: 0 }}>
        {setup.secret}
      </Box>
      <Typography component="p" variant="body2" sx={{ mt: 1 }}>
        Authenticator link
      </Typography>
      <Box component="p" sx={{ fontFamily: 'monospace', wordBreak: 'break-all', m: 0 }}>
        {setup.otpauthUri}
      </Box>
    </Alert>
  )
}
