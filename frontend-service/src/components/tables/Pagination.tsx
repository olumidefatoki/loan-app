import { TablePagination } from '@mui/material'

type PaginationProps = {
  page: number
  size: number
  total: number
  onPageChange: (page: number) => void
  onSizeChange: (size: number) => void
}

export function Pagination({ page, size, total, onPageChange, onSizeChange }: PaginationProps) {
  return (
    <TablePagination
      component="div"
      count={total}
      page={page}
      onPageChange={(_event, nextPage) => onPageChange(nextPage)}
      rowsPerPage={size}
      onRowsPerPageChange={(event) => onSizeChange(Number(event.target.value))}
      rowsPerPageOptions={[10, 25, 50, 100]}
    />
  )
}
