import { Card, CardActionArea, CardContent, Stack, Typography } from '@mui/material'
import { Link as RouterLink } from 'react-router'
import { EmptyState } from '../../../components/feedback/EmptyState'
import { PageHeader } from '../../../components/navigation/PageHeader'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { useAuth } from '../../authentication/hooks/useAuth'
import { visibleReportScreens } from '../access'

export function ReportsHomePage() {
  useDocumentTitle('Reports')
  const { user } = useAuth()
  const screens = visibleReportScreens(user?.permissions)
  const branches = user?.branchIds ?? []

  return (
    <>
      <PageHeader
        title="Reports"
        description="Management reports from the reporting service. Every figure is the value that report returned."
      />
      <Stack spacing={2}>
        <Typography color="text.secondary">
          Report view opens the management reports. Loan officers and branch staff open the operational reports their permissions allow. The service limits every report to the branches on the account.
          {branches.length > 0 ? ` Your profile lists ${branches.length === 1 ? 'one branch' : `${branches.length} branches`}.` : ' Your profile does not list a branch, so branch scope is left to the service.'}
          {' '}Compliance view on its own does not open these reports.
        </Typography>
        {screens.length === 0 ? (
          <EmptyState title="No reports are available" description="Your role does not include a reporting permission." />
        ) : (
          <Stack spacing={1.5}>
            {screens.map((screen) => (
              <Card key={screen.id}>
                <CardActionArea component={RouterLink} to={`/staff/reports/${screen.path}`}>
                  <CardContent>
                    <Typography variant="h3" component="h2">
                      {screen.title}
                    </Typography>
                    <Typography color="text.secondary">{screen.description}</Typography>
                  </CardContent>
                </CardActionArea>
              </Card>
            ))}
          </Stack>
        )}
      </Stack>
    </>
  )
}
