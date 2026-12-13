import { Box, Typography } from '@mui/material'
import { passwordChecks } from './passwordChecks'

type PasswordStrengthProps = {
  password: string
}

export function PasswordStrength({ password }: PasswordStrengthProps) {
  return (
    <Box component="ul" aria-label="Password requirements" sx={{ m: 0, pl: 2 }}>
      {passwordChecks(password).map((check) => (
        <Typography
          key={check.id}
          component="li"
          variant="body2"
          color={check.met ? 'success.main' : 'text.secondary'}
        >
          {check.met ? 'Met: ' : 'Needed: '}
          {check.label}
        </Typography>
      ))}
    </Box>
  )
}
