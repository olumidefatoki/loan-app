import { Button, Card, CardContent, Stack, Table, TableBody, TableCell, TableHead, TableRow, Typography } from '@mui/material'
import { useQuery } from '@tanstack/react-query'
import { Link as RouterLink } from 'react-router'
import { PageHeader } from '../../../components/navigation/PageHeader'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { collectionsHome } from '../access'
import { FactList } from '../components/FactList'
import { QueryState } from '../components/QueryState'
import { formatDate, reportMoney, textOr } from '../display'
import { getCollectionsDashboard, getCollectionsReport, getParReport } from '../services/collectionsApi'
import { countFigure, rateFigure } from '../workflow'

export function CollectionsDashboardPage() {
  useDocumentTitle('Collections')
  const home = collectionsHome()
  const dashboard = useQuery({ queryKey: ['collections-dashboard'], queryFn: getCollectionsDashboard })
  const report = useQuery({ queryKey: ['collections-report'], queryFn: getCollectionsReport })
  const par = useQuery({ queryKey: ['collections-par'], queryFn: getParReport })
  const figures = dashboard.data

  return (
    <>
      <PageHeader
        title="Collections"
        description="Overdue loans, portfolio at risk, recovery, open cases, and broken promises are the figures returned by reporting. This screen does not add them up or recalculate a ratio."
        actions={
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
            <Button component={RouterLink} to={`${home}/overdue`} variant="contained">
              Overdue loans
            </Button>
            <Button component={RouterLink} to={`${home}/cases`} variant="outlined">
              Cases
            </Button>
            <Button component={RouterLink} to={`${home}/escalations`} variant="outlined">
              Escalations
            </Button>
            <Button component={RouterLink} to={`${home}/restructuring`} variant="outlined">
              Restructuring
            </Button>
          </Stack>
        }
      />
      <Stack spacing={2}>
        <QueryState
          isLoading={dashboard.isLoading}
          error={dashboard.error}
          onRetry={() => void dashboard.refetch()}
          loadingLabel="Loading the collections dashboard"
          title="The collections dashboard could not be loaded"
        >
          {figures ? (
            <Card>
              <CardContent>
                <Stack spacing={2}>
                  <Typography variant="h3" component="h2">
                    Collections dashboard
                  </Typography>
                  <Typography color="text.secondary">
                    Stock date {formatDate(figures.stockDate)}. Amounts are the naira figures on this report. {textOr(figures.parRule, '')}
                  </Typography>
                  <FactList
                    group="collections-dashboard"
                    figures={[
                      { label: 'Total overdue loans', value: countFigure(figures.overdueCount) },
                      { label: 'Total overdue amount', value: reportMoney(figures.overduePrincipal) },
                      { label: 'PAR 30', value: rateFigure(figures.par30) },
                      { label: 'PAR 30 principal', value: reportMoney(figures.par30Principal) },
                      { label: 'PAR 30 loans', value: countFigure(figures.par30Count) },
                      { label: 'PAR 60', value: rateFigure(figures.par60) },
                      { label: 'PAR 60 principal', value: reportMoney(figures.par60Principal) },
                      { label: 'PAR 60 loans', value: countFigure(figures.par60Count) },
                      { label: 'PAR 90', value: rateFigure(figures.par90) },
                      { label: 'PAR 90 principal', value: reportMoney(figures.par90Principal) },
                      { label: 'PAR 90 loans', value: countFigure(figures.par90Count) },
                      { label: 'Collection rate', value: rateFigure(figures.collectionRate, figures.collectionRateDefined) },
                      { label: 'Collection recovery', value: reportMoney(figures.recoveryAmount) },
                      { label: 'Pending collection cases', value: countFigure(figures.openCases) },
                    ]}
                  />
                </Stack>
              </CardContent>
            </Card>
          ) : null}
        </QueryState>
        <QueryState
          isLoading={report.isLoading}
          error={report.error}
          onRetry={() => void report.refetch()}
          loadingLabel="Loading the collections report"
          title="The collections report could not be loaded"
        >
          {report.data ? (
            <Card>
              <CardContent>
                <Stack spacing={2}>
                  <Typography variant="h3" component="h2">
                    Promises and officers
                  </Typography>
                  <Typography color="text.secondary">As of {formatDate(report.data.asOfDate)}. {textOr(report.data.collectionExposureRule, '')}</Typography>
                  <FactList
                    group="collections-report"
                    figures={[
                      { label: 'Broken promises to pay', value: countFigure(report.data.promisesBroken) },
                      { label: 'Open promises', value: countFigure(report.data.promisesOpen) },
                      { label: 'Kept promises', value: countFigure(report.data.promisesKept) },
                      { label: 'Open cases on this report', value: countFigure(report.data.openCases) },
                      { label: 'Escalated cases', value: countFigure(report.data.escalatedCases) },
                      { label: 'Recovered on cases', value: reportMoney(report.data.recoveredAmount) },
                      { label: 'Collection exposure', value: reportMoney(report.data.collectionExposure) },
                    ]}
                  />
                  <Typography variant="h3" component="h3">
                    Assigned cases by officer
                  </Typography>
                  {report.data.officers.length === 0 ? <Typography>No officer assignments were returned.</Typography> : null}
                  {report.data.officers.length > 0 ? (
                    <Table aria-label="Assigned cases by officer">
                      <TableHead>
                        <TableRow>
                          <TableCell>Officer</TableCell>
                          <TableCell>Active cases</TableCell>
                          <TableCell>Recovered</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {report.data.officers.map((officer, index) => (
                          <TableRow key={officer.officerId ?? `officer-${index}`}>
                            <TableCell>{textOr(officer.officerId)}</TableCell>
                            <TableCell>{countFigure(officer.activeCases)}</TableCell>
                            <TableCell>{reportMoney(officer.recoveredAmount)}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  ) : null}
                </Stack>
              </CardContent>
            </Card>
          ) : null}
        </QueryState>
        <QueryState
          isLoading={par.isLoading}
          error={par.error}
          onRetry={() => void par.refetch()}
          loadingLabel="Loading portfolio at risk"
          title="The portfolio at risk report could not be loaded"
        >
          {par.data ? (
            <Card>
              <CardContent>
                <Stack spacing={2}>
                  <Typography variant="h3" component="h2">
                    Portfolio at risk report
                  </Typography>
                  <Typography color="text.secondary">
                    As of {formatDate(par.data.asOfDate)}. {textOr(par.data.numeratorRule, '')} {textOr(par.data.denominatorRule, '')}
                  </Typography>
                  <FactList
                    group="par-report"
                    figures={[
                      { label: 'PAR 30 ratio', value: rateFigure(par.data.par30?.ratio) },
                      { label: 'PAR 30 report principal', value: reportMoney(par.data.par30?.outstandingPrincipal) },
                      { label: 'PAR 30 report loans', value: countFigure(par.data.par30?.accounts) },
                      { label: 'PAR 60 ratio', value: rateFigure(par.data.par60?.ratio) },
                      { label: 'PAR 60 report principal', value: reportMoney(par.data.par60?.outstandingPrincipal) },
                      { label: 'PAR 60 report loans', value: countFigure(par.data.par60?.accounts) },
                      { label: 'PAR 90 ratio', value: rateFigure(par.data.par90?.ratio) },
                      { label: 'PAR 90 report principal', value: reportMoney(par.data.par90?.outstandingPrincipal) },
                      { label: 'PAR 90 report loans', value: countFigure(par.data.par90?.accounts) },
                      { label: 'Denominator principal', value: reportMoney(par.data.denominatorOutstandingPrincipal) },
                      { label: 'Loans in the denominator', value: countFigure(par.data.accountsInDenominator) },
                    ]}
                  />
                </Stack>
              </CardContent>
            </Card>
          ) : null}
        </QueryState>
      </Stack>
    </>
  )
}
