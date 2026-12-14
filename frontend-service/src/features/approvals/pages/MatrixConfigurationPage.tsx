import { Button, Stack, Table, TableBody, TableCell, TableHead, TableRow } from '@mui/material'
import { useQuery } from '@tanstack/react-query'
import { Link as RouterLink } from 'react-router'
import { StatusChip } from '../../../components/feedback/StatusChip'
import { PageHeader } from '../../../components/navigation/PageHeader'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { QueryState } from '../components/QueryState'
import { textOr } from '../display'
import { listApprovalMatrices } from '../services/approvalApi'

export function MatrixConfigurationPage() {
  useDocumentTitle('Approval matrix')
  const matricesQuery = useQuery({
    queryKey: ['approval-matrices'],
    queryFn: listApprovalMatrices,
  })
  const matrices = matricesQuery.data ?? []

  return (
    <>
      <PageHeader
        title="Approval matrix"
        description="Draft and published approval matrices. Match criteria and stage ceilings belong to a version, so a draft does not change approvals already in flight."
        breadcrumbs={[{ label: 'Approvals', to: '/staff/approvals' }, { label: 'Approval matrix' }]}
        actions={
          <Button component={RouterLink} to="/staff/approvals/matrices/new" variant="contained">
            Create matrix
          </Button>
        }
      />
      <QueryState
        isLoading={matricesQuery.isLoading}
        error={matricesQuery.error}
        onRetry={() => {
          void matricesQuery.refetch()
        }}
        loadingLabel="Loading approval matrices"
      >
        <Stack spacing={2}>
          {matrices.length === 0 ? (
            <Table aria-label="Approval matrices">
              <TableBody>
                <TableRow>
                  <TableCell>No approval matrix has been configured.</TableCell>
                </TableRow>
              </TableBody>
            </Table>
          ) : (
            <Table aria-label="Approval matrices">
              <TableHead>
                <TableRow>
                  <TableCell>Code</TableCell>
                  <TableCell>Name</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell>Updated by</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {matrices.map((matrix) => (
                  <TableRow key={matrix.id}>
                    <TableCell>
                      <RouterLink to={`/staff/approvals/matrices/${matrix.id}`}>{textOr(matrix.code, 'Open')}</RouterLink>
                    </TableCell>
                    <TableCell>{textOr(matrix.name)}</TableCell>
                    <TableCell>{matrix.status ? <StatusChip status={matrix.status} /> : 'Not supplied'}</TableCell>
                    <TableCell>{textOr(matrix.updatedBy)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </Stack>
      </QueryState>
    </>
  )
}
