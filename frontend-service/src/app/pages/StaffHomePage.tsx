import { Button, Stack } from '@mui/material'
import { Link as RouterLink } from 'react-router'
import { visibleStaffNav } from '../../config/navigation'
import { EmptyState } from '../../components/feedback/EmptyState'
import { PageHeader } from '../../components/navigation/PageHeader'
import { useAuth } from '../../features/authentication/hooks/useAuth'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'

export function StaffHomePage() {
  useDocumentTitle('Home')
  const { user } = useAuth()
  const modules = visibleStaffNav(user?.permissions ?? []).filter((item) => item.id !== 'home')
  const name = user?.fullName ? `, ${user.fullName}` : ''
  return (
    <>
      <PageHeader
        title={`Welcome${name}`}
        description="Open a module your role can use. Connected modules load their figures from the bank API."
      />
      {modules.length === 0 ? (
        <EmptyState title="No modules assigned" description="Your account does not include a lending module yet." />
      ) : (
        <Stack direction="row" spacing={1.5} useFlexGap sx={{ flexWrap: 'wrap' }}>
          {modules.map((item) => (
            <Button key={item.id} component={RouterLink} to={item.to} variant="outlined">
              {item.label}
            </Button>
          ))}
        </Stack>
      )}
    </>
  )
}
