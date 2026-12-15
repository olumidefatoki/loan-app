import { Button, Card, CardContent, Stack, Typography } from '@mui/material'
import { Link as RouterLink } from 'react-router'
import { PageHeader } from '../../../components/navigation/PageHeader'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { useAuth } from '../../authentication/hooks/useAuth'
import {
  administrationHome,
  canConfigureSystem,
  canManageNotifications,
  canManageUsers,
  canManageWorkflow,
  canViewIntegrations,
  canViewOperations,
} from '../access'

const LINKS = [
  { to: `${administrationHome()}/configuration`, label: 'System configuration', allow: canConfigureSystem, detail: 'Settings and the approval queue for sensitive changes.' },
  { to: `${administrationHome()}/branches`, label: 'Branches', allow: canConfigureSystem, detail: 'Branch records stored by the administration service.' },
  { to: `${administrationHome()}/departments`, label: 'Departments', allow: canConfigureSystem, detail: 'Departments are not a record this platform stores.' },
  { to: '/staff/roles', label: 'User roles', allow: canConfigureSystem, detail: 'Roles and the permissions they carry.' },
  { to: '/staff/permissions', label: 'Permissions', allow: canConfigureSystem, detail: 'The permission catalogue.' },
  { to: '/staff/users', label: 'Staff accounts', allow: canManageUsers, detail: 'Staff users and the roles assigned to them.' },
  { to: `${administrationHome()}/workflow`, label: 'Workflow configuration', allow: canManageWorkflow, detail: 'Approval matrices and delegated limits.' },
  { to: `${administrationHome()}/notification-templates`, label: 'Notification templates', allow: canManageNotifications, detail: 'Versioned message templates. Previous versions are kept.' },
  { to: `${administrationHome()}/reference-data`, label: 'Reference data', allow: canConfigureSystem, detail: 'Business calendars and public holidays.' },
  { to: `${administrationHome()}/integrations`, label: 'Integration status', allow: canViewIntegrations, detail: 'Core banking health. Credentials stay on the server.' },
  { to: `${administrationHome()}/activity`, label: 'System activity', allow: canViewOperations, detail: 'Operational health returned by the platform.' },
]

export function AdministrationHomePage() {
  useDocumentTitle('Administration')
  const { user } = useAuth()
  const visible = LINKS.filter((item) => item.allow(user?.permissions))

  return (
    <>
      <PageHeader
        title="Administration"
        description="Each action is limited to the permission your role carries. Sensitive configuration waits for a different administrator, and audit records are not changed from here."
      />
      <Stack spacing={2}>
        {visible.length === 0 ? <Typography>Your role can open administration, but none of these settings are included.</Typography> : null}
        {visible.map((item) => (
          <Card key={item.to}>
            <CardContent>
              <Stack spacing={1} direction={{ xs: 'column', sm: 'row' }} sx={{ justifyContent: 'space-between', alignItems: { sm: 'center' } }}>
                <Stack spacing={0.5}>
                  <Typography variant="h3" component="h2">
                    {item.label}
                  </Typography>
                  <Typography color="text.secondary">{item.detail}</Typography>
                </Stack>
                <Button component={RouterLink} to={item.to} variant="outlined" aria-label={`Open ${item.label}`}>
                  Open
                </Button>
              </Stack>
            </CardContent>
          </Card>
        ))}
      </Stack>
    </>
  )
}
