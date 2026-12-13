import { Button, Stack, Typography } from '@mui/material'
import ErrorOutlinedIcon from '@mui/icons-material/ErrorOutlined'

type ErrorStateProps = {
  title: string
  message?: string
  onRetry?: () => void
}

export function ErrorState({ title, message, onRetry }: ErrorStateProps) {
  return (
    <Stack role="alert" spacing={1.5} sx={{ alignItems: 'center', textAlign: 'center', py: 6, px: 2 }}>
      <ErrorOutlinedIcon color="error" fontSize="large" aria-hidden />
      <Typography variant="h3" component="h2">
        {title}
      </Typography>
      {message ? (
        <Typography color="text.secondary" sx={{ maxWidth: 480 }}>
          {message}
        </Typography>
      ) : null}
      {onRetry ? (
        <Button variant="outlined" onClick={onRetry}>
          Try again
        </Button>
      ) : null}
    </Stack>
  )
}
