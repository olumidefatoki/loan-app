import { Button, Stack } from '@mui/material'
import { Link as RouterLink } from 'react-router'
import { ErrorState } from '../../components/feedback/ErrorState'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'

export function NotFoundPage() {
  useDocumentTitle('Page not found')
  return (
    <Stack spacing={2} sx={{ p: 3 }}>
      <ErrorState title="Page not found" message="That address is not part of the lending platform." />
      <Stack direction="row" spacing={1} sx={{ justifyContent: 'center' }}>
        <Button component={RouterLink} to="/staff/login" variant="contained">
          Staff sign in
        </Button>
        <Button component={RouterLink} to="/customer/login" variant="outlined">
          Customer sign in
        </Button>
      </Stack>
    </Stack>
  )
}
