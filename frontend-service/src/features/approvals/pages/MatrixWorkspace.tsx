import { Button, Stack } from '@mui/material'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { NavLink, Outlet, useParams } from 'react-router'
import { ErrorState } from '../../../components/feedback/ErrorState'
import { isUuid } from '../../../utils/ids'
import { QueryState } from '../components/QueryState'
import { MatrixWorkspaceContext } from '../hooks/matrix-context'
import { getApprovalMatrix } from '../services/approvalApi'

export function MatrixWorkspace() {
  const { matrixId } = useParams()
  const queryClient = useQueryClient()
  const id = matrixId && isUuid(matrixId) ? matrixId : null
  const matrixQuery = useQuery({
    queryKey: ['approval-matrix', id],
    queryFn: () => getApprovalMatrix(id ?? ''),
    enabled: id != null,
  })

  if (!id) {
    return <ErrorState title="Approval matrix not found" message="The matrix id is not valid." />
  }

  function refresh() {
    void queryClient.invalidateQueries({ queryKey: ['approval-matrix', id] })
    void queryClient.invalidateQueries({ queryKey: ['approval-matrices'] })
  }

  return (
    <QueryState
      isLoading={matrixQuery.isLoading}
      error={matrixQuery.error}
      onRetry={() => {
        void matrixQuery.refetch()
      }}
      loadingLabel="Loading the approval matrix"
    >
      {matrixQuery.data ? (
        <MatrixWorkspaceContext.Provider value={{ matrix: matrixQuery.data, refresh }}>
          <Stack spacing={1}>
            <Stack component="nav" aria-label="Matrix sections" direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap', mb: 2 }}>
              <Button component={NavLink} to={`/staff/approvals/matrices/${id}`} end variant="outlined">
                Overview
              </Button>
              <Button component={NavLink} to={`/staff/approvals/matrices/${id}/levels`} variant="outlined">
                Levels
              </Button>
            </Stack>
            <Outlet />
          </Stack>
        </MatrixWorkspaceContext.Provider>
      ) : null}
    </QueryState>
  )
}
