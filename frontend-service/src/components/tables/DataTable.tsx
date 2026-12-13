import { Box } from '@mui/material'
import {
  DataGrid,
  type GridColDef,
  type GridPaginationModel,
  type GridSortModel,
  type GridValidRowModel,
} from '@mui/x-data-grid'
import { EmptyState } from '../feedback/EmptyState'
import { ErrorState } from '../feedback/ErrorState'

type DataTableProps<T extends GridValidRowModel> = {
  rows: T[]
  columns: GridColDef<T>[]
  rowCount: number
  page: number
  pageSize: number
  onPageChange: (model: GridPaginationModel) => void
  loading?: boolean
  error?: string | null
  onRetry?: () => void
  sortModel?: GridSortModel
  onSortModelChange?: (model: GridSortModel) => void
  label: string
  getRowId?: (row: T) => string | number
}

export function DataTable<T extends GridValidRowModel>({
  rows,
  columns,
  rowCount,
  page,
  pageSize,
  onPageChange,
  loading = false,
  error,
  onRetry,
  sortModel,
  onSortModelChange,
  label,
  getRowId,
}: DataTableProps<T>) {
  if (error) {
    return <ErrorState title="The list could not be loaded" message={error} onRetry={onRetry} />
  }
  return (
    <Box sx={{ width: '100%', height: 560, bgcolor: 'background.paper', border: '1px solid', borderColor: 'divider', borderRadius: 2 }}>
      <DataGrid
        rows={rows}
        columns={columns}
        getRowId={getRowId}
        paginationMode="server"
        sortingMode={onSortModelChange ? 'server' : 'client'}
        rowCount={rowCount}
        paginationModel={{ page, pageSize }}
        onPaginationModelChange={onPageChange}
        pageSizeOptions={[10, 25, 50, 100]}
        sortModel={sortModel}
        onSortModelChange={onSortModelChange}
        disableColumnSorting={!onSortModelChange}
        disableRowSelectionOnClick
        disableVirtualization
        loading={loading}
        aria-label={label}
        slots={{
          noRowsOverlay: () => <EmptyState title="No records" description="Nothing matched this list." />,
        }}
      />
    </Box>
  )
}
