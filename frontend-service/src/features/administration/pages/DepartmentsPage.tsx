import { Button, Stack, Typography } from '@mui/material'
import { Link as RouterLink } from 'react-router'
import { PageHeader } from '../../../components/navigation/PageHeader'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { useAuth } from '../../authentication/hooks/useAuth'
import { administrationHome, canConfigureSystem } from '../access'
import { AccessNotice } from '../components/RequireAdministrationAccess'

export function DepartmentsPage() {
  useDocumentTitle('Departments')
  const { user } = useAuth()
  if (!canConfigureSystem(user?.permissions)) {
    return <AccessNotice message="Department information needs the system configuration permission." />
  }
  return (
    <>
      <PageHeader
        title="Departments"
        description="This platform does not store departments. Branch records are the organisational unit the administration service supports."
        breadcrumbs={[{ label: 'Administration', to: administrationHome() }, { label: 'Departments' }]}
        actions={
          <Button component={RouterLink} to={`${administrationHome()}/branches`} variant="contained">
            Open branches
          </Button>
        }
      />
      <Stack spacing={1}>
        <Typography>There is no department catalogue to add, change, or remove.</Typography>
      </Stack>
    </>
  )
}
